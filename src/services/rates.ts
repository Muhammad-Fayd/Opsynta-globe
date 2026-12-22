/**
 * Freight-rate intelligence — pure parsing + comparison logic.
 *
 * Rates arrive as free text in `rates_transit` / `carrier_insight` records
 * (e.g. "20GP: USD 6,575 | 40HC: USD 7,915"). This module turns them into
 * comparable quote lines WITHOUT inventing anything:
 *
 *  - an amount is only read when it is written with a currency (USD 6,575 / $6,575),
 *  - an equipment type is only assigned from an explicit mention (40HC, 40' Reefer…),
 *  - quotes are compared ONLY inside the same lane + equipment + currency group,
 *  - missing lane / equipment / currency makes a quote non-comparable (its own group).
 *
 * The competitiveness labels are simple numeric comparisons of the recorded
 * amounts. They are not a recommendation: validity dates, surcharges and
 * included/excluded charges still have to be checked (the UI says so).
 */

import type { IntelligenceRecord, RatesPayload, RateProviderType, RecordStatus } from '../types';

/* ----------------------------------------------------------------------------
 * Quote model
 * -------------------------------------------------------------------------- */

export interface RateQuote {
  /** Unique line key (record id + index). */
  key: string;
  recordId: string;
  subject: string;
  provider: string;
  providerType?: RateProviderType;
  /** Normalised equipment label, e.g. "40' HC" — undefined when not stated. */
  equipment?: string;
  /** Comparison key for equipment, e.g. "40HC". */
  equipmentKey?: string;
  currency?: string;
  amount?: number;
  /** The original rate text, always preserved verbatim. */
  rawRate: string;
  /** The `|`-separated part this line was read from (equals rawRate for single-line rates). */
  rawSegment?: string;
  route?: string;
  transitTime?: string;
  status: RecordStatus;
  publicationDate?: string;
}

export type RatePeerRank = 'best' | 'competitive' | 'higher' | 'expensive' | 'single' | 'unrated';

export interface RatePeer extends RateQuote {
  rank: RatePeerRank;
  /** Percentage above the cheapest comparable quote (0 for the cheapest). */
  deltaPct?: number;
}

export interface RateGroup {
  key: string;
  laneLabel: string;
  equipmentLabel: string;
  currencyLabel: string;
  /** Rated peers sorted cheapest first, then unrated lines. */
  peers: RatePeer[];
  ratedCount: number;
  bestAmount?: number;
  /** True when at least two rated quotes share the group. */
  comparable: boolean;
}

export interface ProviderStat {
  provider: string;
  types: RateProviderType[];
  /** Quote lines attributed to this provider. */
  quotes: number;
  ratedQuotes: number;
  /** Groups (lane+equipment+currency) where this provider had the cheapest rate. */
  wins: number;
  comparableQuotes: number;
  /** Average % above the cheapest comparable quote. */
  avgDeltaPct?: number;
  /** Lane labels where this provider had the cheapest rate (max kept: all). */
  bestLanes: string[];
  isTop: boolean;
}

export interface RatesSummary {
  quoteLines: number;
  ratedLines: number;
  records: number;
  providers: number;
  groups: number;
  comparableGroups: number;
  topProviders: string[];
}

/* ----------------------------------------------------------------------------
 * Equipment parsing
 * -------------------------------------------------------------------------- */

/** size + optional marker (' / ft) + optional container type. */
const EQUIPMENT_RE =
  /\b(20|40|45)\s*(?:(['’])|(ft|feet))?\s*(GP|HC|HQ|DV|RF|REEFER|HIGH\s*CUBE|DRY(?:\s*VAN)?|OPEN\s*TOP|OT|FLAT\s*RACK|FR)?/gi;

function canonicalType(raw?: string): string | undefined {
  if (!raw) return undefined;
  const s = raw.toUpperCase().replace(/\s+/g, ' ').trim();
  if (['GP', 'DV', 'DRY', 'DRY VAN'].includes(s)) return 'GP';
  if (['HC', 'HQ', 'HIGH CUBE'].includes(s)) return 'HC';
  if (['RF', 'REEFER'].includes(s)) return 'Reefer';
  if (['OT', 'OPEN TOP'].includes(s)) return 'Open Top';
  if (['FR', 'FLAT RACK'].includes(s)) return 'Flat Rack';
  return s;
}

interface EquipmentHit {
  index: number;
  key: string;
  label: string;
}

function findEquipment(segment: string): EquipmentHit[] {
  const hits: EquipmentHit[] = [];
  EQUIPMENT_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = EQUIPMENT_RE.exec(segment))) {
    const size = m[1];
    const marker = m[2] || m[3];
    const type = canonicalType(m[4]);
    // Plain numbers ("40 boxes", "40-foot") are not equipment.
    if (!marker && !type) continue;
    const key = type ? `${size}${type}` : `${size}?`;
    const label = type ? `${size}' ${type}` : `${size}' (type not stated)`;
    hits.push({ index: m.index, key, label });
  }
  return hits;
}

/* ----------------------------------------------------------------------------
 * Money parsing
 * -------------------------------------------------------------------------- */

const AMOUNT_RE =
  /\b(USD|EUR|GBP|EGP|SAR|AED|CNY|JPY|CAD|AUD|INR|QAR|KWD)\s*([0-9][0-9,]*(?:\.[0-9]+)?)|\$\s*([0-9][0-9,]*(?:\.[0-9]+)?)/gi;

interface AmountHit {
  currency: string;
  amount: number;
}

function findAmounts(segment: string): AmountHit[] {
  const out: AmountHit[] = [];
  AMOUNT_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = AMOUNT_RE.exec(segment))) {
    const currency = (m[1] || 'USD').toUpperCase();
    const amount = Number((m[2] ?? m[3]).replace(/,/g, ''));
    if (Number.isFinite(amount) && amount > 0) out.push({ currency, amount });
  }
  return out;
}

/* ----------------------------------------------------------------------------
 * Collection
 * -------------------------------------------------------------------------- */

const RATE_CATEGORIES = ['rates_transit', 'carrier_insight'];

/**
 * Turn rate-bearing records into quote lines. Archived / rejected records are
 * left out (they are not part of the working picture).
 */
export function collectRateQuotes(records: IntelligenceRecord[]): RateQuote[] {
  const quotes: RateQuote[] = [];
  for (const record of records) {
    if (!RATE_CATEGORIES.includes(record.category)) continue;
    if (record.status === 'archived' || record.status === 'rejected') continue;
    const p = (record.payload ?? {}) as RatesPayload;
    const rawRate = (p.rate ?? '').trim();
    const provider = (p.carrier ?? '').trim() || (record.related_company ?? '').trim() || 'Provider not stated';
    const base = {
      recordId: record.record_id,
      subject: record.subject,
      provider,
      providerType: p.provider_type,
      rawRate,
      route: p.route,
      transitTime: p.transit_time,
      status: record.status,
      publicationDate: record.publication_date,
    };

    const segments = rawRate.split(/\s*\|\s*|\n+/).filter((s) => s.trim().length > 0);
    let currentEquipment: EquipmentHit | undefined;
    let line = 0;
    const recordQuotes: RateQuote[] = [];
    for (const segment of segments) {
      const equipmentHits = findEquipment(segment);
      if (equipmentHits.length) currentEquipment = equipmentHits[equipmentHits.length - 1];
      const amounts = findAmounts(segment);
      if (amounts.length === 0) continue;
      for (const a of amounts) {
        recordQuotes.push({
          ...base,
          key: `${record.record_id}#${line++}`,
          equipment: currentEquipment?.label,
          equipmentKey: currentEquipment?.key,
          currency: a.currency,
          amount: a.amount,
          rawSegment: segment.trim(),
        });
      }
    }

    // Rate text with no readable amount: keep the line so it is visible and editable.
    if (line === 0) {
      const firstEquipment = findEquipment(rawRate)[0];
      recordQuotes.push({
        ...base,
        key: `${record.record_id}#0`,
        equipment: firstEquipment?.label,
        equipmentKey: firstEquipment?.key,
      });
    } else if (recordQuotes.length === 1) {
      // A single rate: show the whole original text, not just the amount fragment.
      recordQuotes[0].rawSegment = rawRate;
    }
    quotes.push(...recordQuotes);
  }
  return quotes;
}

/* ----------------------------------------------------------------------------
 * Grouping + competitiveness
 * -------------------------------------------------------------------------- */

function normalizeLane(route?: string): string {
  if (!route) return '';
  return route
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[→>-]/g, ' ')
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ')
    .replace(/\bport of\b/g, ' ')
    .replace(/\b(the|to)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function laneKeyOf(q: RateQuote): string {
  const lane = normalizeLane(q.route);
  // No lane stated → never assume two quotes share a lane.
  return lane ? `lane:${lane}` : `lane:unstated:${q.key}`;
}

function groupKeyOf(q: RateQuote): string {
  const equipment = q.equipmentKey ? `eq:${q.equipmentKey}` : `eq:unstated:${q.key}`;
  const currency = q.currency ? `cur:${q.currency}` : `cur:unstated:${q.key}`;
  return `${laneKeyOf(q)}|${equipment}|${currency}`;
}

export function buildRateGroups(quotes: RateQuote[]): RateGroup[] {
  const map = new Map<string, RateQuote[]>();
  for (const q of quotes) {
    const key = groupKeyOf(q);
    const arr = map.get(key) ?? [];
    arr.push(q);
    map.set(key, arr);
  }

  const groups: RateGroup[] = [];
  for (const [key, members] of map) {
    const rated = members.filter((m) => m.amount !== undefined) as (RateQuote & { amount: number })[];
    const bestAmount = rated.length ? Math.min(...rated.map((m) => m.amount)) : undefined;
    const comparable = rated.length >= 2;

    const peers: RatePeer[] = members.map((m) => {
      if (m.amount === undefined || bestAmount === undefined) return { ...m, rank: 'unrated' as const };
      const deltaPct = bestAmount > 0 ? ((m.amount - bestAmount) / bestAmount) * 100 : 0;
      const rank: RatePeerRank = !comparable
        ? 'single'
        : deltaPct === 0
          ? 'best'
          : deltaPct <= 10
            ? 'competitive'
            : deltaPct <= 25
              ? 'higher'
              : 'expensive';
      return { ...m, rank, deltaPct };
    });

    peers.sort((a, b) => {
      if (a.amount === undefined && b.amount === undefined) return a.provider.localeCompare(b.provider);
      if (a.amount === undefined) return 1;
      if (b.amount === undefined) return -1;
      return a.amount - b.amount;
    });

    const first = members[0];
    groups.push({
      key,
      laneLabel: first.route?.trim() || 'Lane not stated',
      equipmentLabel: first.equipment ?? 'Equipment not stated',
      currencyLabel: first.currency ?? 'Currency not stated',
      peers,
      ratedCount: rated.length,
      bestAmount,
      comparable,
    });
  }

  groups.sort((a, b) => {
    if (a.comparable !== b.comparable) return a.comparable ? -1 : 1;
    if (a.ratedCount !== b.ratedCount) return b.ratedCount - a.ratedCount;
    return (a.laneLabel + a.equipmentLabel).localeCompare(b.laneLabel + b.equipmentLabel);
  });
  return groups;
}

export function buildProviderStats(quotes: RateQuote[], groups: RateGroup[]): ProviderStat[] {
  const map = new Map<string, ProviderStat>();

  for (const q of quotes) {
    const key = q.provider.trim().toLowerCase();
    const stat = map.get(key) ?? {
      provider: q.provider,
      types: [],
      quotes: 0,
      ratedQuotes: 0,
      wins: 0,
      comparableQuotes: 0,
      bestLanes: [],
      isTop: false,
    };
    stat.quotes += 1;
    if (q.amount !== undefined) stat.ratedQuotes += 1;
    if (q.providerType && !stat.types.includes(q.providerType)) stat.types.push(q.providerType);
    map.set(key, stat);
  }

  const deltaSum = new Map<string, { sum: number; n: number }>();
  for (const g of groups) {
    if (!g.comparable) continue;
    const winners = new Set<string>();
    for (const peer of g.peers) {
      if (peer.amount === undefined || peer.deltaPct === undefined) continue;
      const key = peer.provider.trim().toLowerCase();
      const agg = deltaSum.get(key) ?? { sum: 0, n: 0 };
      agg.sum += peer.deltaPct;
      agg.n += 1;
      deltaSum.set(key, agg);
      const stat = map.get(key);
      if (stat) stat.comparableQuotes += 1;
      if (peer.deltaPct === 0) winners.add(key);
    }
    for (const key of winners) {
      const stat = map.get(key);
      if (!stat) continue;
      stat.wins += 1;
      const lane = `${g.laneLabel} · ${g.equipmentLabel}`;
      if (!stat.bestLanes.includes(lane)) stat.bestLanes.push(lane);
    }
  }

  for (const [key, stat] of map) {
    const agg = deltaSum.get(key);
    if (agg && agg.n > 0) stat.avgDeltaPct = agg.sum / agg.n;
  }

  const stats = [...map.values()];
  const contenders = stats.filter((s) => s.wins > 0 && s.avgDeltaPct !== undefined);
  if (contenders.length) {
    const maxWins = Math.max(...contenders.map((s) => s.wins));
    const afterWins = contenders.filter((s) => s.wins === maxWins);
    const minAvg = Math.min(...afterWins.map((s) => s.avgDeltaPct as number));
    for (const s of stats) s.isTop = s.wins === maxWins && s.avgDeltaPct === minAvg && s.wins > 0;
  }

  stats.sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    const ad = a.avgDeltaPct ?? Number.POSITIVE_INFINITY;
    const bd = b.avgDeltaPct ?? Number.POSITIVE_INFINITY;
    if (ad !== bd) return ad - bd;
    if (b.ratedQuotes !== a.ratedQuotes) return b.ratedQuotes - a.ratedQuotes;
    return a.provider.localeCompare(b.provider);
  });
  return stats;
}

export function summarizeRates(quotes: RateQuote[], groups: RateGroup[], providers: ProviderStat[]): RatesSummary {
  return {
    quoteLines: quotes.length,
    ratedLines: quotes.filter((q) => q.amount !== undefined).length,
    records: new Set(quotes.map((q) => q.recordId)).size,
    providers: providers.length,
    groups: groups.length,
    comparableGroups: groups.filter((g) => g.comparable).length,
    topProviders: providers.filter((p) => p.isTop).map((p) => p.provider),
  };
}

/** Format a recorded amount for display, e.g. 6575 → "USD 6,575". */
export function formatAmount(amount: number, currency?: string): string {
  const n = amount.toLocaleString('en-US', { maximumFractionDigits: 2 });
  return currency ? `${currency} ${n}` : n;
}

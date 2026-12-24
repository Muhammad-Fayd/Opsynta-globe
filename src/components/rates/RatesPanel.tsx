/**
 * RatesPanel — freight-rate intelligence section.
 *
 * One place for every rate received from shipping lines, airlines, agents and
 * freight forwarders. Quotes are grouped only like-for-like (same lane,
 * equipment and currency); inside each group the cheapest quote is marked BEST
 * and the others show how far above it they sit. The provider leaderboard
 * counts lane wins, so the most competitive line is visible at a glance.
 *
 * The comparison is a plain numeric ranking of recorded amounts. It is not a
 * recommendation: validity, surcharges and included/excluded charges must
 * still be checked before booking.
 */

import { useEffect, useMemo, useState } from 'react';
import type { RateProviderType } from '../../types';
import { RATE_PROVIDER_LABEL, RATE_PROVIDER_TYPES, STATUS_LABEL } from '../../types';
import { useAppData } from '../../hooks/useStore';
import {
  buildProviderStats,
  buildRateGroups,
  collectRateQuotes,
  formatAmount,
  summarizeRates,
  type ProviderStat,
  type RateGroup,
  type RatePeer,
} from '../../services/rates';

function RankBadge({ peer }: { peer: RatePeer }) {
  switch (peer.rank) {
    case 'best':
      return <span className="rate-badge rb-best">BEST</span>;
    case 'competitive':
      return <span className="rate-badge rb-competitive">+{peer.deltaPct!.toFixed(1)}%</span>;
    case 'higher':
      return <span className="rate-badge rb-higher">+{peer.deltaPct!.toFixed(1)}%</span>;
    case 'expensive':
      return <span className="rate-badge rb-expensive">+{peer.deltaPct!.toFixed(1)}%</span>;
    case 'single':
      return <span className="rate-badge rb-neutral">single quote</span>;
    default:
      return <span className="rate-badge rb-neutral">no amount</span>;
  }
}

function GroupCard({ group }: { group: RateGroup }) {
  return (
    <div className={`rate-group ${group.comparable ? 'comparable' : ''}`}>
      <div className="rate-group-head">
        <div className="rate-lane">{group.laneLabel}</div>
        <div className="rate-tags">
          <span className="rate-tag">{group.equipmentLabel}</span>
          <span className="rate-tag">{group.currencyLabel}</span>
          {group.comparable ? (
            <span className="rate-tag rate-tag-good">{group.ratedCount} comparable quotes</span>
          ) : (
            <span className="rate-tag">No like-for-like comparison</span>
          )}
        </div>
      </div>
      <div className="rate-rows">
        {group.peers.map((peer) => (
          <div className="rate-line" key={peer.key}>
            <div className="rate-row">
              <div className="rate-provider">
                <b>{peer.provider}</b>
                <span className="rate-type">
                  {peer.providerType ? RATE_PROVIDER_LABEL[peer.providerType] : 'Provider type not stated'}
                </span>
              </div>
              <div className="rate-amount">
                {peer.amount !== undefined ? formatAmount(peer.amount, peer.currency) : 'No numeric rate'}
              </div>
              <div className="rate-flags">
                <RankBadge peer={peer} />
              </div>
            </div>
            <div className="rate-line-note">
              {(peer.rawSegment || peer.rawRate) && <span className="rate-raw">“{peer.rawSegment || peer.rawRate}”</span>}
              {peer.transitTime && <span>Transit: {peer.transitTime}</span>}
              <span>{STATUS_LABEL[peer.status]}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProviderRow({ stat }: { stat: ProviderStat }) {
  return (
    <tr className={stat.isTop ? 'is-top' : ''}>
      <td>
        <div className="rates-provider-name">
          <b>{stat.provider}</b>
          {stat.isTop && <span className="rate-badge rb-best">MOST COMPETITIVE</span>}
        </div>
      </td>
      <td>{stat.types.length ? stat.types.map((t) => RATE_PROVIDER_LABEL[t]).join(' · ') : 'Not stated'}</td>
      <td>
        {stat.ratedQuotes}
        <span className="rates-muted"> / {stat.quotes}</span>
      </td>
      <td>{stat.wins}</td>
      <td>
        {stat.avgDeltaPct === undefined
          ? '—'
          : stat.avgDeltaPct === 0
            ? 'At best'
            : `+${stat.avgDeltaPct.toFixed(1)}%`}
      </td>
      <td>
        {stat.bestLanes.length === 0 ? (
          <span className="rates-muted">—</span>
        ) : (
          <span className="rates-lane-chips">
            {stat.bestLanes.slice(0, 2).map((lane) => (
              <span className="rate-tag" key={lane}>{lane}</span>
            ))}
            {stat.bestLanes.length > 2 && <span className="rate-tag">+{stat.bestLanes.length - 2}</span>}
          </span>
        )}
      </td>
    </tr>
  );
}

export function RatesPanel({ open, onClose, initialQuery }: { open: boolean; onClose: () => void; initialQuery?: string }) {
  const data = useAppData();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | RateProviderType>('all');
  const [comparableOnly, setComparableOnly] = useState(false);

  /* Ranks are always computed on the FULL dataset so filters can never make a
     quote look cheapest just because a cheaper one is hidden. */
  const allQuotes = useMemo(() => collectRateQuotes(data.records), [data]);
  const allGroups = useMemo(() => buildRateGroups(allQuotes), [allQuotes]);
  const allProviders = useMemo(() => buildProviderStats(allQuotes, allGroups), [allQuotes, allGroups]);
  const summary = useMemo(() => summarizeRates(allQuotes, allGroups, allProviders), [allQuotes, allGroups, allProviders]);

  const q = query.trim().toLowerCase();

  const peerMatches = (p: RatePeer) => {
    if (typeFilter !== 'all' && p.providerType !== typeFilter) return false;
    if (!q) return true;
    return [p.provider, p.subject, p.route, p.rawRate, p.equipment, p.transitTime]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  };
  const providerMatches = (p: ProviderStat) => {
    if (typeFilter !== 'all' && !p.types.includes(typeFilter)) return false;
    if (!q) return true;
    return [p.provider, ...p.types.map((t) => RATE_PROVIDER_LABEL[t])].join(' ').toLowerCase().includes(q);
  };

  const visibleGroups = allGroups
    .map((g) => ({ ...g, peers: g.peers.filter(peerMatches) }))
    .filter((g) => g.peers.length > 0 && (!comparableOnly || g.comparable));
  const visibleProviders = allProviders.filter(providerMatches);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-veil rates-veil" onClick={onClose}>
      <div
        className="modal rates-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Freight rates"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <h2>Freight rates</h2>
            <div className="sub">
              Rates from shipping lines, airlines, agents and freight forwarders. Competitiveness compares only
              like-for-like quotes: same lane, equipment and currency.
            </div>
          </div>
          <button className="close-x" onClick={onClose} aria-label="Close freight rates">
            ×
          </button>
        </div>

        <div className="rates-toolbar">
          <input
            className="rates-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search provider, lane or rate…"
            aria-label="Search freight rates"
          />
          <select
            className="rates-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | RateProviderType)}
            aria-label="Filter by provider type"
          >
            <option value="all">All provider types</option>
            {RATE_PROVIDER_TYPES.map((t) => (
              <option key={t} value={t}>
                {RATE_PROVIDER_LABEL[t]}
              </option>
            ))}
          </select>
          <label className="rates-toggle">
            <input
              type="checkbox"
              checked={comparableOnly}
              onChange={(e) => setComparableOnly(e.target.checked)}
            />
            Comparable lanes only
          </label>
        </div>

        <div className="modal-body rates-body">
          {allQuotes.length === 0 ? (
            <div className="rates-empty">
              No freight rates recorded yet. Add a quotation with “Add intelligence” or paste it in Quick input; once
              reviewed it appears here with automatic lane comparison.
            </div>
          ) : (
            <>
              <div className="rates-summary">
                <div className="rates-stat">
                  <span>Quote lines</span>
                  <b>
                    {summary.ratedLines}
                    <small> / {summary.quoteLines} rated</small>
                  </b>
                </div>
                <div className="rates-stat">
                  <span>Providers</span>
                  <b>{summary.providers}</b>
                </div>
                <div className="rates-stat">
                  <span>Comparable lanes</span>
                  <b>
                    {summary.comparableGroups}
                    <small> / {summary.groups}</small>
                  </b>
                </div>
                <div className="rates-stat">
                  <span>Most competitive</span>
                  <b title={summary.topProviders.join(' · ')}>
                    {summary.topProviders.length === 0
                      ? 'Not enough data'
                      : summary.topProviders.length === 1
                        ? summary.topProviders[0]
                        : `${summary.topProviders[0]} +${summary.topProviders.length - 1} tied`}
                  </b>
                </div>
              </div>

              <section className="rates-section">
                <h3 className="mini-title">Provider leaderboard</h3>
                {visibleProviders.length === 0 ? (
                  <div className="rates-empty">No provider matches the current filters.</div>
                ) : (
                  <div className="rates-table-wrap">
                    <table className="rates-table">
                      <thead>
                        <tr>
                          <th>Provider</th>
                          <th>Type</th>
                          <th>Rated / quotes</th>
                          <th>Best in lane</th>
                          <th>Avg vs best</th>
                          <th>Best lanes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleProviders.map((p) => (
                          <ProviderRow key={p.provider} stat={p} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="rates-section">
                <h3 className="mini-title">Lane comparisons</h3>
                {visibleGroups.length === 0 ? (
                  <div className="rates-empty">No rate matches the current filters.</div>
                ) : (
                  <div className="rates-groups">
                    {visibleGroups.map((g) => (
                      <GroupCard key={g.key} group={g} />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        <div className="modal-foot">
          <span className="rates-foot-note">
            Competitiveness is a numeric comparison of recorded amounts only. It is not a recommendation — confirm
            rate validity, surcharges and included/excluded charges before booking. Provider types come from the
            source; “not stated” is shown instead of guessing. Provider = carrier when stated, otherwise the
            customer / source named in the record.
          </span>
        </div>
      </div>
    </div>
  );
}

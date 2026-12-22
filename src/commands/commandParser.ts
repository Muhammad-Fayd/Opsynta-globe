/**
 * Command parser — lightweight natural-ish commands (Section 11B).
 *
 * Understands straightforward instructions such as:
 *   "Remove the Hormuz alert."
 *   "Delete the incorrect Montreal shipment"
 *   "Mark the Red Sea alert as resolved"
 *   "Update the China logistics note"
 *   "Show me all pending records"
 *   "Undo"  /  "Archive the Singapore note"  /  "Help"
 *
 * Safety rules:
 *  - Destructive commands act only when exactly ONE record matches; otherwise
 *    the matching records are returned for the user to pick (needsSelection).
 *  - Nothing is ever hard-deleted: removal archives the record and the source
 *    is preserved, so undo always works.
 */

import type { CommandResult, IntelligenceRecord, RecordStatus } from '../types';
import { store } from '../services/store';

export interface CommandUiAction {
  openRecords?: boolean;
  filter?: RecordStatus | 'all';
  focusRecordId?: string;
  openHelp?: boolean;
  openRates?: boolean;
  openCompanies?: boolean;
  openFertilizer?: boolean;
}

export interface CommandOutcome extends CommandResult {
  ui?: CommandUiAction;
}

const STOPWORDS = new Set(['the', 'a', 'an', 'this', 'that', 'please', 'record', 'alert', 'shipment', 'note', 'notes', 'marker', 'incorrect', 'wrong', 'all', 'of', 'show', 'me']);

function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9'’\- ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

/** How strongly a record matches the free-text target description. */
function matchScore(record: IntelligenceRecord, targetTokens: string[]): number {
  if (targetTokens.length === 0) return 0;
  const haystack = [
    record.subject,
    record.country_code,
    record.related_location,
    record.related_company,
    (record.payload as any).affected_area,
    (record.payload as any).commodity,
    (record.payload as any).shipping_line,
    (record.payload as any).carrier,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  let hits = 0;
  for (const t of targetTokens) {
    if (haystack.includes(t)) hits++;
  }
  return hits / targetTokens.length;
}

function findMatches(command: string, filter?: (r: IntelligenceRecord) => boolean): IntelligenceRecord[] {
  const targetTokens = tokens(command.replace(/^(remove|delete|archive|reject|resolve|update|edit|mark|fix|correct)\b/, ''));
  const pool = store.records.filter((r) => (filter ? filter(r) : true) && r.status !== 'rejected');
  const scored = pool
    .map((r) => ({ r, score: matchScore(r, targetTokens) }))
    .filter((x) => x.score >= 0.34)
    .sort((a, b) => b.score - a.score);
  const top = scored.filter((x) => x.score >= 0.34 && Math.abs(x.score - scored[0]?.score) < 0.2);
  return top.map((x) => x.r);
}

export function runCommand(raw: string): CommandOutcome {
  const cmd = raw.trim().toLowerCase();

  if (!cmd) return { ok: false, message: 'Type a command — try "help" for examples.' };

  /* help */
  if (/^(help|\?|commands?)$/.test(cmd) || /what can i (say|type|do)/.test(cmd)) {
    return {
      ok: true,
      message:
        'Commands: "Remove the Hormuz alert" · "Delete the incorrect Montreal shipment" · "Mark the Red Sea alert as resolved" · ' +
        '"Archive the Singapore note" · "Update the China logistics note" · "Show me all pending records" · "Show archived" · "Undo"',
      ui: { openHelp: true },
    };
  }

  /* undo */
  if (/^undo\b|undo (that|it|last)/.test(cmd)) {
    const action = store.popUndo();
    if (!action) return { ok: false, message: 'Nothing to undo.' };
    return { ok: true, message: `Undone — ${action.description}.` };
  }

  /* freight rates section */
  if (/^(rates?|prices?|quotations?|freight rates?)$/.test(cmd)) {
    return { ok: true, message: 'Opening freight rates.', ui: { openRates: true } };
  }

  /* companies & customers directory */
  if (/^(companies|company|customers?|directory)$/.test(cmd)) {
    return { ok: true, message: 'Opening companies & customers.', ui: { openCompanies: true } };
  }

  /* fertilizer import intelligence */
  if (/^(fertilizers?|fertilisers?)$/.test(cmd)) {
    return { ok: true, message: 'Opening fertilizer imports.', ui: { openFertilizer: true } };
  }

  /* show records */
  if (/^(show|list|open)\b/.test(cmd) || /records?\b/.test(cmd) || /dashboard\b/.test(cmd)) {
    if (/\b(rates?|prices?|quotations?)\b/.test(cmd)) {
      return { ok: true, message: 'Opening freight rates.', ui: { openRates: true } };
    }
    if (/\b(companies|company|customers?|directory)\b/.test(cmd)) {
      return { ok: true, message: 'Opening companies & customers.', ui: { openCompanies: true } };
    }
    if (/\b(fertilizers?|fertilisers?)\b/.test(cmd)) {
      return { ok: true, message: 'Opening fertilizer imports.', ui: { openFertilizer: true } };
    }
    if (/pending/.test(cmd)) {
      return { ok: true, message: 'Opening records — pending review.', ui: { openRecords: true, filter: 'pending' } };
    }
    if (/approved|verified|published/.test(cmd)) {
      return { ok: true, message: 'Opening records — approved.', ui: { openRecords: true, filter: 'approved' } };
    }
    if (/archived/.test(cmd)) {
      return { ok: true, message: 'Opening records — archived.', ui: { openRecords: true, filter: 'archived' } };
    }
    if (/rejected/.test(cmd)) {
      return { ok: true, message: 'Opening records — rejected.', ui: { openRecords: true, filter: 'rejected' } };
    }
    if (/needs location|location review/.test(cmd)) {
      return { ok: true, message: 'Opening records — needs location review.', ui: { openRecords: true, filter: 'needs_location' } };
    }
    if (/event|alert/.test(cmd)) {
      return { ok: true, message: 'Opening records — maritime events.', ui: { openRecords: true, filter: 'all' } };
    }
    return { ok: true, message: 'Opening the records panel.', ui: { openRecords: true, filter: 'all' } };
  }

  /* resolve an event */
  if (/\bresolve[d]?\b|mark .* as resolved|mark .* resolved/.test(cmd)) {
    const matches = findMatches(cmd, (r) => r.category === 'maritime_event' && r.status !== 'archived');
    if (matches.length === 1) {
      store.resolveEvent(matches[0].record_id);
      return { ok: true, message: `"${matches[0].subject}" marked as resolved. The marker is gone from the globe. You can undo this.` };
    }
    if (matches.length === 0) {
      return { ok: false, message: 'No maritime event matched that description. Check the records panel.' };
    }
    return {
      ok: false,
      message: 'Several events match — click the one you meant:',
      needsSelection: { command: 'resolve', matches },
      ui: { openRecords: true },
    };
  }

  /* removal / archive / reject */
  if (/\b(remove|delete|drop|get rid of|archive|reject)\b/.test(cmd)) {
    const wantsArchive = /archive/.test(cmd);
    const wantsReject = /reject/.test(cmd);
    const matches = findMatches(cmd, wantsArchive || wantsReject ? undefined : (r) => r.status !== 'archived');
    if (matches.length === 1) {
      const r = matches[0];
      if (wantsReject) {
        store.setStatus(r.record_id, 'rejected', `Rejected "${r.subject}"`);
        return { ok: true, message: `"${r.subject}" rejected. You can undo this.` };
      }
      if (wantsArchive) {
        store.setStatus(r.record_id, 'archived', `Archived "${r.subject}"`);
        return { ok: true, message: `"${r.subject}" archived. Sources are preserved — you can undo this.` };
      }
      store.removeRecord(r.record_id, `Removed "${r.subject}"`);
      return {
        ok: true,
        message: `"${r.subject}" removed from the globe (kept in history — sources preserved). You can undo this.`,
      };
    }
    if (matches.length === 0) {
      return { ok: false, message: 'No record matched that description. Check the records panel — the record may already be removed.' };
    }
    return {
      ok: false,
      message: `${matches.length} records match — click the one you meant:`,
      needsSelection: { command: wantsArchive ? 'archive' : wantsReject ? 'reject' : 'remove', matches },
      ui: { openRecords: true },
    };
  }

  /* edit / update */
  if (/\b(update|edit|fix|correct|change|move)\b/.test(cmd)) {
    const matches = findMatches(cmd, (r) => r.status !== 'archived');
    if (matches.length === 1) {
      return {
        ok: true,
        message: `Opening "${matches[0].subject}" for editing.`,
        ui: { openRecords: true, focusRecordId: matches[0].record_id },
      };
    }
    if (matches.length === 0) {
      return { ok: false, message: 'No record matched that description. Open the records panel to find it.' };
    }
    return {
      ok: true,
      message: `${matches.length} records match — opening the panel, click Edit on the intended one:`,
      ui: { openRecords: true },
    };
  }

  return {
    ok: false,
    message: 'Command not recognised. Try "remove the Hormuz alert", "mark the Red Sea alert as resolved", or "help".',
  };
}

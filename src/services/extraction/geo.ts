/**
 * GeoResolver — geographic accuracy layer (Section 9).
 *
 * Hard rules implemented here:
 *  1. Coordinates are only ever taken from the verified gazetteer.
 *  2. Ambiguous names produce candidates for the reviewer, never a guess.
 *  3. Events are only pinned to concrete places (ports/chokepoints/cities);
 *     a country mention alone is NOT a valid event position.
 *  4. When nothing reliable is found → status "Needs Location Review".
 */

import type { GazetteerEntry, GeoBinding } from '../../types';
import { findGazetteer } from '../../data/gazetteer';
import type { LocationMention } from './fields';

export interface GeoResolution {
  binding: GeoBinding;
  resolved: boolean;
  ambiguous: boolean;
  note: string;
}

/** Resolve a single place name into a geo binding, with ambiguity flagging. */
export function resolvePlaceName(name: string): GeoResolution {
  const hits = findGazetteer(name);
  if (hits.length === 0) {
    return {
      binding: { ambiguous: true, candidates: [], note: `No verified location found for "${name}".` },
      resolved: false,
      ambiguous: true,
      note: `No verified location found for "${name}". Choose one or correct the text.`,
    };
  }
  if (hits.length === 1) {
    const h = hits[0];
    return {
      binding: {
        location_id: h.id,
        country_code: h.country,
        latitude: h.latitude,
        longitude: h.longitude,
      },
      resolved: true,
      ambiguous: false,
      note: `Resolved to ${h.name} (${h.latitude.toFixed(2)}, ${h.longitude.toFixed(2)}).`,
    };
  }
  return {
    binding: {
      ambiguous: true,
      candidates: hits.slice(0, 6),
      note: `"${name}" could refer to several known places. Pick the intended one.`,
    },
    resolved: false,
    ambiguous: true,
    note: `"${name}" is ambiguous — ${hits.length} places match. Needs location review.`,
  };
}

/** Choose the binding for a shipment from its POL/POD mentions. */
export function resolveShipmentGeo(mentions: LocationMention[]): GeoResolution {
  const pol = mentions.find((m) => m.role === 'pol');
  const pod = mentions.find((m) => m.role === 'pod');
  const anchor = pod ?? pol;
  if (anchor) {
    return {
      binding: {
        location_id: anchor.entry.id,
        country_code: anchor.entry.country,
        latitude: anchor.entry.latitude,
        longitude: anchor.entry.longitude,
      },
      resolved: true,
      ambiguous: false,
      note: `Destination anchors to ${anchor.entry.name} (verified gazetteer position).`,
    };
  }
  const anyPort = mentions.filter((m) => m.entry.kind !== 'chokepoint');
  if (anyPort.length === 1) {
    const h = anyPort[0].entry;
    return {
      binding: { location_id: h.id, country_code: h.country, latitude: h.latitude, longitude: h.longitude },
      resolved: true,
      ambiguous: false,
      note: `Single location mention "${h.name}" used as destination (review before approving).`,
    };
  }
  if (anyPort.length > 1) {
    return {
      binding: {
        ambiguous: true,
        candidates: anyPort.slice(0, 6).map((m) => m.entry),
        note: 'Multiple locations mentioned without POL/POD labels — pick the destination.',
      },
      resolved: false,
      ambiguous: true,
      note: 'Multiple candidate destinations. Needs location review.',
    };
  }
  return {
    binding: { ambiguous: true, candidates: [], note: 'No usable location found for this shipment.' },
    resolved: false,
    ambiguous: true,
    note: 'No usable location found for this shipment. Needs location review.',
  };
}

/** Resolve an event: chokepoints first, then named ports/cities — countries are NOT positions. */
export function resolveEventGeo(mentions: LocationMention[]): GeoResolution {
  const choke = mentions.find((m) => m.entry.kind === 'chokepoint');
  if (choke) {
    return {
      binding: {
        location_id: choke.entry.id,
        latitude: choke.entry.latitude,
        longitude: choke.entry.longitude,
      },
      resolved: true,
      ambiguous: false,
      note: `Event anchored to ${choke.entry.name} (verified chokepoint coordinates).`,
    };
  }
  const places = mentions.filter((m) => m.entry.kind === 'port' || m.entry.kind === 'city' || m.entry.kind === 'hub');
  if (places.length === 1) {
    const h = places[0].entry;
    return {
      binding: { location_id: h.id, country_code: h.country, latitude: h.latitude, longitude: h.longitude },
      resolved: true,
      ambiguous: false,
      note: `Event anchored to ${h.name}. Confirm this is the affected location.`,
    };
  }
  if (places.length > 1) {
    return {
      binding: {
        ambiguous: true,
        candidates: places.slice(0, 6).map((m) => m.entry),
        note: 'Several locations mentioned — choose the actually affected one.',
      },
      resolved: false,
      ambiguous: true,
      note: 'Several candidate locations. Needs location review.',
    };
  }
  return {
    binding: {
      ambiguous: true,
      candidates: [],
      note: 'No concrete place identified. Events are not placed on a country just because it is mentioned.',
    },
    resolved: false,
    ambiguous: true,
    note: 'No verified place for this event — marked Needs Location Review (not placed on the globe).',
  };
}

/** Country-level binding for intelligence records. */
export function resolveCountryBinding(countryCode: string | undefined): GeoResolution {
  if (!countryCode) {
    return {
      binding: { ambiguous: true, candidates: [], note: 'No country identified.' },
      resolved: false,
      ambiguous: true,
      note: 'No country identified — Needs Location Review.',
    };
  }
  return {
    binding: { country_code: countryCode },
    resolved: true,
    ambiguous: false,
    note: `Country-level record for ${countryCode}.`,
  };
}

/**
 * Binding for a rate / transit / carrier record.
 *
 * Anchors to the named place in the text (POD → POL → first port/hub/city →
 * chokepoint) instead of requiring a country name — a lane like
 * "Shanghai → Hamburg" is already concrete geography.
 */
export function resolveRouteGeo(mentions: LocationMention[]): GeoResolution {
  const pod = mentions.find((m) => m.role === 'pod');
  const pol = mentions.find((m) => m.role === 'pol');
  const firstPort = mentions.find((m) => m.entry.kind === 'port' || m.entry.kind === 'hub');
  const cityOrChoke =
    mentions.find((m) => m.entry.kind === 'city') ?? mentions.find((m) => m.entry.kind === 'chokepoint');
  const anchor = pod ?? pol ?? firstPort ?? cityOrChoke ?? mentions[0];
  if (!anchor) {
    return {
      binding: { ambiguous: true, candidates: [], note: 'No usable location found for this record.' },
      resolved: false,
      ambiguous: true,
      note: 'No usable location found. Needs location review.',
    };
  }
  const h = anchor.entry;
  return {
    binding: {
      location_id: h.id,
      country_code: h.country,
      latitude: h.latitude,
      longitude: h.longitude,
    },
    resolved: true,
    ambiguous: false,
    note: `Route/rate anchored to ${h.name} (verified gazetteer position).`,
  };
}

/** Binding for port information. */
export function resolvePortGeo(mentions: LocationMention[]): GeoResolution {
  const port = mentions.find((m) => m.entry.kind === 'port' || m.entry.kind === 'hub');
  if (port) {
    return {
      binding: {
        location_id: port.entry.id,
        country_code: port.entry.country,
        latitude: port.entry.latitude,
        longitude: port.entry.longitude,
      },
      resolved: true,
      ambiguous: false,
      note: `Anchored to ${port.entry.name}.`,
    };
  }
  return resolveEventGeo(mentions);
}

export function candidatesFromMentions(mentions: LocationMention[]): GazetteerEntry[] {
  return mentions.slice(0, 8).map((m) => m.entry);
}

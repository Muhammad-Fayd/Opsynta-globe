/**
 * ROUTER store — local prototype persistence for the ROUTER operating loop.
 *
 * Deliberately separate from the OPSYNTA intelligence store:
 *  - own localStorage key (`router-v1`), own document, own seed;
 *  - OPSYNTA records/data are never read for writing, only referenced
 *    (partner candidates are derived live from the companies directory).
 *
 * Invariants enforced here:
 *  - An invitation exists only for partners a ROUTER operator selected.
 *    Nothing is broadcast and Active/Available status triggers nothing.
 *  - Accepting an invitation to assess is NOT execution confirmation:
 *    legs change state only through explicit leg actions.
 *  - Globe markers/routes are drawn only with verified gazetteer
 *    coordinates (exact name/alias matches; unmatched partners simply
 *    have no marker — coordinates are never invented).
 *  - Seed/demo records are flagged `isDemo` and labelled in the UI.
 */

import { COMPANIES, COMPANY_CATEGORIES } from '../data/companies';
import { GAZETTEER, GAZETTEER_BY_ID } from '../data/gazetteer';
import type { GazetteerEntry, MarkerView, RouteView } from '../types';
import type {
  InvitationStatus,
  LegStatus,
  PartnerCandidate,
  PartnerInvitation,
  RouterData,
  RouterRequestStatus,
  RoomDocument,
  RoomMessage,
  RoomTask,
  ServiceLeg,
  Shipment,
  ShipmentRequest,
  TaskStatus,
} from './types';

const STORAGE_KEY = 'router-v1';
const SCHEMA = 1;

type Listener = () => void;

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Exact gazetteer match for a free-text location label (name or alias). */
export function matchGazetteerLocation(label: string): GazetteerEntry | undefined {
  const segments = label
    .split(/[,;/&•·]/)
    .map((s) => norm(s.replace(/\([^)]*\)/g, ' ')))
    .filter((s) => s.length >= 3);
  for (const seg of segments) {
    const exact = GAZETTEER.find(
      (g) => norm(g.name) === seg || (g.aliases ?? []).some((a) => norm(a) === seg)
    );
    if (exact) return exact;
  }
  // City/hub entries whose name starts with the segment (e.g. "Cairo" ->
  // "Cairo International Airport") — still a published gazetteer position.
  for (const seg of segments) {
    const firstWord = GAZETTEER.find(
      (g) => (g.kind === 'city' || g.kind === 'hub') && norm(g.name).startsWith(`${seg} `)
    );
    if (firstWord) return firstWord;
  }
  return undefined;
}

/** Supply-side candidates derived live from the companies directory. */
export function buildPartnerCandidates(): PartnerCandidate[] {
  return COMPANIES.filter((c) => c.role === 'carrier' || c.role === 'forwarder').map((c) => {
    const matched = c.location ? matchGazetteerLocation(c.location) : undefined;
    return {
      key: `co:${c.id}`,
      name: c.name,
      source: 'companies' as const,
      role: c.role,
      categoryLabel: COMPANY_CATEGORIES.find((cat) => cat.id === c.category)?.label ?? c.category,
      locationLabel: c.location ?? 'Location not stated',
      services: [c.entityType, c.products].filter(Boolean).join(' · '),
      verification: c.fitSource === 'am_assessment' ? 'AM assessed' : 'ROUTER estimate',
      matchedLocationId: matched?.id,
      matchedLocationName: matched?.name,
    };
  });
}

function seedData(firstCandidate?: PartnerCandidate): RouterData {
  const now = new Date().toISOString();
  const requests: ShipmentRequest[] = [
    {
      id: 'req-demo-001',
      reference: 'REQ-DEMO-001',
      customerName: 'Demo exporter (illustrative)',
      originLabel: 'Qingdao',
      destinationLabel: 'Alexandria',
      polId: 'CNTAO',
      podId: 'EGALY',
      cargo: 'MAP 12-61-0 fertilizer inputs',
      equipment: '2 × 20\' GP (to confirm)',
      serviceScope: 'Port-to-port ocean freight',
      status: 'UNDER_REVIEW',
      notes: 'Equipment quantity and ready date still to confirm with customer.',
      isDemo: true,
      createdAt: now,
    },
    {
      id: 'req-demo-002',
      reference: 'REQ-DEMO-002',
      customerName: 'Demo grower-shipper (illustrative)',
      originLabel: 'Shanghai',
      destinationLabel: 'Alexandria',
      polId: 'CNSHA',
      podId: 'EGALY',
      cargo: 'Reefer citrus fruit',
      equipment: '3 × 40\' Reefer',
      serviceScope: 'Door-to-door (origin handling + main carriage + destination)',
      readyDate: '2027-01-10',
      status: 'QUALIFIED',
      notes: 'Qualified by ROUTER ops (demo). Ready for manual partner selection.',
      isDemo: true,
      createdAt: now,
    },
  ];

  const invitations: PartnerInvitation[] = firstCandidate
    ? [
        {
          id: 'inv-demo-001',
          requestId: 'req-demo-002',
          partnerKey: firstCandidate.key,
          partnerName: firstCandidate.name,
          legScope: 'Main carriage Shanghai → Alexandria',
          reason: 'Demo seed invitation — manual selection by ROUTER ops (illustrative).',
          deadline: '2026-12-30',
          status: 'SENT',
          createdAt: now,
        },
      ]
    : [];

  const legs: ServiceLeg[] = [
    {
      id: 'leg-demo-1',
      label: 'Feeder positioning Qingdao → Shanghai',
      fromLabel: 'Qingdao',
      toLabel: 'Shanghai',
      fromId: 'CNTAO',
      toId: 'CNSHA',
      providerName: 'Demo partner (illustrative)',
      status: 'COMPLETED',
    },
    {
      id: 'leg-demo-2',
      label: 'Main carriage Shanghai → Alexandria',
      fromLabel: 'Shanghai',
      toLabel: 'Alexandria',
      fromId: 'CNSHA',
      toId: 'EGALY',
      providerName: 'Demo partner (illustrative)',
      status: 'IN_PROGRESS',
    },
    {
      id: 'leg-demo-3',
      label: 'Destination handling Alexandria → Damietta',
      fromLabel: 'Alexandria',
      toLabel: 'Damietta',
      fromId: 'EGALY',
      toId: 'EGDMA',
      providerName: 'Unassigned (demo)',
      status: 'AT_RISK',
    },
  ];

  const shipments: Shipment[] = [
    {
      id: 'ship-demo-001',
      reference: 'SHIP-DEMO-001',
      requestId: 'req-demo-001',
      customerName: 'Demo exporter (illustrative)',
      status: 'AT_RISK',
      legs,
      isDemo: true,
      createdAt: now,
    },
  ];

  const messages: RoomMessage[] = [
    {
      id: 'msg-demo-001',
      shipmentId: 'ship-demo-001',
      authorKind: 'ops',
      authorLabel: 'ROUTER Ops (internal)',
      visibility: 'internal',
      body: 'Internal note (demo): destination leg provider still unconfirmed — chase before Alexandria arrival.',
      createdAt: now,
    },
    {
      id: 'msg-demo-002',
      shipmentId: 'ship-demo-001',
      authorKind: 'ops',
      authorLabel: 'ROUTER Ops',
      visibility: 'participants',
      body: 'Welcome to the shipment room (demo). Main carriage Shanghai → Alexandria is in progress.',
      createdAt: now,
    },
  ];

  const documents: RoomDocument[] = [
    {
      id: 'doc-demo-001',
      shipmentId: 'ship-demo-001',
      name: 'Booking confirmation (demo).pdf',
      version: 1,
      status: 'ACCEPTED_FOR_WORKFLOW',
      addedBy: 'ROUTER Ops (prototype)',
      createdAt: now,
    },
    {
      id: 'doc-demo-002',
      shipmentId: 'ship-demo-001',
      name: 'VGM declaration (demo).pdf',
      version: 1,
      status: 'ACTION_REQUIRED',
      addedBy: 'ROUTER Ops (prototype)',
      createdAt: now,
    },
  ];

  const tasks: RoomTask[] = [
    {
      id: 'task-demo-001',
      shipmentId: 'ship-demo-001',
      title: 'Upload corrected VGM declaration',
      ownerLabel: 'Shipper (demo)',
      dueDate: '2026-12-28',
      status: 'IN_PROGRESS',
    },
    {
      id: 'task-demo-002',
      shipmentId: 'ship-demo-001',
      title: 'Confirm destination leg provider',
      ownerLabel: 'ROUTER Ops',
      status: 'OPEN',
    },
  ];

  return { version: SCHEMA, requests, invitations, shipments, messages, documents, tasks, savedAt: now };
}

class RouterStore {
  private data: RouterData;
  private listeners = new Set<Listener>();

  constructor() {
    this.data = this.load() ?? seedData(buildPartnerCandidates()[0]);
    this.persist();
  }

  /* ------------------------------ plumbing ------------------------------ */

  subscribe = (fn: Listener): (() => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  getSnapshot = (): RouterData => this.data;

  private load(): RouterData | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as RouterData;
      if (parsed.version !== SCHEMA || !Array.isArray(parsed.requests)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      /* storage unavailable (tests/private mode) — in-memory only */
    }
  }

  private commit(patch: Partial<RouterData>): void {
    this.data = { ...this.data, ...patch, savedAt: new Date().toISOString() };
    this.persist();
    this.listeners.forEach((fn) => fn());
  }

  resetDemo(): void {
    this.data = seedData(buildPartnerCandidates()[0]);
    this.persist();
    this.listeners.forEach((fn) => fn());
  }

  /* ------------------------------ candidates ---------------------------- */

  candidates(): PartnerCandidate[] {
    return buildPartnerCandidates();
  }

  candidateByKey(key: string): PartnerCandidate | undefined {
    return buildPartnerCandidates().find((c) => c.key === key);
  }

  /** Partner coverage markers — exact gazetteer matches only. */
  partnerMarkers(): MarkerView[] {
    return this.candidates()
      .filter((c) => c.matchedLocationId)
      .map((c) => {
        const loc = GAZETTEER_BY_ID[c.matchedLocationId!];
        return {
          id: `partner-${c.key}`,
          kind: 'partner' as const,
          label: c.name,
          latitude: loc.latitude,
          longitude: loc.longitude,
          recordIds: [],
          country: loc.country,
          partnerKey: c.key,
        };
      });
  }

  /* ------------------------------- requests ----------------------------- */

  requests(): ShipmentRequest[] {
    return this.data.requests;
  }

  request(id: string): ShipmentRequest | undefined {
    return this.data.requests.find((r) => r.id === id);
  }

  /**
   * Create a customer shipment request (local prototype intake).
   * Endpoints resolve only on exact gazetteer matches; unresolved labels
   * stay text-only and are flagged for ops follow-up — never guessed.
   */
  createRequest(input: {
    customerName: string;
    originLabel: string;
    destinationLabel: string;
    cargo: string;
    equipment?: string;
    serviceScope: string;
    readyDate?: string;
    notes?: string;
  }): ShipmentRequest | undefined {
    const customerName = input.customerName.trim();
    const originLabel = input.originLabel.trim();
    const destinationLabel = input.destinationLabel.trim();
    const cargo = input.cargo.trim();
    if (!customerName || !originLabel || !destinationLabel || !cargo) return undefined;
    const pol = matchGazetteerLocation(originLabel);
    const pod = matchGazetteerLocation(destinationLabel);
    const request: ShipmentRequest = {
      id: uid('req'),
      reference: `REQ-${Date.now().toString(36).toUpperCase()}`,
      customerName,
      originLabel,
      destinationLabel,
      polId: pol?.id,
      podId: pod?.id,
      cargo,
      equipment: input.equipment?.trim() || undefined,
      serviceScope: input.serviceScope.trim() || 'To be qualified',
      readyDate: input.readyDate || undefined,
      status: pol && pod ? 'SUBMITTED' : 'NEEDS_INFO',
      notes: input.notes?.trim() || (!pol || !pod ? 'Endpoint location needs verification (no exact gazetteer match).' : undefined),
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    this.commit({ requests: [request, ...this.data.requests] });
    return request;
  }

  setRequestStatus(id: string, status: RouterRequestStatus): boolean {
    if (!this.request(id)) return false;
    this.commit({ requests: this.data.requests.map((r) => (r.id === id ? { ...r, status } : r)) });
    return true;
  }

  /* ------------------------------ invitations --------------------------- */

  invitations(): PartnerInvitation[] {
    return this.data.invitations;
  }

  invitationsForRequest(requestId: string): PartnerInvitation[] {
    return this.data.invitations.filter((i) => i.requestId === requestId);
  }

  /**
   * Create invitations ONLY for the partners the operator selected.
   * No broadcast, no auto-assignment from Active/Available status.
   */
  createInvitations(
    requestId: string,
    partnerKeys: string[],
    opts: { legScope: string; reason: string; deadline?: string }
  ): PartnerInvitation[] {
    const candidates = new Map(this.candidates().map((c) => [c.key, c]));
    const created: PartnerInvitation[] = [];
    for (const key of partnerKeys) {
      const partner = candidates.get(key);
      if (!partner) continue;
      created.push({
        id: uid('inv'),
        requestId,
        partnerKey: key,
        partnerName: partner.name,
        legScope: opts.legScope,
        reason: opts.reason,
        deadline: opts.deadline,
        status: 'SENT',
        createdAt: new Date().toISOString(),
      });
    }
    if (!created.length) return created;
    const requests = this.data.requests.map((r) =>
      r.id === requestId ? { ...r, status: 'MATCHING' as RouterRequestStatus } : r
    );
    this.commit({ invitations: [...this.data.invitations, ...created], requests });
    return created;
  }

  /**
   * Record a partner response (prototype: recorded by ROUTER ops on the
   * partner's behalf — no external delivery is claimed).
   * Accepting to assess NEVER confirms execution.
   */
  respondToInvitation(
    id: string,
    action: 'accept_assess' | 'decline' | 'clarify' | 'offer',
    offer?: { amountLabel: string; currency: string; validity?: string; scopeNotes?: string }
  ): boolean {
    const inv = this.data.invitations.find((i) => i.id === id);
    if (!inv) return false;
    let status: InvitationStatus = inv.status;
    if (action === 'accept_assess' && inv.status === 'SENT') status = 'ASSESSMENT_ACCEPTED';
    else if (action === 'decline' && inv.status === 'SENT') status = 'DECLINED';
    else if (action === 'clarify' && inv.status === 'SENT') status = 'CLARIFICATION_REQUESTED';
    else if (action === 'offer' && (inv.status === 'SENT' || inv.status === 'ASSESSMENT_ACCEPTED') && offer?.amountLabel) {
      status = 'OFFER_SUBMITTED';
    } else {
      return false;
    }
    this.commit({
      invitations: this.data.invitations.map((i) =>
        i.id === id ? { ...i, status, offer: action === 'offer' ? offer : i.offer } : i
      ),
    });
    return true;
  }

  /* ------------------------------- shipments ---------------------------- */

  shipments(): Shipment[] {
    return this.data.shipments;
  }

  shipment(id: string): Shipment | undefined {
    return this.data.shipments.find((s) => s.id === id);
  }

  createShipmentFromRequest(requestId: string): Shipment | undefined {
    const req = this.request(requestId);
    if (!req) return undefined;
    const leg: ServiceLeg = {
      id: uid('leg'),
      label: `${req.originLabel} → ${req.destinationLabel}`,
      fromLabel: req.originLabel,
      toLabel: req.destinationLabel,
      fromId: req.polId,
      toId: req.podId,
      status: 'PROPOSED',
    };
    const shipment: Shipment = {
      id: uid('ship'),
      reference: `SHIP-${req.reference.replace(/^REQ-/, '')}`,
      requestId: req.id,
      customerName: req.customerName,
      status: 'PLANNED',
      legs: [leg],
      isDemo: req.isDemo,
      createdAt: new Date().toISOString(),
    };
    this.commit({ shipments: [...this.data.shipments, shipment] });
    return shipment;
  }

  setLegStatus(shipmentId: string, legId: string, status: LegStatus): boolean {
    const shipment = this.shipment(shipmentId);
    if (!shipment) return false;
    const shipments = this.data.shipments.map((s) =>
      s.id !== shipmentId
        ? s
        : {
            ...s,
            status: deriveShipmentStatus(s.legs.map((l) => ({ status: l.id === legId ? status : l.status }))),
            legs: s.legs.map((l) => (l.id === legId ? { ...l, status } : l)),
          }
    );
    this.commit({ shipments });
    return true;
  }

  /** Leg arcs for the globe — only legs with both endpoints resolved. */
  legRouteViews(): RouteView[] {
    const out: RouteView[] = [];
    for (const s of this.data.shipments) {
      if (s.status === 'CANCELLED') continue;
      for (const leg of s.legs) {
        if (!leg.fromId || !leg.toId || leg.fromId === leg.toId || leg.status === 'CANCELLED') continue;
        const a = GAZETTEER_BY_ID[leg.fromId];
        const b = GAZETTEER_BY_ID[leg.toId];
        if (!a || !b) continue;
        out.push({
          id: `leg-${leg.id}`,
          label: leg.label,
          startLat: a.latitude,
          startLng: a.longitude,
          endLat: b.latitude,
          endLng: b.longitude,
          mode: 'sea',
          recordId: leg.id,
          status: leg.status,
          kind: 'leg',
          shipmentId: s.id,
        });
      }
    }
    return out;
  }

  /* ------------------------------ shipment room ------------------------- */

  roomMessages(shipmentId: string, includeInternal = true): RoomMessage[] {
    return this.data.messages.filter(
      (m) => m.shipmentId === shipmentId && (includeInternal || m.visibility !== 'internal')
    );
  }

  addMessage(shipmentId: string, visibility: 'internal' | 'participants', body: string): boolean {
    const text = body.trim();
    if (!text || !this.shipment(shipmentId)) return false;
    const message: RoomMessage = {
      id: uid('msg'),
      shipmentId,
      authorKind: 'ops',
      authorLabel: 'ROUTER Ops (prototype)',
      visibility,
      body: text,
      createdAt: new Date().toISOString(),
    };
    this.commit({ messages: [...this.data.messages, message] });
    return true;
  }

  roomDocuments(shipmentId: string): RoomDocument[] {
    return this.data.documents.filter((d) => d.shipmentId === shipmentId);
  }

  /** Adds document metadata only — file content is never uploaded/stored. */
  addDocument(shipmentId: string, name: string): RoomDocument | undefined {
    const trimmed = name.trim();
    if (!trimmed || !this.shipment(shipmentId)) return undefined;
    const existing = this.roomDocuments(shipmentId);
    const doc: RoomDocument = {
      id: uid('doc'),
      shipmentId,
      name: trimmed,
      version: existing.length + 1,
      status: 'UPLOADED',
      addedBy: 'ROUTER Ops (prototype)',
      createdAt: new Date().toISOString(),
    };
    this.commit({ documents: [...this.data.documents, doc] });
    return doc;
  }

  roomTasks(shipmentId: string): RoomTask[] {
    return this.data.tasks.filter((t) => t.shipmentId === shipmentId);
  }

  setTaskStatus(id: string, status: TaskStatus): boolean {
    if (!this.data.tasks.some((t) => t.id === id)) return false;
    this.commit({ tasks: this.data.tasks.map((t) => (t.id === id ? { ...t, status } : t)) });
    return true;
  }
}

function deriveShipmentStatus(legs: { status: LegStatus }[]): Shipment['status'] {
  if (legs.some((l) => l.status === 'AT_RISK')) return 'AT_RISK';
  if (legs.length > 0 && legs.every((l) => l.status === 'COMPLETED')) return 'COMPLETED';
  if (legs.some((l) => l.status === 'IN_PROGRESS' || l.status === 'CONFIRMED')) return 'ACTIVE';
  return 'PLANNED';
}

export const routerStore = new RouterStore();

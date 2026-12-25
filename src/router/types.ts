/**
 * ROUTER domain types — local prototype layer (Pass 2–5 foundation).
 *
 * These records live in their own localStorage document (`router-v1`) and
 * never touch the OPSYNTA intelligence store (`opsynta-globe-v1`), so the
 * existing globe data and user records remain untouched. All seed data is
 * explicitly illustrative demo data. Server-side persistence/RBAC is a
 * separate, approval-gated decision (see docs/AUDIT_ROUTER_MIGRATION_PLAN.md).
 *
 * Status vocabulary follows ROUTER.md Appendix A.
 */

export type RouterRequestStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'NEEDS_INFO'
  | 'QUALIFIED'
  | 'MATCHING'
  | 'CANCELLED';

export type InvitationStatus =
  | 'SENT'
  | 'ASSESSMENT_ACCEPTED'
  | 'DECLINED'
  | 'CLARIFICATION_REQUESTED'
  | 'OFFER_SUBMITTED'
  | 'EXPIRED'
  | 'CANCELLED';

export type LegStatus =
  | 'PROPOSED'
  | 'AWAITING_PARTY_CONFIRMATION'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'AT_RISK'
  | 'COMPLETED'
  | 'CANCELLED';

export type ShipmentStatus = 'PLANNED' | 'ACTIVE' | 'AT_RISK' | 'COMPLETED' | 'CANCELLED';
export type TaskStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
export type DocumentStatus = 'UPLOADED' | 'UNDER_REVIEW' | 'ACTION_REQUIRED' | 'ACCEPTED_FOR_WORKFLOW';
export type MessageVisibility = 'internal' | 'participants';
export type MessageAuthorKind = 'ops' | 'customer' | 'partner' | 'system';

export interface ShipmentRequest {
  id: string;
  reference: string;
  customerName: string;
  originLabel: string;
  destinationLabel: string;
  /** Gazetteer ids when the endpoints resolve exactly; never guessed. */
  polId?: string;
  podId?: string;
  cargo: string;
  equipment?: string;
  serviceScope: string;
  readyDate?: string;
  status: RouterRequestStatus;
  notes?: string;
  isDemo: boolean;
  createdAt: string;
}

export interface PartnerOffer {
  amountLabel: string;
  currency: string;
  validity?: string;
  scopeNotes?: string;
}

export interface PartnerInvitation {
  id: string;
  requestId: string;
  partnerKey: string;
  partnerName: string;
  legScope: string;
  reason: string;
  deadline?: string;
  status: InvitationStatus;
  offer?: PartnerOffer;
  createdAt: string;
}

export interface ServiceLeg {
  id: string;
  label: string;
  fromLabel: string;
  toLabel: string;
  fromId?: string;
  toId?: string;
  providerName?: string;
  status: LegStatus;
}

export interface Shipment {
  id: string;
  reference: string;
  requestId?: string;
  customerName: string;
  status: ShipmentStatus;
  legs: ServiceLeg[];
  isDemo: boolean;
  createdAt: string;
}

export interface RoomMessage {
  id: string;
  shipmentId: string;
  authorKind: MessageAuthorKind;
  authorLabel: string;
  visibility: MessageVisibility;
  body: string;
  createdAt: string;
}

export interface RoomDocument {
  id: string;
  shipmentId: string;
  name: string;
  version: number;
  status: DocumentStatus;
  addedBy: string;
  createdAt: string;
}

export interface RoomTask {
  id: string;
  shipmentId: string;
  title: string;
  ownerLabel: string;
  dueDate?: string;
  status: TaskStatus;
}

export interface RouterData {
  version: number;
  requests: ShipmentRequest[];
  invitations: PartnerInvitation[];
  shipments: Shipment[];
  messages: RoomMessage[];
  documents: RoomDocument[];
  tasks: RoomTask[];
  savedAt: string;
}

/** A dispatch candidate derived live from existing datasets (never copied). */
export interface PartnerCandidate {
  key: string;
  name: string;
  source: 'companies';
  role: string;
  categoryLabel: string;
  locationLabel: string;
  services: string;
  verification: string;
  /** Exact gazetteer match for the location label, when one exists. */
  matchedLocationId?: string;
  matchedLocationName?: string;
}

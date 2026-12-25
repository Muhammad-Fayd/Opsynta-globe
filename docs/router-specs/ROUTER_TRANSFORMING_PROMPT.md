# ROUTER — Transformation Prompt
## Transform the existing OPSYNTA Global Logistics Intelligence Globe into ROUTER

You are acting as a senior product designer, product architect, and hands-on full-stack engineer. Your task is to transform the **existing OPSYNTA Global Logistics Intelligence Globe application** into **ROUTER**, using the current application as the starting point—not to create a separate unrelated project.

This is an implementation task, not a brainstorming exercise. Inspect the existing codebase, understand its architecture, then make the transformation in the project itself. Do not stop after producing a plan.

---

# 1. Sources of truth and priority

Use these sources in this order:

1. **`ROUTER.md` at the project root** — the product's founding specification, operating model, privacy principles, workflow, and MVP boundaries. Read it before changing the application. Treat its locked decisions as authoritative.
2. **The supplied OPSYNTA Globe screenshot** — the visual reference for the existing product: dark command-center aesthetic, left icon rail, global 3D globe, floating data panels, compact top bar, route arcs, glowing nodes, and 3D/2D controls. Preserve the strongest visual assets and interaction patterns where they support ROUTER.
3. **The existing application code** — its actual framework, routing, map/globe renderer, state model, authentication, database, components, and styling. Reuse working foundations where possible.

If an existing implementation conflicts with `ROUTER.md`, follow `ROUTER.md` for product behavior. Do not invent facts, integrations, data, capabilities, or legal authority to fill gaps. Record unresolved technical or product gaps in the final implementation notes.

---

# 2. Product transformation: what ROUTER is

Rebrand and reshape the application into:

**ROUTER — The Neutral Operating Network for Freight**

ROUTER is a closed, curated freight intelligence and shipment-orchestration network. It connects real shipment demand with selected, qualified logistics partners and coordinates their work through a controlled digital workflow.

ROUTER is not:

- A public freight directory.
- An open load board.
- A public marketplace where every partner sees every request.
- A conventional freight forwarder or carrier by default.
- A public map of customer shipments.
- A paid-ranking scheme where partners can buy priority.
- A generic analytics dashboard detached from real shipment operations.

The product must communicate one clear operating principle:

> **ROUTER manages the process. The parties retain their responsibilities. Every authorized action leaves a record.**

Customers submit shipment requests to ROUTER. ROUTER operations reviews and qualifies each request, then manually chooses which partner or limited group of partners should receive an invitation. A partner's Active or Available status must never automatically send it a request. Invitation acceptance, quotation, and confirmed execution are separate states.

Both customers and partners are paid subscribers of ROUTER through separate role-specific subscription plans. They may also pay separately defined shipment-specific service fees for work ROUTER performs on an individual shipment. These are two distinct revenue streams: recurring subscription revenue and shipment-service revenue. Do not present ROUTER as taking a commission from the cargo value or becoming a legal party to the shipment by default. Do not hard-code unapproved prices, plan limits, or billing terms.

---

# 3. Transformation objective

Turn the current globe-first application into a **ROUTER Operations Command Center** while retaining the global globe as its signature visual centerpiece.

The globe is no longer a generic logistics intelligence visualization. It becomes a navigable operational view of:

- Approved partner coverage and capabilities.
- Active ROUTER shipments and their confirmed service legs.
- Shipment origins, destinations, and operational handoffs.
- Network activity and coverage, shown only to users authorized to see it.
- Operational exceptions or milestones, but only when supported by real recorded events.

The globe is a navigation and intelligence surface. It must lead into real records, workflows, and shipment rooms. It must not be a decorative animation with fake live data.

**Do not discard the current globe implementation unless it is technically broken.** First inspect and reuse its renderer, lighting, textures, route arcs, marker system, camera controls, and 2D fallback if they exist and are maintainable.

---

# 4. Visual direction — preserve the existing strength, make it more purposeful

Use the supplied screenshot as the visual starting point.

## Preserve and refine

- Deep black / midnight navy canvas.
- Electric blue globe and restrained blue route arcs.
- Soft luminous partner and shipment markers.
- Glass-like dark panels with subtle borders and restrained shadows.
- Slim left vertical navigation rail.
- Compact top command bar.
- Clear 3D / 2D switch and map zoom controls.
- Floating metric cards around the globe.
- Smooth camera movement and subtle motion, not excessive animation.

## ROUTER color language

Use color semantically and consistently:

- **Electric blue:** primary navigation, active selection, confirmed route visualization, important interactive elements.
- **Emerald / green:** verified, completed, healthy, or on-time states.
- **Amber:** pending response, awaiting information, approaching deadline, or needs attention.
- **Red:** overdue, confirmed exception, blocked, or critical risk.
- **Muted gray:** inactive, historical, unavailable, or unverified information.
- **Violet (optional, restrained):** internal ROUTER-only workflow or privileged operations state.

Do not use green or gold tiers as an unexplained quality score. Partner performance, operational activity, approval status, and verification are separate dimensions.

## Quality bar

The redesigned interface should feel like a premium, calm, high-trust freight operations system—not a gaming interface, crypto dashboard, or generic admin template.

Maintain:

- Strong typography hierarchy and readable small labels.
- Good contrast on every card and chart.
- Consistent spacing and icon sizing.
- Clear loading, empty, error, success, and disabled states.
- Responsive behavior for laptop, desktop, and tablet; mobile should remain usable even if the globe becomes a compact secondary view.

Do not clutter every available space with widgets. Preserve negative space around the globe.

---

# 5. Rebrand the entire existing product

Replace OPSYNTA naming with ROUTER across the UI, page titles, metadata, navigation, logos/wordmarks, demo labels, and relevant in-app copy.

Use the exact name **ROUTER**. Do not retain “Opsynta”, “Opsynta Globe”, “Global Logistics Intelligence Globe”, or old project terminology in user-facing UI.

Suggested product descriptor:

**ROUTER — The Neutral Operating Network for Freight**

Suggested short tagline:

**The right partners. The right responsibilities. One controlled shipment workspace.**

Create a clean text-based ROUTER wordmark if no approved logo asset exists. Do not invent a complex symbol or make an image-generation dependency. Keep the design system easy to replace when a final logo is approved.

---

# 6. Main application shell and navigation

Retain the current left-side icon rail and compact top bar, but change their information architecture to ROUTER.

## Suggested primary navigation

1. **Overview** — ROUTER operations command center / global network map.
2. **Requests** — incoming customer shipment requests awaiting review and qualification.
3. **Dispatch** — Match & Assign control room, partner candidates, invitations, and response states.
4. **Shipments** — active, upcoming, at-risk, completed, and cancelled shipments.
5. **Partners** — private partner intelligence profiles and capability coverage.
6. **Customers** — private customer profiles, relationship history, and shipment activity.
7. **Shipment Rooms** — shipment-specific correspondence, chat, documents, tasks, and milestones.
8. **Alerts & Tasks** — missing information, overdue actions, pending approvals, and approaching deadlines.
9. **Intelligence / Reports** — authorized performance, network coverage, operational, and commercial metrics.
10. **Administration** — users, roles, permissions, partner approvals, audit trail, and settings.

Use a sensible grouping or secondary navigation if the current app layout cannot fit all items. Do not make every item a full new complex module in the first implementation. Prioritize functional navigation and the core workflow.

## Top command bar

Adapt the existing top row into:

- ROUTER brand / current workspace.
- Global search for permitted records (shipments, request IDs, partners, customers, ports, cities).
- Compact counters for **Requests needing review**, **Pending partner responses**, **Active shipments**, and **Critical alerts**.
- Notifications.
- Language control if already supported; preserve Arabic/English capability if it exists.
- Authenticated user and role menu.

Do not use a meaningless decorative “Premium” badge. ROUTER has a real paid-subscription model: implement distinct paid Customer Plans and Partner Plans, plan comparison / selection, account billing areas, subscription status, invoices, renewal and plan-management flows. Display the signed-in organization's actual plan and subscription status where appropriate. Plan names, prices, billing intervals, entitlements, and usage limits must come from configurable product data or admin settings—not invented hard-coded values. Do not include fictitious counters or pretend a payment has succeeded.

---

# 7. Default screen: ROUTER Global Operations View

The first screen should preserve the globe-first composition from OPSYNTA, but the cards and signals must now serve ROUTER operations.

## Main globe

The globe should be the visual anchor, centered and large enough to understand. Use clear map layers and a compact legend.

### Map entities and visual distinctions

Distinguish at minimum:

- **Partner coverage node:** an approved partner location or coverage point.
- **Active shipment origin / destination:** a shipment endpoint.
- **Shipment service leg:** a route or handoff between responsible parties.
- **Operational exception:** an alert marker attached to a shipment or milestone.
- **Network coverage density:** aggregated, privacy-safe coverage—not a raw public list of partners.

Do not use one identical glowing dot for every entity. Use marker shape, line style, color, or icon and include a legend.

### Route visualization rules

- Draw a route only when the relevant route or service leg is recorded.
- Visually distinguish planned, invited/awaiting confirmation, confirmed, in-progress, and completed legs.
- Do not imply GPS/live vessel tracking unless a real integration and data source exist.
- A planned line is not a live tracking line.
- A multi-leg shipment may involve multiple partners; show the relevant handoffs rather than pretending every door-to-door shipment is one simple direct line.
- Clicking a shipment route opens its shipment summary and a path to its private Shipment Room.
- Clicking a partner node opens an authorized partner summary card, not a public phonebook.
- Clicking a location may filter partner coverage and shipments for users with permission.

### Role-aware map privacy

- ROUTER Admin / Operations may see authorized network coverage and operational records needed for dispatch.
- A customer sees only its own shipment locations, stages, authorized partners, and relevant aggregated information.
- A partner sees only its own coverage profile and the shipment legs / records assigned to it or otherwise authorized.
- Never expose another customer's shipment, cargo, pricing, identity, partner relationship, or route details to unrelated accounts.

## Replace the current floating panels

Use a restrained arrangement around the globe:

### Left-side operational panel

Prioritize action queues, not vanity statistics:

- New requests requiring qualification.
- Requests ready for partner selection.
- Partner invitations awaiting response.
- Active shipments requiring action.
- Overdue / at-risk tasks.

Show a clear number, concise label, and click-through to the relevant filtered queue.

### Right-side intelligence panel

Show a limited set of useful network signals:

- Approved partners by service / region (internal view only).
- Partner capability coverage for selected filters.
- Active shipment distribution by stage.
- Completed shipment trend, with a defined reporting period.
- Response or execution indicators only when there is sufficient real data.

Do not create graphs that imply statistical significance from one or two records. Do not use arbitrary percentages.

### Bottom / lower-left quick panel

Replace the old generic “Command the globe” field with a ROUTER quick-action or command palette entry, for example:

- Create request (admin only if applicable).
- Review new request.
- Find partner capability.
- Open shipment by reference.
- View overdue tasks.

The action must be functional or clearly marked as a prototype—not decorative.

### Bottom / lower-right controls

Preserve 3D / 2D and zoom controls if they work. Add reset view / recenter only if it can be implemented reliably. Do not add nonfunctional controls.

---

# 8. The core operating workflow must drive the product

The primary workflow is:

**Customer Request → ROUTER Review → Manual Match & Assign → Partner Invitation → Partner Response → Quote / Clarification → Customer Confirmation → Shipment Room → Execution → Completion → Separate Service Fees**

Implement the following concepts consistently across UI states, data, and labels.

## 8.1 Customer request

A customer submits a shipment request to ROUTER. It does not go directly to a partner.

Capture fields progressively where relevant:

- Origin and destination.
- Requested service scope (single leg or door-to-door).
- Cargo description and category.
- Equipment type and quantity.
- Weight, dimensions, volume, and packaging where applicable.
- Dangerous goods / regulated cargo details only when relevant and supported.
- Ready date, requested timing, and known milestones.
- Incoterm / responsibilities when known.
- Required parties and contacts, subject to data minimization.
- Documents and supporting information.
- Customer notes and special requirements.

Allow incomplete drafts and a “Needs information” state. Do not force users to know every technical field before they can begin.

## 8.2 ROUTER Match & Assign

This is a central product differentiator and should be clearly represented in the admin experience.

ROUTER Operations must be able to:

- Review and qualify the request.
- Identify potential partner candidates using services, geography, cargo/equipment fit, capability verification, data freshness, request-specific availability, and relevant work history.
- See why a partner is a possible match and which facts still need confirmation.
- Select one partner or a deliberately limited group of partners.
- Record the assignment/invitation reason, selected shipment leg or scope, response deadline, and information disclosed.
- Send only the selected recipients a private invitation.

**No automatic broadcast. No auto-assignment based on Active status.** Algorithmic recommendations may be a future feature, but final assignment remains under human ROUTER control in the MVP.

## 8.3 Conditional handshake and partner response

Keep these stages separate:

1. Invitation sent.
2. Partner accepts invitation to assess / quote, declines, or requests clarification.
3. Partner submits quotation and scope.
4. ROUTER reviews and normalizes the offer.
5. Customer reviews and selects / confirms.
6. Partner confirms the specific execution scope and terms.
7. Shipment leg becomes confirmed / assigned for execution.

A partner pressing “Accept invitation” must not be interpreted automatically as acceptance of an unagreed price, liability, or shipment execution commitment.

## 8.4 Shipment Room

Each shipment must have a private workspace containing, as permitted:

- Shipment overview and reference.
- Authorized parties and responsibilities.
- Service legs and assigned providers.
- Shipment-specific chat.
- Correspondence log.
- Documents and version history.
- Tasks and responsible persons.
- Milestones and deadlines.
- Partner / customer confirmations.
- Exceptions and resolution history.
- Audit / activity timeline.

A shipment room should be reachable from the globe, shipment list, request queue, notifications, and partner/customer workspace.

### Correspondence and documents

ROUTER is intended to hold the working correspondence and document record for the shipment. Support uploads, message threads, sender, timestamp, recipients, versioning, and status. Preserve the distinction between:

- Internal ROUTER notes (ROUTER staff only).
- Shipment-specific messages visible to selected participants.
- Partner-to-customer or party-to-party messages in a permitted existing relationship.
- Formal external communications that must still be sent or received through an official external channel.

Do not claim that an email or official shipping-line submission was sent merely because a user uploaded a document to ROUTER. A future email/carrier integration must be real and auditable.

## 8.5 Relationship chat

Allow a private continuing conversation between a customer and partner who have a legitimate current or previous ROUTER working relationship, according to the permission model in `ROUTER.md`.

A relationship chat must not expose unrelated shipments. When a new commercial request emerges from the conversation, provide a clear action to create a new ROUTER request / shipment record. Keep shipment-specific messages linked to the relevant shipment room.

## 8.6 Notifications and operational tasks

Support the data model / UI for notices such as:

- Missing UCR number reported by an authorized source.
- Missing or corrected document.
- Awaiting partner response.
- SI cut-off / VGM / CY cut-off / gate-in deadline, when the dates are actually supplied and confirmed.
- Approaching free-time expiry, when applicable dates and rules are known.
- Task due / overdue.
- Partner or customer action required.

A UCR or cut-off alert must identify the source, responsible party, due date, and confirmation status where available. ROUTER records and communicates actual third-party charges; it must not invent, impose, or relabel a charge as an official penalty.

---

# 9. Living Partner and Customer Cards

The current dashboard's floating statistics should evolve into useful, dynamic profile cards. These are not static marketing tiles.

## Partner card

Show, according to permissions and data quality:

- Partner name, city / country, and operational role.
- Approval / verification status.
- Services, geography, equipment, and cargo capabilities.
- Last capability confirmation date.
- Current network activity state.
- Last ROUTER action or shipment event (privacy-safe; internal view may show more detail).
- Completed shipments in a defined period.
- Current assigned / in-progress shipment count.
- Response rate and response time, when sample size is meaningful.
- On-time / completion signals, with period and denominator.
- Evidence confidence / sample size.

Keep these dimensions separate:

- Approval / verification.
- Activity / recency.
- Request-specific availability.
- Business volume.
- Execution performance.

A dormant partner is not automatically a bad partner. ROUTER may re-contact it for a relevant new request to confirm current availability. A decline on an unsuitable request must not automatically lower its performance.

## Customer card

Show, according to permissions:

- Customer organization and main operating location.
- Completed shipment volume and defined period.
- Active shipment count.
- Recent activity.
- Request response / completion indicators where relevant.
- Service and relationship history.
- Customer-side service fee status where permitted.

## Tiers and colors

If the current app has a tier treatment, refine it rather than inventing arbitrary status. Any Platinum / Gold / Silver concept must be earned, evidence-based, time-bounded, and revisable. It must not be purchasable and must not independently determine assignment.

Use a tasteful card accent or border treatment to make volume / performance differences scannable, but always show the underlying metric and definition. Avoid a single unexplained “score” that combines volume, response speed, and quality.

Never reveal a previous customer's name, cargo, route, price, or shipment-specific information on a partner's public or network-wide card. Detailed last-operation information is visible only to authorized ROUTER staff and participants entitled to see it.

---

# 10. Role-aware workspaces

Create or preserve role-specific views using the current authentication and authorization architecture where available.

## ROUTER Admin / Operations

This is the primary MVP experience. It should support:

- Request intake and qualification.
- Manual partner discovery and assignment.
- Invitation response management.
- Offer review.
- Shipment Room access for authorized operations staff.
- Partner and customer records.
- Operational queue, tasks, deadlines, exceptions, and completion.
- Network map and internal intelligence.
- Separate customer and partner shipment service-fee records.
- Subscription management for customer and partner organizations, including plan status, renewals, failed payments, cancellations, and approved evaluation grants.

## Customer workspace

The customer sees:

- Its own requests and shipments only.
- Missing information requests and required customer actions.
- Options / offers selected for its request.
- Confirmed shipment plan and responsible service providers.
- Its Shipment Rooms, permitted chat, documents, tasks, and milestones.
- Its own activity and shipment-specific service fee records.
- Billing / Plan area with current customer subscription, entitlements, usage, renewal, invoices, and payment status.

The customer must not see the private network directory, unrelated partners, other customers, internal ROUTER notes, internal ranking logic, or another customer's pricing and activity.

## Partner workspace

The partner sees:

- Its own organization and capability profile.
- Verification information and required updates.
- Only invitations assigned by ROUTER.
- The exact scope and minimum necessary information for each invitation.
- Its own quotations, confirmed assigned legs, Shipment Rooms, required documents, chat, tasks, and milestones.
- Its own work history and performance evidence.
- Its own shipment-specific service fee records.
- Billing / Plan area with current partner subscription, entitlements, usage, renewal, invoices, and payment status.

The partner must not see other partners' profiles or responses, unrelated customer requests, or the network's full shipment map.

If a full backend permission model does not yet exist, do not pretend front-end conditional rendering is sufficient security. Build the UI with role-aware routes and clearly document that server-side access enforcement is required before production data is used.

## Subscription and billing workspace — required product capability

ROUTER is a paid network and SaaS platform. Subscription functionality is part of the product, not a decorative badge or a future idea to omit from the interface.

### Separate plan families

- Build a **Customer Plans** catalogue for shipper/customer organizations.
- Build a **Partner Plans** catalogue for approved logistics partners.
- Each plan family has its own feature entitlements, included seats, usage limits, and service descriptions.
- A production customer or partner organization must have ROUTER approval and an active paid subscription appropriate to its role to participate in the private network.
- Do not create an open, permanently free public membership tier. A limited evaluation may be granted individually by ROUTER administrators only, with explicit scope, owner, expiry, and audit record.

### Subscription management experience

For both customer and partner accounts, provide a Billing / Plan area showing:

- Current plan and organization subscription status.
- Included features, seats, usage limits, and current usage where measurable.
- Billing interval, next renewal date, and renewal / cancellation terms.
- Invoice and payment history.
- Payment method and plan-management actions where supported by the payment provider.
- Upgrade, downgrade, renewal, cancellation, and payment-failure states where the provider and product rules support them.

Provide a plan comparison and selection flow with customer-specific and partner-specific content. The exact plan names, prices, currencies, intervals, and entitlements must be configurable by ROUTER administrators or loaded from the billing catalogue. Do not invent amounts or present placeholder prices as real.

### Subscription rules

- Subscription payment buys platform access and the entitlements stated in the plan. It does not buy shipment assignments, partner ranking, favorable matching, guaranteed work, a Platinum status, or access to unrelated private records.
- Partner selection remains based on shipment requirements, capabilities, verification, request-specific availability, and evidenced performance—not subscription price.
- Keep subscription status separate from partner approval, verification, activity, availability, and performance.
- Keep recurring subscription invoices separate from shipment-specific service-fee invoices in the UI, database, reports, and accounting exports.
- Show both subscription charges and shipment-specific service charges clearly when both apply; never disguise duplicate billing.
- Enforce plan entitlements server-side. Front-end hiding alone is not security.
- Model pending, active, past-due, grace-period, suspended, cancelled, expired, and reactivated states as appropriate. Do not delete shipment history or records when a subscription lapses; apply configured access rules.
- ROUTER admin needs plan configuration, organization subscription management, billing exception handling, approved discounts / evaluation grants, and subscription metrics.
- Implement a real payment-provider integration only if a provider is already configured or has been explicitly selected and credentials are available. Otherwise build the integration boundary and honest pending state; never simulate successful checkout, collection, renewal, or activation.

### Revenue separation

The product must clearly represent two independent revenue streams:

1. **Recurring subscription revenue** from customer and partner organization plans.
2. **Shipment-specific service revenue** from separately defined coordination and operational services delivered for an individual shipment.

Do not replace the recurring subscription model with shipment fees alone. Do not replace shipment-specific service fees with subscription charges alone.

---

# 11. Data authenticity and demo mode

Inspect existing data sources before adding or changing data.

- Reuse the current backend and database if they are already functional and suitable.
- Do not replace an existing working backend simply for convenience.
- Do not silently migrate or delete existing records.
- Do not make invented numbers appear real.
- If the application is currently a prototype, use clearly labeled **Illustrative demo data** and keep it isolated from production records.
- Do not show “19 total records”, “10 shipments”, “99.4% reliability”, or other old demo figures as real ROUTER performance.
- Completed shipment counters count only shipments that meet a defined completed state and have completion evidence.
- Invitation count, quotes, registrations, and requests must never be counted as completed shipments.
- Every operational statistic must have a defined source, period, and denominator where appropriate.

Where the project has no backend for a feature, create a clean service/data abstraction and a clearly labeled prototype interaction. Do not simulate successful email delivery, payment, booking, carrier API access, official filing, live container tracking, or escrow.

---

# 12. Suggested core data entities

Inspect the current schema and reuse or adapt it. Do not create duplicate models if equivalent entities already exist.

The ROUTER product concept needs to support these records over time:

- Organization
- User / OrganizationMembership / Role
- PartnerProfile
- PartnerCapability
- PartnerVerificationRecord
- CustomerProfile
- ShipmentRequest
- Shipment
- ShipmentLeg / ServiceStage
- ShipmentParticipant / AccessGrant
- PartnerInvitation / Assignment
- PartnerResponse
- Quotation / QuotationLine
- ConfirmedScope / ExecutionCommitment
- ShipmentRoom
- Message / Conversation
- Document / DocumentVersion
- CorrespondenceEvent
- Task
- Milestone / MilestoneEvent
- Notification
- OperationalException
- PerformanceEvent / OutcomeEvidence
- ServiceFeeRecord / InvoiceStatus
- SubscriptionPlan / PlanEntitlement
- OrganizationSubscription / SubscriptionStatus
- SubscriptionInvoice / BillingPayment / CreditNote
- SubscriptionEvent / EntitlementGrant
- AuditLog

Use stable IDs and relationships. Record source and timestamp for operational facts. Keep internal notes, party-visible messages, and document access scopes separate. Avoid storing the same fact in multiple places when it can be derived from an authoritative record.

---

# 13. Technical implementation constraints

Before coding:

1. Inspect the repository structure and identify the framework, build tool, current routing, styling system, globe renderer, chart components, state management, authentication, database, and available APIs.
2. Identify the current app entry point and current Overview / Global View implementation.
3. Identify which existing controls actually work and which are placeholders.
4. Read `ROUTER.md` fully enough to understand relevant workflows and permissions.
5. Produce a concise internal implementation plan, then proceed with the implementation.

During implementation:

- Preserve existing stack and conventions unless there is a compelling technical reason to change them.
- Prefer incremental refactoring over a full rewrite.
- Do not replace the globe library or rendering engine unless the current one is broken, unmaintainable, or cannot support the required interactions.
- Keep map rendering and business logic separated.
- Keep data access behind a service/repository layer where feasible.
- Build reusable UI components for cards, status badges, drawers, tables, filters, and timeline events.
- Use typed models / schemas if the project supports them.
- Handle empty states, errors, loading, and permission denial.
- Do not add new packages without checking whether the current stack already provides the capability.
- Do not introduce unnecessary heavy animation, large dependencies, or repeated expensive map renders.
- Respect existing performance constraints. Provide a useful 2D or static fallback if WebGL is unavailable.
- Preserve accessibility: keyboard navigation, focus states, labels, contrast, and responsive layout.

Do not perform a destructive migration or remove old data without explicit authorization.

---

# 14. Implementation sequence

Implement in the following order. Keep the existing application runnable after each major step.

## Pass 1 — Audit and rebrand shell

- Inspect current app and document architecture.
- Rename user-facing OPSYNTA branding to ROUTER.
- Update product title, top bar, navigation, labels, and visual tokens.
- Preserve the existing globe as the primary Overview view.
- Replace old logistics-intelligence widgets with ROUTER-oriented operational placeholders backed by clearly labeled demo data or actual records.

## Pass 2 — ROUTER Overview / Global Operations View

- Distinguish partner nodes, shipment endpoints, route legs, and alerts.
- Add map legend and useful filters.
- Make map selections open real UI drawers / detail panels.
- Add left action queues and right network intelligence cards.
- Add functioning navigation from each metric to its filtered list.
- Ensure role-aware visibility and avoid exposing unrelated shipment data.

## Pass 3 — Requests and Match & Assign

- Build a request list and request detail view.
- Build qualification / missing-information states.
- Build candidate partner matching UI for ROUTER staff.
- Add explicit manual selection and invitation creation.
- Show invitation state and response deadline.
- Ensure no request is broadcast automatically.

## Pass 4 — Partner and Customer cards

- Build structured profile cards / detail pages.
- Separate approval, activity, availability, volume, and performance indicators.
- Include recency and evidence/sample context.
- Enforce the privacy rules described above.

## Pass 5 — Shipment list and Shipment Room

- Build shipment overview and multi-leg structure.
- Build shipment-specific conversation / correspondence UI.
- Build document list with version, source, access scope, and status.
- Build task and milestone timeline.
- Add internal notes separate from party-visible messages.
- Add role-specific visibility.

## Pass 6 — Subscriptions, billing, service fees, and alerts

- Implement separate paid Customer Plans and Partner Plans with configurable entitlements and plan limits.
- Build account Billing / Plan areas and ROUTER admin subscription management.
- Track subscription invoices and shipment-specific service-fee invoices separately.
- Enforce subscription entitlements server-side and preserve records if an account lapses.
- Implement real payment collection only when a provider is configured; do not simulate successful payment or activation.
- Show actionable tasks and deadlines only when supported by known data.
- Include examples such as missing UCR as configurable workflow events, not hard-coded official claims.
- Do not implement payment holding / escrow in this pass.

## Pass 7 — Validation and polish

- Run the available lint, typecheck, unit tests, and production build.
- Fix errors introduced by the transformation.
- Verify routes, controls, role conditions, map interactions, and responsive layout.
- Check for stale OPSYNTA labels and old demo figures.
- Summarize implemented, partially implemented, and not implemented items honestly.

If the full sequence is too large for one safe pass, complete the highest-priority usable slice first: rebranded shell + ROUTER Overview + request intake + manual Match & Assign + partner response + Shipment Room foundation. Leave a clear, actionable backlog for the remaining work. Do not fake completion.

---

# 15. Acceptance criteria

The transformation is successful only when all applicable criteria below are satisfied.

## Product identity

- [ ] The UI is branded ROUTER, not OPSYNTA.
- [ ] It presents ROUTER as a neutral operating network, not a freight carrier or public directory.
- [ ] The existing globe visual foundation is retained and made meaningful.

## Globe and Overview

- [ ] Partner coverage and shipment activity are visually distinguishable.
- [ ] Planned routes are not misrepresented as live tracking.
- [ ] Selecting a shipment opens its authorized shipment details / Shipment Room.
- [ ] Selecting a partner opens an authorized partner profile.
- [ ] Overview metrics lead to useful filtered queues.
- [ ] No fabricated operational metrics are presented as real.

## Request and assignment workflow

- [ ] Customers submit requests to ROUTER first.
- [ ] ROUTER staff can review and qualify a request.
- [ ] ROUTER staff manually choose the invitation recipients.
- [ ] Active / Available status does not trigger automatic distribution.
- [ ] Invitation acceptance, quote, customer confirmation, and execution acceptance are distinct states.

## Network and privacy

- [ ] Partner and customer views are role-aware.
- [ ] Customers cannot see unrelated customer or partner records.
- [ ] Partners cannot see unrelated requests or other partners' profiles / responses.
- [ ] Shipment documents and messages use shipment-level access rules.
- [ ] The UI does not reveal sensitive prior shipment details on network-wide cards.

## Shipment Room

- [ ] A shipment has a private room for authorized correspondence, documents, tasks, milestones, and activity.
- [ ] Internal ROUTER notes are distinct from party-visible messages.
- [ ] Document versions and sender / timestamp information are represented.
- [ ] The UI does not claim external email / carrier submission occurred unless a real integration confirms it.

## Subscriptions and billing
- [ ] Separate paid Customer Plans and Partner Plans exist.
- [ ] The customer and partner can view their current plan, entitlements, usage, renewal, invoices, and payment status.
- [ ] ROUTER Admin can configure plans, entitlements, and organization subscription status.
- [ ] Subscription status is separate from network approval, verification, operational activity, and performance.
- [ ] Subscription entitlements are enforced server-side.
- [ ] Recurring subscription charges are clearly separated from shipment-specific service fees.
- [ ] No plan tier buys ranking, preferential assignment, or access to unrelated private shipment data.
- [ ] No fictitious payment success, invoice settlement, or subscription activation is shown.

## Engineering quality

- [ ] Existing project conventions and working systems are preserved where practical.
- [ ] The application builds and runs.
- [ ] No destructive changes to existing data are made.
- [ ] Empty / loading / error states are handled.
- [ ] Map performance and a fallback are considered.

---

# 16. Explicit non-goals — do not build these now

Do not expand the scope by implementing any of the following unless the existing project already has a real, tested capability and it is necessary for the requested transformation:

- Direct shipping-line integrations or carrier APIs.
- Publicly searchable partner directory.
- Automatic assignment or open broadcast.
- Live vessel / container GPS tracking without an actual data source.
- Automated booking or official shipping instruction submission.
- Customs filing or legal representations.
- Escrow or holding third-party shipment funds.
- Automated AI partner decisions without ROUTER human approval.
- Public customer shipment map.
- Paid Platinum / Gold rank boosts or any payment-based partner-ranking advantage.
- An open, permanently free public membership tier.
- Arbitrary performance scores or unverified shipment counters.
- Every possible shipment type, geography, and logistics service in the first release.

The goal is a coherent, credible ROUTER foundation—not a huge collection of unfinished modules.

---

# 17. Final instruction to the coding agent

Work directly in the existing OPSYNTA Globe project and transform it into ROUTER.

Do not merely describe what should be done. Inspect, implement, run, and verify.

At the end, provide a concise but specific report with:

1. What parts of the existing OPSYNTA Globe were preserved.
2. What was rebranded or redesigned for ROUTER.
3. Which workflows are genuinely functional.
4. Which features are currently prototype / demo only.
5. Which backend, database, authentication, or integration capabilities are still missing.
6. Tests, lint, typecheck, and build results.
7. The highest-priority next implementation step.

Be explicit about limitations. Never describe a mock interaction as a completed integration or claim that a feature works if it has not been tested.

**The desired outcome:** the original global 3D globe remains the visual command surface, but the application now behaves and reads like ROUTER: a closed freight intelligence network, a human-controlled dispatch system, and a private operating environment for real shipments.

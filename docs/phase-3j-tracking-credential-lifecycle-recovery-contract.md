# Phase 3J — Tracking credential lifecycle and customer recovery contract

**Status:** Documentation-only design slice; G1/G2/G3 approval and implementation review are required before operational work.  
**Parent:** Phase 3I customer status lookup security contract (PR #53).  
**Purpose:** Define the complete lifecycle for issuing, activating, renewing, rotating, revoking, expiring and recovering a customer's tracking credential.  
**Production effect:** None. This document creates no credential, endpoint, database object, secret, contact-verification flow or customer-facing tracking capability.

## 1. Goal and boundary

P3I defines how a requester proves entitlement to a customer-status lookup. P3J defines how the proof is managed over time without weakening P3I's authorization boundary.

The credential is an authorization proof, not an order identifier. An order reference alone never grants access. Every future implementation must preserve the P3H-minimised response DTO and all P3I protections.

This phase specifies policy and acceptance criteria only. It deliberately does not select a customer account model, verification channel, expiry duration, retention period or support override policy on behalf of the business owner.

## 2. Credential lifecycle model

The future backend should treat each credential as having one authoritative lifecycle state:

| State | Meaning | Permitted next state |
|---|---|---|
| PENDING_VERIFICATION | A credential issuance workflow has started, but the required customer proof has not been completed. It grants no lookup access. | ACTIVE, EXPIRED, REVOKED |
| ACTIVE | All owner-approved issuance and identity checks succeeded; the proof may be used subject to P3I controls. | SUPERSEDED, EXPIRED, REVOKED |
| SUPERSEDED | A replacement credential took effect. This credential is permanently unusable. | Terminal |
| EXPIRED | The approved validity policy elapsed. This credential is permanently unusable. | Terminal |
| REVOKED | An authorised revocation event invalidated the credential. This credential is permanently unusable. | Terminal |

A terminal credential must never be reactivated. Recovery creates a new credential through the approved issuance workflow; it does not restore or disclose an old credential.

Temporary rate limiting or abuse response is a separate access-policy decision, not a credential lifecycle state. Do not lock an entire customer or order because one credential receives repeated failed attempts.

## 3. Lifecycle invariants

A future implementation must enforce these invariants:

1. A credential is unusable until the owner-approved customer verification step has completed.
2. A credential is bound to exactly one intended customer-status resource and one approved authorization context. It cannot be transferred to a different order or customer.
3. At most one credential may be ACTIVE for a given lookup resource unless the business and security owners explicitly approve a narrowly defined overlap policy.
4. Rotation must make the previous credential unusable as part of the same atomic state change that activates its replacement. There must be no period in which both old and new credentials are accepted by default.
5. SUPERSEDED, EXPIRED and REVOKED credentials are terminal. Retries cannot move them back to ACTIVE.
6. A retry of the same issuance, recovery or rotation operation must not create additional active credentials or duplicate customer notifications.
7. The system must never reveal an existing raw credential to a customer-support operator or recover it from storage. A replacement is issued instead.
8. A failed recovery attempt must not disclose whether an order reference exists or whether it belongs to another person.
9. Every state-changing action must have an attributable, privacy-minimised audit event.
10. All lookup attempts still pass the P3I authorization, abuse-resistance and P3H response-minimisation controls.

## 4. Issuance and activation policy

The eventual owner-approved flow must make the following decisions explicit before implementation:

- Which customer identity model is used: authenticated account ownership, or guest proof-of-possession under the P3I approval conditions.
- Which customer-contact channel is permitted for verification and how control of that channel is established.
- Which business event makes a tracking credential eligible for issuance.
- Whether a customer must complete a challenge before activation, and how the challenge is invalidated after use or expiry.
- Who owns delivery failures, duplicate submissions, incorrect contact details and customer support escalation.
- What validity period, renewal policy and retention/deletion schedule are approved.

The required state progression is:

1. An eligible workflow is initiated by a trusted backend event or an authenticated customer action.
2. The backend creates a non-active PENDING_VERIFICATION lifecycle record. No lookup is permitted in this state.
3. The approved customer verification process is completed and independently checked by the trusted backend.
4. On successful verification, the backend activates the credential and records the policy revision used.
5. On failed, abandoned or time-expired verification, the pending credential is expired or revoked. It is never silently activated.

Do not trust a browser flag, hidden form field, localStorage value, supplied customer ID, order reference, WhatsApp message text or unverified contact detail as proof of customer control.

## 5. Renewal, resend and rotation

**Renewal:** A credential approaching or reaching its approved expiry must follow a documented renewal policy. Renewal must not extend access merely because a client retries a request. The policy must define whether renewal requires fresh customer verification.

**Resend:** A resend operation must not retrieve and resend a previously stored raw credential. The system must either deliver a separately approved, short-lived verification challenge or perform a new issuance/rotation after the required identity checks. Resend attempts need bounded cooldowns, layered throttling and generic responses.

**Rotation:** Rotation is required when a customer requests replacement through an approved proof path, when compromise is suspected, or when an owner-approved policy requires it. The backend must create the replacement under a pending state, complete required verification, and then atomically activate the replacement while marking the previous credential SUPERSEDED. If the operation fails before commit, the previous credential remains in its prior valid state; after commit, it must no longer work.

**Retry safety:** Issuance, resend and rotation operations must use an idempotent operation boundary. Repeating the same operation must return a generic safe outcome and must not create multiple active credentials or send uncontrolled duplicate messages.

## 6. Revocation and expiry

A credential must be revocable through a trusted backend path for at least these policy-defined events:

- Customer-reported loss or suspected disclosure.
- Security monitoring or abuse response.
- Customer identity/ownership changes that invalidate the prior proof.
- Order cancellation, closure or another business lifecycle event only where the business owner has explicitly approved that consequence.
- Support action permitted by an owner-approved role and escalation policy.

Revocation must take effect immediately after the authoritative state change. A cache, replica, CDN or client session must not continue to authorize a revoked credential.

Expiry duration, grace periods, renewal windows and retention periods remain undecided. Do not insert arbitrary fixed periods into code or customer-facing copy. G1 and G3 must approve these values; G2 must approve operational storage and deletion behaviour.

## 7. Customer recovery and support boundaries

The recovery journey must preserve the same identity assurance as initial issuance:

- **Authenticated customer:** re-establish the customer's authenticated session and verify server-side ownership. Do not trust client-supplied ownership identifiers.
- **Guest customer:** repeat the approved proof-of-control process for the verified contact channel. A reference or order details alone are not sufficient.
- **Lost or inaccessible contact channel:** route to an owner-approved support process with an independently reviewed identity-verification standard. Support must not bypass verification merely because a requester knows an order number or other non-secret detail.
- **Support-assisted replacement:** permitted only for explicitly authorised roles, with step-up authentication, reason capture, audit event and notification policy approved by G1/G3. Operators may initiate a new issuance workflow but must never view, export or recover an existing raw credential.
- **Recovery failure:** respond generically. Do not confirm resource existence, customer identity, contact details, credential state or partial matches.

The product owner must decide whether support-assisted recovery exists at all. Until that decision is approved, the safe default is no manual override.

## 8. Audit and privacy requirements

A future implementation must record enough information to reconstruct lifecycle decisions without turning the audit trail into a credential store.

Permitted conceptual audit data includes an opaque lifecycle-record reference, event type, old/new state, event timestamp, actor category, approved policy revision, generic outcome and correlation identifier.

Never record raw credentials, verification codes, authorization headers, keyed verifier material, full request bodies, unnecessary phone/email values or customer contact content in application logs, analytics, support exports or CI artifacts. A separately protected verifier store must follow the P3I security review; audit logs are not a substitute for it.

Audit access, retention, deletion, alert routing and incident response ownership must be approved before live customer data is accepted.

## 9. P3J acceptance matrix

| ID | Scenario | Required result |
|---|---|---|
| P3J-01 | Attempt lookup while credential is PENDING_VERIFICATION | Denied; no status data |
| P3J-02 | Complete the approved verification flow | Credential becomes ACTIVE only after trusted backend verification |
| P3J-03 | Retry the same issuance operation | Idempotent outcome; no duplicate ACTIVE credential |
| P3J-04 | Issue a second credential for the same resource | Existing ACTIVE credential is preserved or the approved atomic replacement policy is followed; no accidental dual-active state |
| P3J-05 | Rotate an ACTIVE credential successfully | New credential activates and old credential becomes SUPERSEDED atomically |
| P3J-06 | Fail rotation before the state change commits | Existing credential remains unchanged; no partially active replacement |
| P3J-07 | Replay a SUPERSEDED, EXPIRED or REVOKED credential | Denied |
| P3J-08 | Request resend repeatedly | Bounded, throttled, generic responses; no raw credential retrieval |
| P3J-09 | Recover using only an order reference or public order detail | Denied without confirming resource existence |
| P3J-10 | Recover through the approved authenticated/guest proof path | New issuance follows the same identity checks as initial issuance |
| P3J-11 | Request support-assisted recovery without approved authority | Denied; no manual bypass |
| P3J-12 | Authorised support initiates replacement | Role, step-up, reason and audit requirements are enforced; operator cannot view raw proof |
| P3J-13 | Concurrent retry/rotation requests | At most one ACTIVE credential; state changes are concurrency-safe |
| P3J-14 | Inspect logs, analytics, exports and audit events | No raw credential, verification code, verifier key or unnecessary contact data |
| P3J-15 | Credential expires or is revoked while caches/replicas exist | No stale authorization after the authoritative transition |
| P3J-16 | Inspect customer-status response after successful authorization | Exactly the P3H-minimised response DTO; no lifecycle or secret metadata leaks |

A documentation checklist or parser unit test cannot prove these behaviours. The eventual implementation requires integration tests for authorization and lifecycle transitions, concurrency/idempotency tests, recovery negative tests, abuse tests, log-redaction checks and independent security review.

## 10. Decisions and approval gates

P3J does not resolve decisions owned by the business or security reviewers:

- **G1 — Business/legal:** account-vs-guest model; permitted verification channels; eligible business events; renewal/resend policy; validity duration; support recovery authority; customer notifications; privacy notice; retention/deletion; cancellation/closure behaviour.
- **G2 — Environment/operations:** approved isolated environment; named operator and incident owner; secret-management boundary; backup/restore; delivery-provider ownership; monitoring; recovery and rollback procedures.
- **G3 — Security:** lifecycle-state integrity; atomic rotation; idempotency/concurrency controls; support role and step-up model; verifier storage/key handling; rate limits; audit access/redaction; revocation propagation; threat review.
- P3I proof-of-entitlement controls remain mandatory.
- P3H remains the only allowed customer-status response shape.
- P3B backend authorization, data access and database controls remain blocked until G1–G3 are evidence-backed.

## 11. Explicit exclusions

This phase does not create or enable:

- Credential generation, delivery, renewal, rotation or revocation code.
- A customer account, guest verification, OTP, email/SMS/WhatsApp verification or support override flow.
- API routes, Edge Functions, middleware, database tables, migrations, RLS policies, grants or service secrets.
- A rate limiter, audit pipeline, monitoring integration or external provider configuration.
- Real customer/order data, production tracking, or a public claim that tracking/recovery is available.

## 12. Completion criteria for this design phase

P3J's design artifact is ready for review when its lifecycle states, transition rules, invariants, recovery boundaries, acceptance matrix and G1/G2/G3 dependencies are documented. It is not implementation-ready until the named owners resolve and approve the decisions above.

**Completion statement:** P3J defines the credential lifecycle and recovery contract only. It is not an operational customer credential or recovery feature. No live system has been changed.

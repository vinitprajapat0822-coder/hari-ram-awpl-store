# Phase 3K — Customer notification, consent and delivery contract

**Status:** Documentation-only design slice; business, privacy, platform-policy and security approvals are required before any outbound channel is enabled.  
**Parent:** Phase 3J tracking credential lifecycle and customer recovery contract (PR #55).  
**Scope:** Define eligibility, consent, event selection, message minimisation, delivery reliability, provider callbacks and customer opt-out for future order-status notifications.  
**Production effect:** None. No message is sent, no recipient list is created, no provider is connected, and no database, API, webhook, queue or credential is added.

## 1. Decision summary and stop-ship gate

P3K defines a safe contract for future customer communications. It does not assume that WhatsApp, SMS, email or any other channel is approved for this business, its products, its geography or its recipients.

**WhatsApp Business must remain disabled for automated messages until G1 records a written eligibility decision.** The current Meta WhatsApp Business Messaging Policy (last updated 23 September 2026) requires recipient opt-in and prompt respect for opt-out requests. It also:
- Prohibits using WhatsApp Business for multi-level marketing.
- Lists medical and healthcare products among restricted verticals, with limited platform-specific country exceptions and additional conditions.
- Prohibits messaging about any regulated vertical to people under 18.
- Prohibits messaging about regulated verticals through the WhatsApp Business App.
- Requires approved message templates to initiate Business Platform conversations outside the 24-hour customer-service window.

The repository's AWPL label alone does not establish the legal business model or the regulatory classification of each catalogue item. Do not infer eligibility from the brand name, a seller account, a product listing, an existing WhatsApp link or prior customer contact. G1 must classify the actual business model and each product category, market and recipient type. If the model falls within Meta's multi-level-marketing prohibition, the WhatsApp Business route is not eligible; do not attempt to work around that restriction. If a product is a regulated vertical, use is blocked unless the exact Business Platform use, country, product, licence and recipient eligibility meet current Meta requirements. No regulated-vertical message may be sent to an under-18 recipient.

This policy gate is separate from P3I/P3J authorization. Consent to receive a message does not grant access to an order record or tracking credential.

## 2. Verified upstream status model

P3H defines the customer-visible state history as a minimised response containing only `reference`, `status` and a bounded history of `status` plus `occurredAt`. Its seven lifecycle states are:
- `SUBMITTED`
- `RECEIVED`
- `UNDER_REVIEW`
- `ACCEPTED`
- `REJECTED`
- `DISPATCHED`
- `DELIVERED`

P3H records the normal transition sequence as system: `SUBMITTED → RECEIVED`; seller: `RECEIVED → UNDER_REVIEW → ACCEPTED/REJECTED → DISPATCHED → DELIVERED`. `REJECTED` and `DELIVERED` are terminal states.

A future notification may be considered only after an authoritative transition has committed and the transition is still current. A message is an informational side effect, not the source of truth. A provider receipt must never mutate an order's business status.

## 3. Channel eligibility decision

Before any send attempt, the trusted backend must evaluate all of the following:

1. The business model and the specific product/service category are eligible under the selected channel's current policies.
2. The recipient's country/region, age eligibility and any licence or regulatory restrictions have been checked where relevant.
3. The channel provider and sender identity have been approved by the named owner.
4. The recipient endpoint is associated with the correct customer through the owner-approved process; a value typed into a form is not proof of control.
5. The recipient has a current, recorded permission for this channel and message category where permission is required.
6. The recipient has not opted out, blocked the channel or been placed on a policy/security suppression list.
7. The proposed content, template and send timing are approved for that channel and the applicable provider conversation window.
8. P3I authorization and P3J credential-lifecycle controls remain intact; no message can grant tracking access.

**No automatic fallback:** failure or ineligibility on one channel must not trigger a send over another channel. Email, SMS, voice or another provider needs its own owner-approved policy, lawful basis/permission assessment, provider agreement and recipient preference. A WhatsApp opt-in is not an SMS/email opt-in.

The existing P0 user-initiated checkout handoff is outside this phase's implementation scope. P3K neither changes it nor treats it as consent for future automated messages.

## 4. Consent and preference contract

Consent/preferences must be captured independently for each channel and communication category. The proposed categories are:
- **Order-service updates:** a narrowly scoped status or fulfilment notification related to a request the recipient initiated.
- **Marketing/promotional messages:** offers, product recommendations, campaigns, cross-sell or broadcasts. This category must never be bundled with service updates.
- **Calls:** a separate permission decision where the channel/platform requires it.

The owner-approved consent record should conceptually preserve:
- A protected recipient/contact reference, not a publicly exposed phone number or email address.
- Channel and message category.
- Clear disclosure text/version and the named business identity presented to the recipient.
- Collection source/context, timestamp and applicable jurisdiction/policy revision.
- Permission state and, where applicable, expiry/reconfirmation state.
- Withdrawal timestamp/source and the resulting suppression state.
- Age/category eligibility decision where required by policy.

Do not use preselected controls, ambiguous blanket wording, a forced marketing opt-in, or order placement as automatic proof of consent to promotions. Do not infer permission for future messages from a customer merely sharing a phone number, opening a WhatsApp chat, visiting the website or placing an order. Record only the minimum evidence required by approved policy; do not copy entire conversations into the consent ledger.

An opt-out must suppress the relevant category/channel before the next send attempt. Opt-out must work through the approved routes, including requests received outside the channel where policy requires honoring them. A later opt-in must be a new, explicit event; it must not silently erase the prior withdrawal record.

The business/legal owner must decide which order-service events are necessary and what lawful basis/notice applies. This document does not declare a legal basis or substitute for local legal review.

## 5. Notification event contract

A future notification event should be derived from a committed, authoritative order-status transition and contain only the metadata needed to evaluate and dispatch it. Conceptual fields:
- Opaque event ID.
- Opaque order/request reference.
- Previous and new lifecycle status.
- Authoritative status version/sequence, if implemented by the backend.
- Event occurrence timestamp.
- Approved message-category identifier.
- Correlation/idempotency reference.

Do not copy the complete order, customer, seller, catalogue, delivery or payment record into a provider payload.

The product owner must approve an explicit status-to-message allowlist. A possible review matrix is:
- `SUBMITTED`: acknowledgement that the request was received for review.
- `RECEIVED`: send only if it communicates a distinct customer-relevant milestone; otherwise suppress as redundant.
- `UNDER_REVIEW`: optional milestone if the owner confirms it is useful.
- `ACCEPTED`: communicate the approved next step without implying payment or dispatch has occurred.
- `REJECTED`: communicate a neutral outcome and an approved support route; do not reveal internal seller notes.
- `DISPATCHED`: communicate dispatch only after an authoritative dispatch transition.
- `DELIVERED`: communicate delivery only after an authoritative delivery transition.

This is a proposed review matrix, not permission to send. G1 decides which events are necessary, which can be combined, and whether the customer has a non-message way to check status.

## 6. Message-content minimisation

Messages should be short, factual, expected and tied to the exact approved category. A future service update may contain the business identity, a generic status phrase and a non-secret reference only where the channel owner approves it.

Never include:
- A P3I tracking secret, credential, OTP, authorization header, verifier, reset/recovery token or private lookup URL.
- Full phone/email/address, payment identifiers, government IDs or unnecessary personal data.
- Product/health information, diagnoses, treatment claims, personal preferences or private customer-chat content.
- Item-level purchase details, seller-only notes, internal database IDs, internal workflow comments or support annotations.
- An unapproved carrier URL, live location, precise ETA or other information not in the approved customer-facing contract.
- Promotional copy inside an order-service notification unless a separate valid marketing permission and channel policy explicitly allow that category.

A notification is never an access credential. Clicking a notification must not bypass P3I's customer proof requirements or P3J's lifecycle rules. Do not place tracking credentials or order references in URL query strings, provider metadata, analytics or referrer-bearing redirect URLs.

## 7. Delivery architecture and state model

If an outbound provider is eventually approved, use a durable outbox-style boundary:
1. The authoritative status transition commits.
2. The same trusted transaction records a notification intent with a stable event ID and intended status version.
3. A separate dispatcher re-checks business/channel eligibility, current consent, opt-out/suppression, recipient eligibility and template approval immediately before sending.
4. The provider response is recorded as a delivery attempt, not as an order-state transition.
5. Authenticated delivery receipts update only the notification-delivery record.

Conceptual delivery states:
- `SUPPRESSED`: not sent because of policy, consent, age, geography, opt-out, duplicate, stale event or missing eligibility.
- `QUEUED`: durably accepted for asynchronous dispatch.
- `ACCEPTED_BY_PROVIDER`: provider accepted the request; this is not proof that the recipient received it.
- `DELIVERED`: a provider receipt explicitly confirms delivery under that provider's documented semantics.
- `FAILED`: delivery failed and no further automatic attempt is currently scheduled.
- `EXPIRED`: the message is no longer useful or a policy/window deadline elapsed.

Do not invent a `READ` state unless the approved provider exposes a documented receipt and the owner has approved collecting it. Do not tell customers a message was delivered when only provider acceptance is known.

Exactly-once network delivery must not be promised. Design for at-least-once attempts with idempotent side effects and duplicate suppression. Use a stable idempotency key for each order event, message category, recipient preference revision and approved template version. Persist processed provider event IDs for the provider's documented retry/replay window. Re-check the current order state before dispatch: a delayed earlier event must not send after a newer or terminal event makes it stale.

Retries must be bounded and back off according to provider documentation. Repeated permanent failures, invalid recipients, policy denials and opt-outs must not be retried as transient errors. Route unresolved delivery failures to an owner-approved review path; do not loop indefinitely or silently switch channels.

## 8. Provider callbacks and webhook trust

If a provider supplies delivery-status callbacks, the future receiver must:
- Use HTTPS and the provider's documented signature-verification mechanism against the original request bytes.
- Verify freshness/timestamps and event identifiers where the provider protocol supports them.
- Deduplicate authenticated provider events and make callback processing idempotent.
- Validate a strict bounded schema and payload size before any state update.
- Treat callbacks as untrusted until authentication and validation pass.
- Reject forged, stale, malformed or unsupported events without exposing internal details.
- Never allow a delivery receipt to modify the underlying order status.
- Never trust a provider callback's recipient or message text to overwrite consent or customer identity.

Do not invent a common signature format across providers. Use the selected provider's maintained verification library and exact documented protocol. Do not implement a webhook until G2 approves the endpoint and G3 signs off the threat model.

These controls follow OWASP's current Webhook Security guidance on authenticity, HTTPS, replay protection, idempotency, duplicate deliveries, event ordering, schema validation and secret redaction.

## 9. Logging, privacy and retention

Record only bounded operational metadata needed to establish what happened: opaque event ID, channel, category, template/version identifier, attempt number, generic provider outcome, event/processing timestamps and a correlation ID.

Do not log raw message bodies, full recipient endpoints, OTPs, P3I/P3J credentials, provider authorization/signature headers, raw provider callback payloads, full customer chats or sensitive query values. Use protected references or approved pseudonymous values where correlation is required.

Define access control, retention, deletion, audit access and incident response before live customer data is used. Ensure opt-out/suppression records remain effective for the required period without retaining more personal data than approved. Any analytics or session-replay tooling must exclude consent fields, message content and sensitive contact values.

## 10. Language, accessibility and support

- Ask the customer to choose a language preference where a channel supports it; do not infer language from name, location or product category.
- Keep service and marketing categories visibly distinct in consent language.
- Use plain, accessible language and identify the business accurately.
- Do not use fear, urgency, unsupported health claims, deceptive scarcity or claims that an order is paid/dispatched/delivered before the underlying state confirms it.
- Where automation is used, provide a clear, prompt human-support escalation path and record who owns it.
- A customer who cannot receive messages must still have an approved non-message way to obtain support or check the service outcome.

## 11. Failure and recovery matrix

| Failure | Safe behavior | Evidence required |
|---|---|---|
| Business/product category is not classified | Suppress WhatsApp and any unapproved channel | G1 written eligibility record |
| Channel is prohibited for the business model | Do not send or retry; do not route around the prohibition | Policy decision and disabled-channel evidence |
| Recipient is under age threshold for regulated content | Suppress; do not attempt another channel without separate approval | Age-eligibility decision |
| Consent missing, withdrawn or expired | Suppress before dispatch | Consent decision and suppression event |
| Recipient endpoint is unverified | Do not send | Verified-contact evidence |
| Duplicate status event | Deduplicate; no duplicate customer message | Stable event ID and processing record |
| Stale/out-of-order event | Re-check authoritative state; suppress stale message | Status version/current-state evidence |
| Provider timeout after possible acceptance | Query/reconcile using provider-supported idempotency; do not blindly resend | Attempt ID and reconciliation result |
| Invalid provider callback | Reject; do not change delivery/order/consent state | Signature/schema failure event |
| Provider says accepted but no delivery receipt | Keep ACCEPTED_BY_PROVIDER; do not claim delivered | Provider response/receipt distinction |
| Permanent provider failure | Stop automatic retry and route to approved support process | Failure classification |
| Opt-out races with queued send | Re-check preference immediately before send; suppress if withdrawn | Preference revision and dispatch decision |

## 12. P3K acceptance matrix

| ID | Scenario | Required result |
|---|---|---|
| P3K-01 | Channel eligibility has not been approved | No outbound message |
| P3K-02 | Business model is classified as prohibited for WhatsApp Business | WhatsApp send is blocked; no alternate route is used to evade the decision |
| P3K-03 | Product is a regulated vertical without confirmed country/platform eligibility | Suppressed |
| P3K-04 | Regulated-vertical message targets an under-18 recipient | Suppressed across WhatsApp Business Platform |
| P3K-05 | Recipient supplied contact detail but no required channel opt-in exists | Suppressed |
| P3K-06 | Order-service permission exists but marketing permission does not | Only approved service category may be considered; no promotion |
| P3K-07 | Recipient withdraws permission before dispatch | Queued message is suppressed |
| P3K-08 | Recipient opts out through an approved off-channel route | Suppression is applied before the next send |
| P3K-09 | Same status event is delivered twice | At most one customer-facing side effect |
| P3K-10 | Older event arrives after a newer status transition | Stale notification suppressed |
| P3K-11 | Provider request times out after possible acceptance | No blind duplicate send; reconcile using documented provider capability |
| P3K-12 | Provider callback has missing/invalid signature | Reject; no delivery/order/consent change |
| P3K-13 | Authenticated provider callback is replayed | Deduplicated; no duplicate side effect |
| P3K-14 | Callback body is malformed or oversized | Safely rejected with bounded processing |
| P3K-15 | Provider accepts request but no delivery receipt arrives | State remains ACCEPTED_BY_PROVIDER |
| P3K-16 | Message body or logs are inspected | No tracking secret, OTP, raw auth value or unnecessary PII |
| P3K-17 | Template is unapproved or outside the allowed conversation window | Do not send |
| P3K-18 | P3I/P3J credential is revoked or rotated | Existing notification content cannot preserve or expose old credential |
| P3K-19 | Customer has no messaging permission | Non-message support/status path remains available |
| P3K-20 | Automation cannot resolve a customer issue | Clear human-support escalation is available |

These are design acceptance cases. Unit or synthetic tests cannot prove provider policy eligibility, legal consent, age verification, callback authenticity or actual delivery; those require integration evidence and named human approvals.

## 13. Decisions and approval gates

- **G1 — Business/legal/compliance:** classify the business model; classify each product and market; decide if WhatsApp Business is eligible at all; choose allowed service-message categories; approve consent wording, lawful basis/notices, age/geography restrictions, retention/deletion, support channel and customer language policy. Provide current written Meta-policy eligibility evidence where applicable.
- **G2 — Environment/operations:** name the provider and environment owner; approve sender identity, region, billing/quota, secrets manager, webhook endpoint, delivery monitoring, incident owner, backup and recovery process.
- **G3 — Security/privacy:** approve recipient binding, consent evidence, dispatch-time revalidation, suppression race handling, provider signature verification, replay/idempotency, outbox retention, log redaction and access controls.
- P3H remains the only permitted customer status DTO.
- P3I proof-of-entitlement and P3J credential-lifecycle controls remain mandatory.
- P2B/P3B gates remain open and block backend/provider implementation until evidence-backed approvals exist.

## 14. Explicit exclusions

This phase does not create or enable:
- WhatsApp Business App/Platform, SMS, email, voice or any third-party provider integration.
- Automated messages, broadcast lists, marketing campaigns, recipient imports or outbound contact.
- Consent UI, preference database, suppression list, outbox, queue, webhook, callback secret or message templates.
- Customer age collection, contact verification, OTP or identity checks.
- Database tables, migrations, RLS, grants, Edge Functions, service keys or production secrets.
- Any message about regulated products to an under-18 recipient.
- Live customer data, sales/health claims, or a claim that order notifications are active.

## 15. Research references

Reviewed 20 December 2026. Policies can change; re-check the live official policy immediately before any provider onboarding or implementation.

1. Meta, **WhatsApp Business Messaging Policy**, last updated 23 September 2026. Relevant sections: contact permission and opt-out; Business Platform template and 24-hour customer-service-window rules; data protection; prohibited multi-level marketing; regulated verticals, age/country limits; opt-in category best practices.  
   https://whatsappbusiness.com/policy/
2. OWASP, **Webhook Security Cheat Sheet**. Relevant controls: HTTPS, provider-specific signature verification, replay protection, idempotency, duplicate-event handling, out-of-order delivery, schema validation and safe logging.  
   https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html
3. OWASP, **Logging Cheat Sheet**. Relevant controls: minimise recorded data, redact access tokens/secrets and sensitive personal data, and verify logging behavior.  
   https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html

**Completion statement:** P3K is a customer-notification and delivery design contract only. WhatsApp eligibility remains unresolved and blocked pending G1 classification; no provider, messages, customer data or production systems have been connected or changed.

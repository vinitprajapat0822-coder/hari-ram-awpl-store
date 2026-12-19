# Phase 3I — Customer status lookup security contract

**Status:** Documentation/design slice complete; security and business approval required before implementation.  
**Parent:** Phase 3H customer status response contract (PR #51).  
**Production effect:** None. No API, endpoint, database, Auth, RLS, customer data, tracking secret or live lookup is created.

## 1. Goal

P3H validates and minimises the response returned by a future customer-status lookup. P3I defines how a future lookup must prove that the requester is entitled to see that response, while resisting reference guessing, token disclosure, replay and abusive request volume.

A customer reference is an identifier, not an access credential. Possession of a reference alone must never reveal a request or its status.

## 2. Approved design boundary

Two possible access models are defined for review. The final business process must select and approve one; this document does not select it on the owner's behalf.

1. **Authenticated customer ownership (preferred where customer accounts are approved):** authenticate the customer on every request, derive the subject from a server-verified session/token, and check ownership against the request record. Do not trust a client-supplied customer ID or account metadata.
2. **Guest proof of possession (only if the business/legal/security owners approve guest tracking):** require both the opaque reference and a separate, independently generated tracking secret. Issue the secret only after the approved customer-contact verification step. The reference and secret must be unrelated values; neither may be derived from an internal database ID, phone number, timestamp or predictable sequence.

Never treat a hidden UI control, localStorage value, order number, WhatsApp message text or unverified contact detail as proof of ownership.

## 3. Guest proof-of-possession requirements

If guest tracking is approved, the eventual trusted backend must implement all of the following:

- Generate a cryptographically random secret with at least 256 bits of entropy using a server-side cryptographically secure random-number generator.
- Keep the opaque reference and tracking secret separate. The reference identifies the request; only the separate secret proves possession.
- Store only a keyed verifier/digest of the secret (for example, HMAC-SHA-256 using a backend-held key). Never store the raw secret in application tables, source code, frontend bundles, analytics, logs or CI artifacts.
- Deliver the secret only through a customer-contact channel that has been verified under the owner-approved process. Do not infer that a phone number or WhatsApp account is controlled by the requester merely because it was typed into a form.
- Accept the proof only over TLS in a request body or protected authorization header. Never put the secret or reference in a URL path, query string, browser history, referrer, analytics event or third-party redirect.
- Verify the secret on the server using a timing-safe comparison. Enforce expiry, revocation and rotation. The concrete lifetime and retention period require business, privacy and security approval; do not invent a fixed duration.
- Use generic failure responses that do not reveal whether a reference exists, whether a secret was nearly correct, or whether the target belongs to another customer.
- Return only the P3H-minimised status DTO after successful authorization. Never return customer name, phone, address, item lines, seller details, internal IDs, carrier URL, precise location or private notes.

## 4. Abuse resistance and operational controls

A future endpoint must not be enabled until the controls below are implemented and tested:

- Apply layered rate limits by network source, reference verifier and global service budget. IP-only throttling is insufficient; thresholds must be configured against expected traffic and reviewed for shared networks.
- Add automated-abuse detection, anomaly alerts and an operator-owned response procedure. Monitoring must not retain raw tracking secrets or unnecessary customer data.
- Use bounded request sizes, strict input parsing and short request timeouts. Do not permit arbitrary reference searches or bulk status enumeration.
- Return a uniform non-revealing not-found/unauthorised response for invalid references, missing proof, wrong proof, expired proof and revoked proof. Apply a separate generic rate-limit response when throttled; do not disclose record existence.
- Avoid account-wide lockouts that let an attacker deny service to a customer. Repeated failures should trigger proportionate throttling and monitoring.
- Set responses to private/no-store; prevent intermediary caching. Apply an appropriate no-referrer policy and redact authorization headers and request bodies in application, proxy and provider logs.
- Provide a documented secret revocation/rotation path for suspected exposure, customer support requests and request closure.
- Restrict operator access to lookup logs and security events. Define retention and deletion before live customer data is accepted.

## 5. P3I acceptance matrix

| ID | Test | Required result |
|---|---|---|
| P3I-01 | Submit only an opaque reference | Denied; no status data returned |
| P3I-02 | Submit reference with missing, malformed or wrong proof | Generic denial; no record-existence signal |
| P3I-03 | Use valid proof for a different request/reference | Denied |
| P3I-04 | Use expired or revoked proof | Denied; revocation is effective immediately under the approved policy |
| P3I-05 | Replay a valid proof after its approved expiry/revocation | Denied |
| P3I-06 | Attempt sequential, guessed or bulk references | No enumeration; throttling and monitoring activate |
| P3I-07 | Send malformed/oversized request bodies | Safely rejected with bounded resource use |
| P3I-08 | Inspect URLs, browser history, referrers, analytics, CDN cache and logs | No raw proof, unnecessary PII or response caching |
| P3I-09 | Trigger layered rate limits from shared and distinct networks | Service remains available; no customer-wide lockout |
| P3I-10 | Inspect authorised response | Exactly the P3H-minimised DTO; no extra fields |
| P3I-11 | Rotate/revoke a compromised tracking secret | Previous proof becomes unusable; event is auditable without logging the secret |
| P3I-12 | Inspect CI artifacts, source maps and client bundle | No token, HMAC key, service-role secret or test customer data |

A parser test or synthetic UI test does not prove endpoint authorization. The eventual implementation requires integration tests, negative authorization tests, abuse tests and an independent security review.

## 6. Dependencies and approval gates

P3I is a design contract only until all of the following are recorded:

- **G1 — Business/legal:** approved seller and customer operating model, customer-contact verification route, guest-vs-authenticated tracking decision, privacy notice, retention/deletion policy and support process.
- **G2 — Environment/operations:** named project owner, explicitly approved isolated test environment, region/billing/quota, secret-management boundary, backup/restore and incident owner.
- **G3 — Security:** named reviewer approves proof model, verifier storage/key management, rate-limit strategy, generic-error behaviour, logging/redaction, expiry/revocation and abuse monitoring.
- P3H response contract remains the only permitted response shape.
- P3B backend authorization and database security work must be approved before a live lookup can be implemented.

## 7. Explicit exclusions

- No API route, public tracking endpoint or customer lookup.
- No tracking secret generation, storage, delivery, OTP or contact verification.
- No Supabase migration, table, RLS policy, grant, Edge Function, Auth user or secret.
- No rate limiter, monitoring integration or production key.
- No live customer/order/carrier data and no customer-facing claim that tracking is active.

**Completion decision:** the P3I security contract and acceptance matrix are documented. P3I is not an operational tracking feature and must not be described as live or production-ready. Implementation remains blocked by G1–G3 and the P3B backend approval boundary.

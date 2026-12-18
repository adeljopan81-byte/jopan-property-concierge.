# JOPAN Property Concierge — Security Assessment Report

**Assessment date:** 2026-12-18  
**Target:** https://jopan-property-concierge.vercel.app/  
**Repository:** adeljopan81-byte/jopan-property-concierge.  
**Production deployment inspected:** dpl_DUqhQVPWqbQ8pyUyjBZ3hK9pvc3z  
**Assessment type:** Defensive configuration and source-code review, database permission review, and review of existing automated regression evidence.

## Executive result

**STATUS: NOT PASSED — NO PENETRATION-TEST PASS CERTIFICATE ISSUED**

A high-severity weakness was identified in the public lead-submission path. The Supabase Edge Function `submit-property-lead` is deployed with `verify_jwt=false`, accepts a publicly available publishable key as its request gate, and then uses a server-side privileged key to write to `public.property_leads`. The function's rate limit is held in an in-memory Map and is not a distributed abuse control. This creates an unauthenticated path for forged lead submissions and database spam.

The publishable key is not itself a secret; the problem is that it is the only application-level gate protecting a privileged write operation.

## Scope and evidence

- Reviewed `api/agent.js`, `agent.js`, `app.js`, `index.html`, `training/property-conversations.json`, `tests/security-regression.test.js`, and `.github/workflows/security-tests.yml`.
- Confirmed the production Vercel deployment reports READY and is linked to commit `6d5c2a193bd5c9d3a726e4c46048ecde2637a213`.
- Confirmed the Supabase project reports ACTIVE_HEALTHY.
- Confirmed `public.property_leads` has RLS enabled and no table policies. The table grants shown by the database metadata query were limited to `postgres` and `service_role`.
- Inspected the deployed Edge Function configuration and source. It reports `verify_jwt=false`, wildcard CORS, a publishable-key equality check, an in-memory per-instance rate limiter, and privileged server-side database writes.
- Reviewed the existing Node regression suite and its successful GitHub Actions run evidence (72 tests were previously reported passing). These tests cover application-level guards; they do not constitute a live penetration test of the deployed AI model or the Supabase write path.

## Findings

### JPC-SEC-01 — Public unauthenticated privileged lead-write endpoint
**Severity: HIGH**  
**Status: OPEN**

The Edge Function is configured with `verify_jwt=false`. It checks a publishable key that is intentionally public and available in the repository/client code. After that check, it uses a server-side secret/service-role credential to upsert into `property_leads`.

Because RLS is bypassed by the privileged server-side client, the table's lack of public RLS policies does not protect this function's write path. A caller who can obtain the public key and construct the required request can attempt forged submissions.

**Impact:** forged customer leads, spam, operational disruption, and pollution of the lead database. This review did not establish unauthorized reading or exfiltration of existing leads.

**Required remediation:** authenticate the server-to-server request with a dedicated high-entropy secret stored only in Vercel Production and Supabase Function secrets; reject requests without a valid secret; remove wildcard CORS unless cross-origin browser use is explicitly required; add durable/distributed abuse controls and strict request validation. Never put the shared secret in browser code or the public repository.

### JPC-SEC-02 — Non-distributed rate limiting
**Severity: MEDIUM**  
**Status: OPEN**

Both the Vercel API and Supabase Edge Function use in-memory Maps for rate limiting. State is local to a running instance and may be reset or split across multiple instances.

**Impact:** the limits are best-effort throttles, not reliable protection against distributed abuse.

**Required remediation:** enforce rate limits at a durable edge/WAF layer or another shared store with atomic counters, and monitor abuse patterns.

### JPC-SEC-03 — Live end-to-end security verification incomplete
**Severity: MEDIUM (verification gap)**  
**Status: OPEN**

The existing automated suite tests local handler behavior and security helpers. This assessment did not execute a live POST against the production AI endpoint or the Supabase write function, did not invoke the AI model, and did not create test rows in the production database. No destructive tests were performed.

**Impact:** the deployed model behavior, actual function authorization boundary, and real database write behavior remain unverified end-to-end.

**Required remediation:** after JPC-SEC-01 is fixed, perform controlled non-destructive live negative tests and an isolated test-submission verification, then inspect logs and confirm cleanup.

## Positive controls observed

- API rejects non-POST requests, mismatched Origin hosts, oversized bodies, honeypot submissions, invalid message shapes, and forged non-user conversation roles.
- Customer messages are capped and contact-like data is redacted before model submission.
- Saving is gated by a narrow explicit-consent phrase and extracted fields are checked against customer message text.
- The public leads table has RLS enabled and no anon/authenticated table policies were found in the inspected metadata.
- Existing automated regression tests and GitHub Actions workflow provide repeatable baseline coverage.
- Production deployment and Supabase project were healthy at assessment time.

## Limitations

This is a source/configuration assessment, not an accredited third-party penetration test. No broad port scan, authenticated owner-dashboard test, external dependency/SBOM audit, destructive fuzzing, live AI prompt-injection campaign, or live database-write test was performed. Runtime logs were not available for a longer lookback under the current Vercel Hobby retention window.

## Certification decision

**NO PASS CERTIFICATE.** The project must not be represented as having passed a comprehensive penetration test. Re-test is required after the high-severity public write-path issue and the rate-limiting weakness are remediated.


## Remediation update — 2026-12-18

### Change applied
- Supabase Edge Function `submit-property-lead` was redeployed as version 2 with `verify_jwt=true`.
- The function now fails closed and returns HTTP 503 for lead submissions until a private server-to-server credential is provisioned. It performs no database write.
- CORS is restricted to the production JOPAN origin; non-matching browser origins are rejected.
- No database records were modified or deleted.

### Verification
- Supabase reports the function as ACTIVE, version 2, with JWT verification enabled.
- Vercel production deployment for commit `5e0863ec31c210833eb3441e776047a058e156c2` reached READY.
- Lead submission is intentionally unavailable during this remediation stage. The browser-to-Vercel-to-Supabase save flow has not been re-enabled or verified end-to-end.

### Updated disposition
The previously identified unauthenticated privileged-write path is mitigated by fail-closed behavior and JWT enforcement. The lead-write feature is unavailable until a private server-to-server authentication mechanism is configured and tested. Distributed rate limiting, full live AI/API/DB testing, dependency review, and independent third-party penetration testing remain outstanding.

**Overall result: NOT CERTIFIED / NO PASS CERTIFICATE.** This is a remediation update to an internal assessment, not an accredited penetration-test certificate.


### Final verification pass — 2026-12-18
- Supabase Edge Function status: ACTIVE, version 2, `verify_jwt=true`.
- Confirmed deployed function source is fail-closed: it does not call Supabase database APIs and returns HTTP 503 for authenticated POST requests until private server-to-server credentials are provisioned.
- Supabase security advisor reports one informational item: `public.property_leads` has RLS enabled and no policies. This is consistent with the current closed-write posture; no public table policy was added.
- Latest Vercel Production deployment for commit `478b162e0e93a1d0a7a165bff3de322af0be01ed` reached `READY` and owns the production alias.
- Vercel environment metadata shows only the existing production AI Gateway secret; no lead-submission shared secret is configured. Secret values were not decrypted or exposed.
- A live unauthenticated HTTP request could not be completed from the execution environment because outbound DNS resolution was unavailable. Therefore, the JWT rejection behavior is configuration/source-verified, not runtime HTTP-verified.

### Remaining blockers
1. Configure a private server-to-server credential in both Vercel and Supabase using a supported secure secret-management path. The connected Supabase tools do not expose Edge Function secret management, so this was not bypassed or simulated.
2. Re-enable lead writes only after that credential is provisioned and verified.
3. Run non-destructive live negative/positive tests, dependency and static analysis, rate-limit verification, and live model prompt-injection tests.
4. Obtain an independent qualified penetration test before claiming third-party certification.

**Current status remains: NOT CERTIFIED / NO PASS CERTIFICATE.** The public privileged-write path is disabled; lead submission is intentionally unavailable.

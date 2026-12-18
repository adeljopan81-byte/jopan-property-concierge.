# JOPAN Property Concierge — Security Assessment & Remediation Report

**Assessment date:** 2026-12-18  
**Target:** https://jopan-property-concierge.vercel.app/  
**Repository:** adeljopan81-byte/jopan-property-concierge.  
**Assessment type:** Defensive source/configuration review, current Supabase security-advisor review, GitHub Actions regression evidence review, and production deployment verification.

## Executive decision

**STATUS: NOT CERTIFIED — NO COMPREHENSIVE PENETRATION-TEST PASS CERTIFICATE ISSUED.**

The previously identified public privileged lead-write path remains disabled fail-closed. The Supabase Edge Function is ACTIVE with JWT verification enabled, and its deployed implementation performs no database writes, returning HTTP 503 for POST requests. This prevents the feature from accepting a lead until a private server-to-server authentication mechanism is safely configured.

This is a mitigation by disabling the affected capability, not a completed secure re-enablement of lead submission and not proof of a comprehensive penetration test.

## Confirmed remediation

### JPC-SEC-01 — Public unauthenticated privileged lead-write path
**Original severity:** HIGH  
**Current status:** MITIGATED BY DISABLING LEAD WRITES; secure re-enablement remains blocked.

- Supabase Edge Function `submit-property-lead` is ACTIVE at version 2 with `verify_jwt=true` (rechecked 2026-12-18).
- The deployed function source is fail-closed: it does not instantiate a privileged database client or write to `public.property_leads`; POST requests receive HTTP 503.
- The function's CORS response is restricted to `https://jopan-property-concierge.vercel.app`; other browser origins are rejected.
- The Vercel API still contains the legacy call that submits a public publishable key and does not yet send a private server-to-server credential. Consequently, lead saving is expected to fail closed rather than work.
- No database rows were modified or deleted during this assessment.

**Required before re-enabling:** provision a private server-to-server credential using supported secure secret-management controls on both platforms, update the Vercel API and Supabase Function, then perform controlled positive and negative tests. Do not place a secret in browser code or the public repository.

### JPC-SEC-02 — Non-distributed rate limiting
**Severity:** MEDIUM  
**Status:** OPEN.

The Vercel API uses an in-memory per-instance Map. This is best-effort throttling and is not a reliable distributed abuse control. A durable edge/WAF control or shared atomic counter is still required. No paid feature should be enabled without explicit cost approval.

### JPC-SEC-03 — Live end-to-end verification gap
**Severity:** MEDIUM (verification gap)  
**Status:** OPEN.

The live AI-to-Vercel-to-Supabase lead-save flow has not been verified. The AI model was not invoked as part of this assessment. No production test lead was created. The execution environment previously could not complete an outbound HTTP request because DNS resolution was unavailable. JWT enforcement and fail-closed behavior were verified from the deployed function configuration and source, not from a successful live HTTP penetration test.

## Automated regression verification

- GitHub Actions workflow: `Security regression tests`.
- Latest run verified for commit `717a5606346b2f03e4a4a69f4b39dd8d215ccb59`: run **#7**, ID `50364631604`, completed / success.
- Job `security-regression`: completed / success; checkout, Node.js setup, and `node --test tests/security-regression.test.js` all completed successfully.
- Existing suite exercises consent parsing, untrusted conversation roles, field grounding, request size/message limits, origin checks, honeypot handling, rate-limit behavior, and safe behavior when the model key is absent.
- Automated regression tests are not a substitute for live penetration testing.

## Supabase and Vercel verification

- Supabase Edge Function `submit-property-lead`: ACTIVE, version 2, `verify_jwt=true` (rechecked 2026-12-18).
- Supabase Security Advisor (rechecked 2026-12-18): one INFO-level finding, `rls_enabled_no_policy`, for `public.property_leads`. RLS is enabled and no policies exist. No public table-write policy was added; this is consistent with the current closed-write posture. This informational notice is not evidence of a public write vulnerability.
- Vercel production deployment for commit `717a5606346b2f03e4a4a69f4b39dd8d215ccb59`: **READY**, production target, aliases assigned, no alias error.
- Vercel commit status check: `Vercel` reported success. GitHub Actions run #7 independently reported success.
- Vercel environment metadata previously showed no dedicated lead-submission shared secret. Secret values were not decrypted or exposed.
- No paid services, subscriptions, or new infrastructure were provisioned.

## Remaining scope before any comprehensive claim

1. Securely provision and verify server-to-server authentication, then safely restore lead submission.
2. Add distributed rate limiting and abuse monitoring.
3. Perform non-destructive live negative and positive API authorization tests.
4. Perform isolated end-to-end lead submission tests with explicit consent and verify database behavior.
5. Run dependency/SBOM and static security analysis.
6. Conduct a controlled prompt-injection campaign against the deployed model without exposing customer data.
7. Test any owner/admin functionality if introduced.
8. Obtain an independent qualified penetration test for any third-party or accredited certification claim.

## Limitations

This report documents a defensive source/configuration review, current platform configuration/advisor checks, automated regression evidence, and production deployment verification. It is not an accredited third-party penetration test. No broad external scan, destructive fuzzing, live AI prompt-injection campaign, live database write/read test, or independent assessor engagement was performed.

## Certification decision

**NO PASS CERTIFICATE. NOT CERTIFIED.**

The original unauthenticated privileged-write exposure is mitigated by disabling the write capability. The lead-saving feature is currently unavailable. Medium-severity rate-limit and live-verification gaps remain open. Do not advertise this project as having passed a comprehensive penetration test.

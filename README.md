# JOPAN Property Concierge

A bilingual (Arabic RTL / English LTR), mobile-first real estate concierge demonstration inspired by the publicly visible Harbor Real Estate brand identity.

**Independent demo by JOPAN — not affiliated with or endorsed by Harbor Real Estate.**

## What is included

- Premium Harbor-inspired visual direction: red HRE-style mark, black/white corporate palette, editorial typography and Dubai imagery.
- Responsive landing page and property discovery sample.
- Guided bilingual concierge conversation: one question at a time.
- Secure enquiry submission to a private Supabase table through a server-side Edge Function.
- Public visitors can submit briefs but cannot read or list customer records. A protected owner dashboard still requires an authenticated owner account.
- Only a Supabase publishable key is present in the public client; secret credentials remain in Supabase-managed server environment variables.
- No external AI provider, CRM, WhatsApp, email or Harbor integration.
- No build step or paid dependency. Plain HTML, CSS and JavaScript.

## Run locally

Open `index.html` in a browser, or publish the repository with GitHub Pages.

## Publish with GitHub Pages (from a phone)

1. Open this repository on GitHub.
2. Open **Settings**.
3. Select **Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select branch **main** and folder **/(root)**, then press **Save**.
6. Wait for GitHub Pages to publish, then open the URL shown in the Pages section.

## Demo data and privacy

Submitted briefs are stored in the private `public.property_leads` table through the `submit-property-lead` Edge Function. Row Level Security is enabled and direct `anon` / `authenticated` table privileges are revoked. The function validates required fields and uses basic best-effort rate limiting. No owner-facing read access is enabled yet; the dashboard must be protected with Supabase Auth and owner authorization before it can display stored customer records. Do not use real customer information until the owner access flow and privacy requirements are completed.

## Property information

The three property cards are public-website samples and are not a live inventory feed. Prices, availability, specifications and handover dates may change. Confirm all details with a licensed real estate professional before relying on them.

## Production requirements

Before any real deployment for a brokerage, obtain written authorization and approved brand assets, implement authenticated owner access and server-side rate limiting suitable for production, publish a privacy notice, and verify all property data. The current demo is not an official Harbor integration and is not a fully deployed AI agent. Do not place secrets or API keys in client-side files or this public repository.

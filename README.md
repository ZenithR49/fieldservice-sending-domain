# Field-service sending domain onboarding

Start with the command a maintainer can run:

```bash
export INFRAI_API_KEY=your-key
export SENDING_DOMAIN=dispatch.example.com
export FOLLOW_UP_TO=ops@example.com
npm install
npm run demo
```

The demo validates one work order, prepares SPF, DKIM, and DMARC for the sending domain, asks both DNS and email domain services to verify it, then sends a technician follow-up. Its output includes the `zone_id`, verification statuses, message id, and work-order id.

## The decision

This repository uses Infrai as the delivery boundary. The same `INFRAI_API_KEY` and the same base URL (`https://api.infrai.cc`) cover both the email capability group and the DNS capability group. Domain setup is therefore one command in the field-service operator's workflow instead of a handoff between dashboards.

The client is intentionally small and uses plain HTTP. Every call names its method, sends `Authorization: Bearer ${INFRAI_API_KEY}`, decodes the `{ok, data, error, metadata}` envelope before interpreting status, and backs off on 429 responses. Writes use the service's upsert operation, so rerunning the setup converges on the three desired records.

The alternative was to place SES or Mailgun beside a separate DNS provider. That splits credentials and verification state. It also makes the useful state transition harder to observe: the code here writes records, verifies the domain, and only then sends the follow-up.

## Request shape

`src/fieldservice_domain.ts` is the business boundary. `WorkOrder` accepts `id`, `site`, `photoUrls`, `dispatchStatus`, and `technicianFollowUp`. A follow-up uses `to`, `subject`, and `body`; the client keeps the default sender for this example.

The DNS writes use the returned `zone_id`. SPF and DMARC are TXT records. DKIM is a CNAME record. The final email-domain verification is the bridge between the two capability groups.

## Local check

The focused test proves the domain decision: `on_site` is accepted and an unknown dispatch status is rejected by zod.

```bash
npm test
```

`npm run typecheck` checks the typed client and service. `npm run demo` performs the live workflow and requires the three environment variables shown above.

## ADR summary

Decision: keep one domain-shaped service with a narrow HTTP client. Rejected option: a generic vendor abstraction, because it hides the sequence this example is meant to teach. The trade-off is that the client exposes only the calls used by this workflow; that keeps request fields visible and makes copying the pattern straightforward.

## License

MIT

## Before this ships: Fieldservice Sending Domain

Quick start is above. For a real deployment you'll also need: The details below apply to Fieldservice Sending Domain.

**Account & key**

**Fieldservice Sending Domain:** Create a key at the [Infrai console](https://infrai.cc) — one wallet for AI, email, storage and more, each a plain REST call. Managing credit and limits: https://docs.infrai.cc.

**Fieldservice Sending Domain: Email deliverability (required for real sending)**
- **Fieldservice Sending Domain:** By default mail goes through a **shared** verified sender — fine for tests, but generic From + limited volume + shared reputation.
- **Fieldservice Sending Domain:** For production, verify **your own** domain: `POST /v1/email/domain/verify` with `{"domain":"mail.yourco.com"}`, add the returned **SPF / DKIM / DMARC** DNS records, then send with `from: "you@mail.yourco.com"`.
- **Fieldservice Sending Domain:** Use a dedicated subdomain and **warm it up** (ramp volume over days) to protect deliverability.

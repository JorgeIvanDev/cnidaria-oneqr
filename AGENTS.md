# Working on Cnidaria One-QR

A tiny, non-custodial "one QR for many chains" donation page. In the constitution's terms, it's a place where **value settles separately** from the action itself.

## Order of authority

1. **[`docs/CNIDARIA-CONSTITUTION.md`](docs/CNIDARIA-CONSTITUTION.md)**: the founder's vision. It overrides this file, generic best practice and any automation prompt.
2. This file.
3. The main project's `AGENTS.md` in `JorgeIvanDev/-sky-rsvp`, for shared rules and current product state.

**Session protocol:** the canonical project documents live in `JorgeIvanDev/-sky-rsvp/docs/`:
`FOUNDER_VISION.md`, `PROJECT_HISTORY.md`, `KNOWN_REGRESSIONS.md`, `VERIFIED_FEATURES.md`, `ROADMAP.md` and `RELEASE_GATES.md`.
Consult them at the start of every session and update them with anything learned here. Never sacrifice previously verified functionality to introduce new functionality.

The founder owns creative direction (names, artwork, tone, which experiences exist). Engineering owns reliability, security, privacy, testing and implementation. If a change needs a product decision, propose it; do not ship it. When uncertain, preserve the original experience and simplify the implementation.

## What the constitution means here

- **Stay non-custodial.** Never hold funds, request private keys or seed phrases, or add server-side signing.
- **No surveillance.** No analytics, fingerprinting or tracking scripts without founder approval. Don't log donor addresses, IPs or wallet activity beyond what is needed to serve the page.
- **Keep it simple and playful.** Use CNIDARIA's visual identity. Do not drift into a generic cryptocurrency interface or a SaaS dashboard.
- **Don't let economics overwhelm the experience.** This page supports the game and the human network; it is never a prerequisite for playing.
- **Addresses are trust-critical.** Changes to `src/lib/db.ts`, `src/lib/uri.ts` or `src/lib/chains.ts` need careful review, because a wrong address or URI sends real value to the wrong place.

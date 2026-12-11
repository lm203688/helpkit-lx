# HelpKit — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **HelpKit**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | HelpKit — Local FAQ & knowledge base |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($24 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/helpkit-lx/ |
| Web manifest URL | https://lm203688.github.io/helpkit-lx/manifest.webmanifest |
| Package name | com.lxstudio.helpkit |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/helpkit-lx/ |

## Short description (26 chars, limit 100)

> Local FAQ & knowledge base

## Long description

Build a customer FAQ and knowledge base locally. Manage entries, search, and draft answers with your own Gemini key. CSV/JSON export, stats. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- Manual entries (up to 50/month) + AI drafting (up to 20/month)
- up to 20 AI generations per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits ($24 once).

**FAQ**

- **Where is my data stored?** On your device in IndexedDB. Nothing is uploaded.
- **Does it use AI?** Yes — AI drafting with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **Is there a free version?** Yes — manual entries (up to 50/month) and AI drafting (up to 20/month) are free. Pro removes the limits.
- **What does Pro cost?** $24 one-time, no subscription.

## Keywords (8)

faq, knowledge base, help center, customer support, local, offline, privacy, ai faq

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | FAQ / knowledge entry CRUD: question, answer, category, tags |
| `screenshots/02-shot2.png` | Instant search across questions, answers, and categories |
| `screenshots/03-shot3.png` | AI drafting with your own Gemini key — review before saving |
| `screenshots/04-shot4.png` | CSV / JSON export in clean columns (paste into any help center) |
| `screenshots/05-shot5.png` | IndexedDB local storage — zero upload |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/helpkit-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/helpkit-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/helpkit-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.

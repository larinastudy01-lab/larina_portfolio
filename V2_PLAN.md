# Larina Portfolio V2 implementation plan

Audit date: 2026-12-18 (Asia/Taipei). Baseline: `62592aa`.
Working branch: `feature/larina-portfolio-v2`.

## Verified baseline

- Flask / Jinja, JSON public records, Markdown notes, vanilla browser JavaScript.
- GitHub Actions exports `_site/` with the `/larina_portfolio` base path.
- 14 public projects, 7 research areas, 1 publication record, 6 journey entries,
  3 public Garden notes. Preserve all of these, including legacy URLs.
- Existing bilingual dictionary, server-rendered Traditional Chinese, persisted
  language/theme preferences, public search, Lab, CV print views and lightboxes.
- 30 existing pages and 5 public-content tests passed before changes.
- Existing contact page is a preview; there is no connected database or mail sender.
- Existing illustration, portrait, conference images, screenshots and PDF remain
  source assets. No new academic claims or invented photographs are needed.

## Phases and validation

0. Record source inventory with SHA-256 hashes, route results and external-link
   checks. Keep the baseline commit as the rollback point.
1. Apply pearl / rose / ice-blue / champagne design tokens; rebuild Home with
   existing evidence and artwork, retaining Research, Lab, Garden and case studies.
2. Add versioned Supabase SQL, administrator roles, RLS, private Storage, explicit
   server authentication and public-only content adapters.
3. Add Journal listing/reader and Studio article editor, revisions and independent
   publication / visibility controls. Protected bodies stay on the server.
4. Add Ideas and management for projects, research, publications and milestones;
   migrate existing source records idempotently and preserve original URLs.
5. Add validated Contact, private inbox, provider-backed notifications/replies,
   rate limits and honest delivery states.
6. Add persistent Home layout, profile/settings/media/CV management, safe export,
   public-only search and aggregate analytics.
7. Run route, content, static-export, browser, RWD, accessibility and security
   checks; document setup, deployment, rollback and external-service limitations.

## External setup boundary

Use only a dedicated Portfolio Supabase project. No existing external database
will be modified without verified project identity. URL and publishable key may
be public; service and email keys belong only in Edge Function secrets. No fake
administrator sessions, successful mail delivery, database saves or analytics.
Cloud integration checks require a configured staging project; report them as
pending when unavailable. Automated notification mail uses the user's sole
recipient preference, configured on the server, with CC and BCC empty.

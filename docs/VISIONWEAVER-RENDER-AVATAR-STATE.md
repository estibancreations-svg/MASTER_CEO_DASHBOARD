# Avatar State on Render

Open the CEO Dashboard's [Avatar Engineering route](https://master-ceo-dashboard-staging.onrender.com/systems/visionweaver/avatar-engineering) with an executive workspace account. Select the production project and character, then select or create an owned Design Studio workspace.

The Cast Board, Character Detail Specifications Board and 360 Board save in one new append-only draft version. Reload the route with the same account and selections to see the newest version and its receipt. The existing Supabase project and Design Studio policies control access. Draft references remain distinct from production QC, evidence assets, and continuity approval. The 360 matrix shows 32 authored positions with missing, failed and other recorded statuses. Previously stored view identifiers that do not map to that matrix remain visible separately.

The Continuity section scopes status to the selected project and character's latest source generation. The scoped source must be dissected, pass QC, and have a locked capsule before the board reports Shot 02 ready.

## Evidence

- Local TypeScript, 47 repository tests, release guard, and production build passed.
- Local Chromium exercised a controlled Supabase fixture. The desktop owner saved all three boards. A fresh mobile session reopened the same draft with its receipt. A second fixture identity saw no prior draft. A missing slot, rejected slot, and blocked continuity state rendered as distinct outcomes.
- Render serves Dashboard and Design Studio in the same workspace. The Dashboard build was observed using the existing Master Dashboard Supabase project. The Render Director Studio release serves the repaired Dashboard link. [Design Studio deployment](https://dashboard.render.com/web/srv-dc1qj2l6e07s73e3o73g/deploys/dep-dc75g1mq1p3s73e2o28g).
- Owner-session persistence, real asset provenance, and signed-in dispatch on Render need their own live acceptance receipts. The fixture gives reproducible UI evidence for the draft flow.

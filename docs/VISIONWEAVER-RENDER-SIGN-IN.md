# VisionWeaver launch and sign-in on Render

The owner approved the VisionWeaver Prime cinematic shell as the default visual and navigation reference on November 30, 2026. The Dashboard launcher redirects to Prime. Links directly to operational tools such as the [Avatar Engineering workspace](https://master-ceo-dashboard-staging.onrender.com/systems/visionweaver/avatar-engineering) continue to open their intended tool. Both applications use Render and currently use separate Supabase Auth projects.

| App | App return URL to allow | Provider callback |
| --- | --- | --- |
| CEO Dashboard | `https://master-ceo-dashboard-staging.onrender.com/dashboard` | `https://yqealeekngxooyoemfba.supabase.co/auth/v1/callback` |
| VisionWeaver Prime | `https://estiban-visionweaver-prime-staging-86ex.onrender.com/` | `https://azoqszhhmmkyqztubgem.supabase.co/auth/v1/callback` |

Configure the selected workspace's existing provider credentials in Supabase Auth. Google and GitHub need their OAuth client registration and secret. Apple web sign-in needs the Services ID, the registered Supabase return URL and a current Apple client-secret JWT. Provider credentials belong in Supabase Auth configuration. Review the existing allowlist before adding the exact return URLs.

The UI shows Google, Apple and GitHub. It only enables a provider button when the project's live settings report it enabled. Email retains its no-signup behavior for the executive application. A provider establishes identity and the existing active executive membership still determines access. If Apple Private Relay or a GitHub email yields a different Auth account, link the identity to the established verified account using an approved owner-session workflow before granting access.

The dashboard restores supported deep links after a successful callback in the originating browser. Authorization checks are versioned so an older session lookup cannot overwrite a newer result. The dashboard handles email rate-limit responses without resending automatically.

Acceptance requires a fresh sign-in through each enabled provider, successful membership resolution for the intended owner, a blocked test identity without membership, and a valid logout. Use the existing email session when available. Status endpoints and fixture checks establish app readiness ahead of live provider acceptance.

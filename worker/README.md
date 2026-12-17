# ecu-scrubs-api worker

Deployed worker for the MG SCRUB store: `ecu-scrubs-api.ecu-lms.workers.dev`.
Deploy from this folder with `npx wrangler deploy` (needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID).
Secrets are set on the Cloudflare side and are not in this repo.
The static store front is in `../mg-scrub/` and deploys to the Cloudflare Pages project `mgscrub-ecu`.

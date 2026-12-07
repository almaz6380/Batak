#!/bin/bash
# Bringt App + Online-Server zu Cloudflare: Worker „kahvebatak“ (App eingepackt + /api) und Pages „kahvehane-batak“ (leitet weiter).
# Adresse für alle: https://kahvehane-batak.pages.dev   Braucht: cd server && npm install
# Aufruf im Ordner batak:  CLOUDFLARE_ACCOUNT_ID=… bash werkzeug/pages-deploy.sh
set -e
cd "$(dirname "$0")/.."
node werkzeug/app-in-worker.js
(cd server && npx wrangler deploy)
A="$CLOUDFLARE_ACCOUNT_ID"; API="https://api.cloudflare.com/client/v4/accounts/$A/pages/projects/kahvehane-batak"
curl -sf -X PATCH "$API" -H "content-type: application/json" -d '{"deployment_configs":{"production":{"compatibility_date":"2025-06-01","services":{"API":{"service":"kahvebatak","environment":"production"}}}}}' > /dev/null
curl -sf -X POST "$API/deployments" -F manifest='{}' -F branch=main -F "_worker.js=@pages/_worker.js;type=application/javascript" | python3 -c "import json,sys;d=json.load(sys.stdin);print('Pages:', d['success'], d['result']['url'])"

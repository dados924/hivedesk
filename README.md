# HiveDesk v2

A coordinator agent for IT requests. Requests from email, Slack, walk-ups, phone or any API client are triaged by a real model, assigned to a specialist agent or human, and held at an approval gate. Nothing runs without a human approving.

Live: https://is.gd/hivedesk

## What is real
- Persistent workspace (Cloudflare KV): tickets, board, memory file, skills file, settings.
- AI triage and verification: your OpenRouter keys (rotating, cooldown on 429) then Workers AI, then rules. Each ticket shows which answered.
- REST API and an MCP server at /mcp (create_ticket, list_tickets, get_ticket, add_note). No approve tool by design.
- Connector vault: credentials encrypted in the browser (AES-256-GCM, PBKDF2), ciphertext only on the server. Approved tickets run read-only HTTPS checks through an SSRF-guarded proxy; the verifier model reads the results.
- Runbooks: after a human approves, the ticket is POSTed as HMAC-SHA256-signed JSON to a workflow webhook (Rewst, Power Automate, n8n). The workflow reports back to a one-time callback URL; the verifier reads it before closing. Webhook URLs are stored encrypted in the vault.
- Intake: per-workspace secret URL turns email forwards (JSON), Slack events and slash commands (HMAC-verified with your signing secret) into tickets. 60 per hour cap.
- Each workspace is one Durable Object (SQLite), so concurrent requests cannot overwrite each other.
- Low-power 3D mode (auto on phones): pixel ratio 1, 30 fps cap, fewer hexes and particles.
- Cinematic render mode on capable devices: ACES tone mapping, PMREM environment lighting, UnrealBloom post-processing, per-role Blender models for all 9 agents plus a detailed hero core (models/make2.py).
- UX: ticket drawer with full timeline and approve/reject inside it, toasts, animated counters, skeleton loading, first-run guide, keyboard shortcuts (/ focus, Ctrl/Cmd+Enter send, Esc close).

## What is not
- No real enterprise tenant was tested. Connectors work with REST APIs and token auth, not web-console logins.
- Write actions are not executed; approved tickets with no passing checks end as handoff to a human.
- 3D: models are built in Blender 4.2 (models/make.py and make2.py, headless) and exported to glTF with animation, rendered in Three.js with filmic tone mapping and bloom. Not Unity or Unreal; those engines do not run this page.

Deploy: create a KV namespace, put its id in wrangler.toml, `npm i && npx esbuild src/app.js --bundle --minify --format=iife --outfile=public/app.js && npx wrangler deploy`.

## License

Licensed under the Apache License 2.0. See [LICENSE](LICENSE).

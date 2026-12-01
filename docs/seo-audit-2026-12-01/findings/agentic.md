# AI Search Readiness (Agentic) — meapica.es (2026-12-01)

Score: 78/100 (heuristic)

## What works
- Primary content present without JS (1756 words)
- robots.txt reachable, 2 groups, no search crawler blocked at root, deliberate named AI groups
- Training, search and user-triggered bots all allowed (see access lines)
- Proper 404 (no catch-all 200)
- llms.txt + llms-full.txt present

## Findings

### 1. [Low] llms.txt Lighthouse format: no Markdown links
- Evidence: Same as GEO finding: agentic_check llms-txt = fail ('contains no Markdown links'), 2 malformed-link warnings. File is 200 text/plain 4.936 bytes.
- Fix: Convert URL lists to [name](url).
- Effort: Low | Surface: Codebase/CMS
- Verify: agentic_check.py llms-txt pass
- Repo file: /Users/xavierhuixtrenco/Desktop/Casmar/kids-book/src/app/llms.txt/route.ts

### 2. [Low] No Markdown delivery or discovery files (opportunity, not defect)
- Evidence: Accept: text/markdown on /es returns 200 text/html, no Vary: Accept, no .md siblings or alternates. /.well-known/ai-catalog.json, api-catalog, agent-card.json, mcp.json: 404 (404s are true 404s, not catch-all 200). Standards are drafts; llms-full.txt already covers full-text ingestion.
- Fix: Skip for now. If anything, serve llms-full.txt-style .md for /es/compare and /es/christmas-delivery after January.
- Effort: Medium | Surface: Codebase/CMS
- Verify: n/a

### 3. [Low] WebMCP: 3 forms, 0 annotated; no registerTool
- Evidence: agentic_check: webmcp-tools info (0 registerTool call sites), webmcp-form-annotations: 3 unannotated forms (/es/create x2, one other). WebMCP is a proposal; low priority. The create flow is free and needs no account, which suits agent shopping later.
- Fix: Optional: annotate /es/create form (toolname/tooldescription) once WebMCP stabilises. Not a Christmas priority.
- Effort: Low | Surface: Codebase/CMS
- Verify: webmcp-form-annotations pass

### 4. [Low] ChatGPT-User robots note
- Evidence: robots.txt names ChatGPT-User with Allow: /. Documented behaviour per plugin matrix: ChatGPT-User 'may not apply' robots rules, Perplexity-User generally ignores. Therefore robots.txt cannot gate user-triggered agents; fine since the site wants them.
- Fix: None needed.
- Effort: Low | Surface: Hosting/DNS
- Verify: n/a

## Access policy (separate lines)
- training: Allowed: GPTBot, ClaudeBot, Google-Extended, Applebot-Extended (all Allow: /; disallow only /api/, /*/create/, dashboard, profile, auth, checkout)
- search: Allowed: OAI-SearchBot, Claude-SearchBot, PerplexityBot, Bingbot, Applebot
- user_triggered: Allowed: ChatGPT-User, Claude-User, Perplexity-User (robots may not bind these)

## Lighthouse Agentic Browsing
skipped (no Lighthouse/Chromium per brief). Agent-UX: not run (uses render_page/Chromium).

## Standards notes
WebMCP, Content-Signal, ai-catalog.json are drafts; checked per plugin vendor matrix dated 2026-09-23. Content-Signal absent: info only.

## Limitations
- lighthouse_agentic and agent_ux_check not run (no browser)
- --ua-matrix not used
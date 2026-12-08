---
name: flow-plan
description: Create full Flow MCP production MD/plan from topic + language + duration. MAIN skill. Use when user gives topic/language/duration or says make video plan.
---

# Flow Plan (MAIN)

Create a production-ready manual-run pack (Chhoti Nadi style, streamlined).

## Required input
- `topic` (string)
- `language` (e.g. Hindi, English)
- `duration` (e.g. `2m 30s`, `90s`, `2.5min`)

Optional:
- `audioMode`: `mix` (default) | `nature-only` | `narrator`
- `clipSec`: default 8

## Steps
1. If any required input missing, ask only for missing fields.
2. Call MCP tool `flow_plan` with:
   - `topic`, `language`, `duration`, `audioMode`, `clipSec`
3. Return:
   - MD path (`PRODUCTION_<slug>.md`)
   - plan.json path
   - clip count + duration math
   - first 3 clip beats
4. Tell user next options: `flow-generate` (refs/videos), `flow-transcript` (duration-wise), `flow-stitch`.

## Rules
- Do not invent missing duration/language; confirm.
- MD is source of truth. It must contain: Agent Instructions (Image+Video) first, detailed continuity refs, detailed video prompts, duration-wise transcript/audio timeline, metadata.

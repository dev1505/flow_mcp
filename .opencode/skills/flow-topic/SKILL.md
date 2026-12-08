---
name: flow-topic
description: Suggest kids-video topics for Flow MCP. Use when user asks to suggest topic ideas before making a plan.
---

# Flow Topic

Use when user wants topic ideas.

## Input
- niche: `kids-village` | `bedtime` | `moral` | `nature` (default `kids-village`)
- language (default `Hindi`)
- count (default 5)

## Steps
1. Call MCP tool `flow_suggest_topics` with niche/language/count.
2. Show options as numbered list: topic + why + suggested duration.
3. Ask user to pick one and reply with: `topic`, `language`, `duration`.
4. When picked, hand off to `flow-plan`.

## Output
Short list + one recommended pick.

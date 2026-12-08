---
name: flow-generate
description: Generate Flow AI refs/videos for a planned topic using flow_mcp. Use when user says generate images/videos for a topic.
---

# Flow Generate

## Input
- topic (and language+duration if plan not created yet)
- optional: `resume=true`, `headless=false`

## Steps
1. Ensure plan exists (if not, run `flow-plan` first).
2. Call MCP tool `flow_generate` with topic (+ language/duration if needed).
3. Report status: refs ready / needs-human / needs-download / done.
4. If refs ready: ask user to review `output/<slug>/refs/ref-*.png` then continue.
5. If clips need manual download: point to `output/MANUAL_DOWNLOAD.md` and clip folder.

## Safety
- Default pause after refs for human review.
- Do not spam retries; one fix at a time.

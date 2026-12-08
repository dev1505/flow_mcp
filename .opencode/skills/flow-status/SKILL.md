---
name: flow-status
description: Check Flow MCP job progress/status. Use when user asks status, progress, or resume.
---

# Flow Status

## Steps
1. Call `flow_progress` for per-clip table.
2. If user names a topic and wants resume, call `flow_resume`.
3. Report: done/needs-download/needs-human/error + next action.

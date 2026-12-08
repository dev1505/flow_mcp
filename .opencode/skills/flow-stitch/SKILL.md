---
name: flow-stitch
description: Stitch Flow MCP clips into final video and write metadata. Use when clips are downloaded and user says stitch/render.
---

# Flow Stitch

## Steps
1. Confirm clips exist in `output/clips/` (or topic folder clips).
2. Call MCP tool `flow_stitch`.
3. Report final video path, metadata path, thumbnail plan.

## Notes
- Uses ffmpeg (auto-downloaded static binary if missing).
- Audio mix default is nature+narrator+reaction; follow plan metadata when present.

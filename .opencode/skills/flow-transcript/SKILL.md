---
name: flow-transcript
description: Show duration-wise transcript/audio timeline for a Flow MCP plan. Use when user asks for transcript, narration script, or time-wise audio.
---

# Flow Transcript

## Input
- `topic` or `slug` or `planPath`

## Steps
1. Call MCP tool `flow_transcript`.
2. Show duration-wise table (clip, time, narration/VO, SFX, note).
3. If narrator/mix mode, also show full narration script block.
4. Point to saved `transcript.txt` in plan folder.

## Rule
Keep timeline exact (`mm:ss-mm:ss`) and clip-ordered.

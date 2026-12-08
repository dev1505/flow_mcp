# flow-mcp

End-to-end kids AI video production via Google **Flow AI** (no API key) + deterministic plan/MD generator.

## Fastest use (OpenCode)

Open OpenCode in this repo and say:

```text
Use flow-plan skill.
topic: "Gaon Ka Sukoon"
language: "Hindi"
duration: "2m 30s"
audioMode: "mix"
```

Or ask for ideas first:

```text
Use flow-topic skill. niche: kids-village, language: Hindi
```

## What you get

`flow_plan` generates:
- `output/<slug>/PRODUCTION_<slug>.md` (main manual-run pack, Chhoti-Nadi streamlined)
- `output/<slug>/plan.json`
- `output/<slug>/metadata.json`
- `output/<slug>/transcript.txt`

MD order (priority):
1. Agent Instructions — Image (READ FIRST)
2. Agent Instructions — Video (READ FIRST)
3. Lessons / Consistency Bible / Working method
4. Phase 1 Reference Images (detailed, continuity-linked)
5. Phase 2 Videos (detailed, continuity-linked, 0-2/2-5/5-8 beats)
6. Download & Stitch
7. **Duration-wise Transcript / Audio timeline (PRIORITY)**
8. YouTube Metadata + QC checklist

## MCP tools

- `flow_suggest_topics` — topic ideas
- `flow_plan` — MAIN: topic+language+duration -> full MD/plan
- `flow_transcript` — duration-wise transcript/timeline
- `flow_prompts` — legacy prompts or plan mode when duration given
- `flow_generate` — browser automation (refs/videos), resumable
- `flow_stitch` — stitch clips + audio mix + metadata
- `flow_progress` / `flow_resume` / `flow_status` / `flow_queue` / `flow_tts_model`

## Example (MCP call)

```json
{
  "name": "flow_plan",
  "arguments": {
    "topic": "Chhoti Nadi Ka Din",
    "language": "Hindi",
    "duration": "1m 44s",
    "audioMode": "nature-only"
  }
}
```

## Skills

Project skills in `.opencode/skills/`:
- `flow-topic` — suggest/pick topic
- `flow-plan` — main plan/MD generator
- `flow-transcript` — duration-wise transcript
- `flow-generate` — generate refs/videos
- `flow-stitch` — stitch/render
- `flow-status` — progress/resume

## Notes

- Flow AI generation uses local Chrome profile copy (`Profile 4` / Dev Shah) and may require manual sign-in/download.
- Default safety: generate refs first, review, then generate videos; one-fix-at-a-time.
- No API key required for plan generation.

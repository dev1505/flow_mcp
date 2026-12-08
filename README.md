# flow-mcp

End-to-end kids AI video generation via Google **Flow AI** — no API key. Browser automation opens your already-logged-in Chrome profile (Dev Shah / devshah152004@gmail.com, `Profile 4`), generates Ghibli-style reference images + video clips at 360p via Flow AI, stitches into one video, mixes gapless narrator + nature + reaction audio (50/30/20), and writes YouTube metadata.

## How to use (open OpenCode, give a topic)

MCP tools: `flow_prompts`, `flow_generate`, `flow_stitch`, `flow_tts_model`, `flow_status`, `flow_progress`, `flow_resume`, `flow_queue`.

1. Call `flow_prompts` with your topic → get disconnected Ghibli scenes, image/video prompts, checklist, audio plan (50% nature / 30% narrator / 20% reaction).
2. Call `flow_generate` with the topic → Chrome (Dev Shah Profile 4) opens Flow AI, fills the prompt per clip, clicks "Start generation", checkpoints after every clip. **Flow AI rarely auto-downloads clips** → browser is LEFT OPEN for you to download each generated clip from the Flow AI gallery into `output/clips/clip-1.mp4, clip-2.mp4, ...`.
3. Once all clips are downloaded, re-run `flow_generate` (resume=true) to skip done clips, then `flow_stitch` → `output/final.mp4` (360p) with gapless audio mix + `output/metadata.json` (title, description, tags) + `output/thumbnail.md` plan.
4. (Optional) Real Kokoro narrator audio: `flow_tts_model` downloads weights to `output/models/kokoro/`; install `onnxruntime` + `espeak-ng`, run `tts-generate.py` to produce a narrator WAV, then `flow_stitch` with `narratorWav` to swap in real synced narration.

Multi-topic: `flow_queue` runs topics sequentially with per-clip checkpoints. Poll `flow_progress` for a live table. Use `flow_resume <topic>` to continue where left.

## Design

- **No API key**: browser automation drives Flow AI (Dev Shah's `Profile 4` = devshah152004@gmail.com).
- **Profile isolation**: automation runs from a COPY of Profile 4 in `/tmp/opencode/flow-chrome-profile` so it never conflicts with your locked real Chrome profile.
- **Disconnected scenes**: each clip switches scene/characters (village home, family, rainfall, animals, birds, people walking) so AI video consistency doesn't matter.
- **360p**, 7–10s per clip, no character voice (narrator only).
- **Resumable**: per-clip checkpoints in `output/jobs.json`; resume skips done/downloaded clips.
- **Sign-in aware**: if Flow AI needs login, automation stops and leaves Chrome open for you to sign in manually, then re-runs.

## Notes

- Flow AI video generation runs on Google's backend (can take minutes per clip and may be limited by credits/model availability — that's outside automation control; the code handles retries and resume).
- Narrator audio in the first run is a placeholder tone; swap in real Kokoro speech via the weights + `tts-generate.py`.

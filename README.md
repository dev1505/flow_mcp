# flow-mcp

End-to-end kids AI video generation via Google **Flow AI** — no API key. Browser automation opens your already-logged-in Chrome profile (Dev Shah / devshah152004@gmail.com, `Profile 4`), generates Ghibli-style reference images + 7–10s video clips at 360p, downloads them, stitches into one video, mixes gapless narrator + nature + reaction audio (50/30/20), and writes YouTube metadata.

## How to use (open OpenCode, give a topic)

1. Call `flow_prompts` with your topic → get scenes, image/video prompts, checklist, audio plan.
2. Call `flow_generate` with the same topic → opens Chrome (Dev Shah profile), goes to flow.google.com, generates per-clip reference image + video clip, downloads, stitches `output/final.mp4`, writes `output/metadata.json`.
3. Review `output/clips/`, `output/final.mp4`, `output/metadata.json`.
4. (Optional) Real Kokoro narrator audio: call `flow_tts_model` to download weights to `output/models/kokoro/`, then install `onnxruntime` + `espeak-ng`, run `tts-generate.py` to produce a narrator WAV, and re-run `flow_stitch` with `narratorWav` to swap in synced real audio.

MCP tools: `flow_prompts`, `flow_generate`, `flow_stitch`, `flow_tts_model`, `flow_status`.

## Notes

- Story is **disconnected per clip** (village home / family / rainfall / animals / birds / people walking) so AI video consistency doesn't matter; characters and scenes switch every 7–10s clip.
- No character voice — narrator explains the scene; audio mix 50% nature / 30% narrator / 20% reaction.
- Video quality 360p (Flow AI). Clips saved to `output/clips/`.
- Chrome profile: `Profile 4` (Dev Shah / devshah152004@gmail.com). Headless = false by default so you can complete any login/CAPTCHA; close Chrome before running if that profile is locked by another Chrome instance.
- ffmpeg is bootstrapped into `output/tools/` automatically if missing.
- Narrator audio in the first run is a placeholder tone (real Kokoro speech needs onnxruntime + espeak-3). Replace via the Kokoro weights + `tts-generate.py`.

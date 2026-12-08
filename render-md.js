/**
 * render-md.js
 * Renders a production plan into a streamlined manual-run MD (Chhoti Nadi style).
 */
import * as fs from "node:fs";
import * as path from "node:path";

function pad2(n) { return String(n).padStart(2, "0"); }
function secToTs(sec) {
  sec = Math.max(0, Math.round(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${pad2(m)}:${pad2(s)}`;
}
function fence(text) { return "```text\n" + String(text).trim() + "\n```"; }

export function renderProductionMd(plan) {
  const p = plan;
  const b = p.bible;
  const lines = [];
  const title = `${p.topic} – Manual Run Pack (${p.clipCount} clips)`;
  lines.push(`# ${title}`);
  lines.push("");
  lines.push(`**Topic (final):** \`${p.topic}\`  `);
  lines.push(`**Why this topic:** Kid-friendly, visual, calming, strong continuity potential. Built for ${p.audience} audience with clear scene progression.  `);
  lines.push(`**Language:** ${p.language}  `);
  lines.push(`**Style:** ${p.style}  `);
  lines.push(`**Length:** ${p.clipCount} clips x ${p.clipSec} sec = **${secToTs(p.totalSec)}** (target ${secToTs(p.requestedSec)})  `);
  lines.push(`**Aspect:** ${p.aspect}  `);
  lines.push(`**Audio:** ${b.soundRule.mix}. ${b.soundRule.notes.join(". ")}.  `);
  lines.push(`**Project rule:** Use existing Flow project only (no new project): ${p.projectUrl}`);
  lines.push("");
  lines.push("---");
  lines.push("");

  // Agent instructions - image
  lines.push("## Agent Instructions — Image Generation (READ FIRST)");
  lines.push(`- Generate **all reference images first** (\`ref-01.png\` ... \`ref-${pad2(p.clipCount)}.png\`). Do not start videos before refs are reviewed.`);
  lines.push("- Use the **Consistency Bible** anchors in every ref. Same style, same palette, same character design, same location logic.");
  lines.push("- For connected clips, next ref must carry anchors from previous ref (same characters/outfit/location/time cues as specified).");
  lines.push("- No text, no logo, no watermark, no modern/random objects, no inconsistent character faces/outfits.");
  lines.push("- Save each image immediately with exact filename. Take/check progress after each batch.");
  lines.push("- If one ref is wrong: fix only that ref with one clear correction. No credit spam / no blind retries.");
  lines.push("");

  // Agent instructions - video
  lines.push("## Agent Instructions — Video Generation (READ FIRST)");
  lines.push("- Use matching `ref-NN.png` as the **exact visual base/reference** for `clip-NN`.");
  lines.push("- Keep same composition, same characters, same outfits, same location, same colors, same art style as ref.");
  lines.push("- Every video prompt must include: **subject action + camera movement + environment motion + 3-beat timing (0-2s, 2-5s, 5-8s) + negative constraints**.");
  lines.push("- No scene change, no new characters, no morphing, no text/logo, no sudden jumps.");
  lines.push("- Generate one clip at a time, download immediately as `clip-NN.mp4`.");
  lines.push("- If motion is wrong: regenerate only that clip once with one stronger fix line. No spam retries.");
  lines.push("");

  lines.push("## Lessons applied (do not repeat previous mistakes)");
  lines.push("- **No weak/static prompts.** Every video prompt has action + camera + environment motion + timed beats.");
  lines.push("- **No sudden randomization.** Continuity anchors carried forward ref-to-ref and clip-to-clip.");
  lines.push("- **Reference-image lock.** Every video uses matching ref as visual base and explicitly says keep same composition/characters/colors/style.");
  lines.push("- **No duplicate/wasted generations.** Generate refs first, review, then videos one-by-one. Download immediately.");
  lines.push(`- **Audio discipline.** ${b.soundRule.mix}. ${b.soundRule.notes.join(". ")}.`);
  lines.push("");

  lines.push("## Consistency Bible (paste mentally into every generation)");
  lines.push("**Fixed visual anchors (whole video):**");
  lines.push(`- ${b.setting}`);
  for (const a of b.anchors) lines.push(`- ${a}`);
  lines.push(`- ${b.style}`);
  lines.push(`- ${b.negatives}`);
  lines.push("");
  lines.push("**Recurring characters (reuse for continuity):**");
  for (const c of b.characters) lines.push(`- \`${c.id} ${c.name}\`: ${c.look}`);
  lines.push("- Reuse same character design/outfit when character reappears.");
  lines.push("");
  lines.push("**Narrator rule:**");
  lines.push(`- Language: ${b.narratorRule.language}`);
  lines.push(`- Voice: ${b.narratorRule.voice}`);
  lines.push(`- Style: ${b.narratorRule.style}`);
  lines.push(`- Line rule: ${b.narratorRule.lineRule}`);
  lines.push("");
  lines.push("**Sound rule (priority):**");
  lines.push(`- Mix: ${b.soundRule.mix}`);
  for (const n of b.soundRule.notes) lines.push(`- ${n}`);
  lines.push("");

  lines.push("---");
  lines.push("");
  lines.push("## Working method (must follow)");
  lines.push(`1. Generate **all ${p.clipCount} reference images first**. Save as \`ref-01.png ... ref-${pad2(p.clipCount)}.png\`.`);
  lines.push("2. Quick continuity check: same style/palette? same characters/outfits? same location anchors? no text?");
  lines.push("3. Generate videos one by one using **same-number ref image as reference/ingredient**.");
  lines.push("4. After each video generation completes, **download immediately** as `clip-01.mp4 ... clip-NN.mp4`.");
  lines.push("5. If clip motion wrong/random: regenerate **only that clip** once with stronger fix line. No spam retries.");
  lines.push("6. Take screenshot after each ref image saved (proof/progress).");
  lines.push("");

  lines.push("---");
  lines.push("");
  lines.push(`## Phase 1 — Reference Images (${p.clipCount})`);
  lines.push("");
  for (const c of p.clips) {
    lines.push(`### Ref ${pad2(c.n)} — ${c.beatLabel} (${c.continuityTag})`);
    lines.push(`**Save as:** \`${c.refFile}\`  `);
    lines.push(`**Time slot:** ${c.time} (${c.timeOfDay})  `);
    lines.push(`**Continuity anchor:** ${c.continuityNote}  `);
    lines.push(`**Anchors carried forward:** ${c.anchorsCarried.join("; ")}`);
    lines.push("**Image Prompt:**");
    lines.push(fence(c.imagePrompt));
    lines.push("");
  }

  lines.push("### Ref checkpoint");
  lines.push(`- [ ] ref-01.png ... ref-${pad2(p.clipCount)}.png saved`);
  lines.push("- [ ] same style/palette across all refs");
  lines.push("- [ ] recurring characters consistent (same face/outfit/design)");
  lines.push("- [ ] location anchors consistent across connected clips");
  lines.push("- [ ] no text/logos/modern objects");
  lines.push("");
  lines.push("---");
  lines.push("");

  lines.push(`## Phase 2 — Videos (${p.clipCount}) — use matching ref as reference`);
  lines.push("");
  lines.push("**Global video rule (apply to every clip):**");
  lines.push(fence("Use uploaded reference image as exact visual base. Keep same location, same composition, same colors, same art style, same character design/outfit. Add only natural motion and camera movement. No scene change, no new characters, no text, no logo, no morphing."));
  lines.push("");
  for (const c of p.clips) {
    lines.push(`### Clip ${pad2(c.n)} (ref-${pad2(c.n)}) — ${c.beatLabel}`);
    lines.push(`**Duration:** ${c.durationSec}s  `);
    lines.push(`**Time:** ${c.time}  `);
    lines.push(`**Continuity from:** ${c.continuityFrom || "None (establishing)"}  `);
    lines.push(`**Anchors carried forward:** ${c.anchorsCarried.join("; ")}`);
    lines.push("**Video Prompt:**");
    lines.push(fence(c.videoPrompt));
    if (p.audioMode !== "nature-only") {
      lines.push(`**Narration (${p.language}):** \`${c.narration}\``);
    }
    lines.push(`**Nature/SFX audio:** ${c.natureSfx.join(", ")}${c.humanSfx.length && p.audioMode !== "nature-only" ? ` | Human/prop: ${c.humanSfx.join(", ")}` : ""}`);
    lines.push("");
  }
  lines.push("---");
  lines.push("");
  // Phase 3
  lines.push("## Phase 3 — Download & Stitch");
  lines.push("");
  lines.push("### Download checklist");
  lines.push(`Save into one folder (recommended: \`output/${p.slug}/\`):`);
  lines.push(`- [ ] ref-01.png ... ref-${pad2(p.clipCount)}.png`);
  lines.push(`- [ ] clip-01.mp4 ... clip-${pad2(p.clipCount)}.mp4`);
  lines.push("");
  lines.push("### Quick integrity check (run before stitch)");
  lines.push("```bash");
  lines.push(`cd output/${p.slug}`);
  lines.push("ls -1 clip-*.mp4 | wc -l   # expect " + p.clipCount);
  lines.push("# no duplicate clips:");
  lines.push("for f in clip-*.mp4; do printf \"%s  %s\\n\" \"$(md5sum \"$f\" | cut -d' ' -f1)\" \"$f\"; done | sort");
  lines.push("```");
  lines.push("If two hashes match: that clip was duplicated/wrong download -> regenerate only that clip.");
  lines.push("");
  lines.push("### Stitch (copy-paste)");
  lines.push("```bash");
  lines.push(`cd output/${p.slug}`);
  lines.push("ls -1 clip-*.mp4 | sort | sed \"s/^/file '/; s/$/'/\" > concat.txt");
  lines.push("mkdir -p stitched");
  lines.push(`ffmpeg -y -f concat -safe 0 -i concat.txt -c copy stitched/${p.slug}_raw.mp4`);
  lines.push("```");
  lines.push("");
  lines.push("### Optional: normalize before crossfade/re-encode");
  lines.push("```bash");
  lines.push("mkdir -p norm");
  lines.push("for f in clip-*.mp4; do ffmpeg -y -i \"$f\" -vf \"scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,fps=30,format=yuv420p\" -c:v libx264 -crf 20 -preset veryfast -an \"norm/$(basename \"$f\")\"; done");
  lines.push("```");
  lines.push("");

  // Phase 4 - priority
  lines.push("## Phase 4 — Audio / Transcript (PRIORITY, duration-wise)");
  lines.push("");
  lines.push(`Total: ${p.clipCount} clips x ${p.clipSec} sec = **${secToTs(p.totalSec)}**. Audio mode: **${p.audioMode}**.`);
  lines.push("");
  lines.push("### Duration-wise timeline (master)");
  lines.push("| Clip | Time | Narration / VO line | Nature SFX | Human/Prop SFX | Note |");
  lines.push("|---:|---|---|---|---|---|");
  for (const r of p.transcript) {
    const narr = (r.narration || (p.audioMode === "nature-only" ? "(no voice)" : "")).replace(/\|/g, "\\|");
    lines.push(`| ${pad2(r.clip)} | ${r.time} | ${narr} | ${r.natureSfx.replace(/\|/g, "\\|")} | ${(r.humanSfx||"-").replace(/\|/g, "\\|")} | ${r.note.replace(/\|/g, "\\|")} |`);
  }
  lines.push("");

  if (p.audioMode !== "nature-only") {
    lines.push(`### Full narration script (${p.language}, single voice)`);
    lines.push("```text");
    for (const r of p.transcript) {
      lines.push(`[${r.time}] Clip ${pad2(r.clip)}: ${r.narration}`);
    }
    lines.push("```");
    lines.push("");
    lines.push("### TTS / voice notes");
    lines.push(`- Voice: ${b.narratorRule.voice}`);
    lines.push(`- Style: ${b.narratorRule.style}`);
    lines.push(`- Pace: slow, clear, kid-friendly. Leave 0.3-0.6s silence at clip edges.`);
    lines.push(`- Pronunciation: keep names/places natural in ${p.language}.`);
    lines.push("- Do not add extra lines not in timeline.");
    lines.push("");
  }

  lines.push("### Per-clip SFX prompts (copy-paste)");
  lines.push("```text");
  for (const c of p.clips) {
    const label = p.audioMode === "nature-only" ? "Nature only" : "Nature bed";
    lines.push(`CLIP ${pad2(c.n)} (${c.time}) — ${c.beatLabel}`);
    const parts = [...c.natureSfx];
    if (p.audioMode === "nature-only") parts.push("no voice, no music, no dialogue");
    else parts.push("low bed under narrator, no loud music");
    lines.push(parts.join(", ") + ".");
    lines.push("");
  }
  lines.push("```");
  lines.push("");

  lines.push("### Mux audio to stitched video");
  lines.push("```bash");
  lines.push(`# after you have final audio as stitched_audio.wav/mp3 (duration ${secToTs(p.totalSec)})`);
  lines.push(`ffmpeg -y -i stitched/${p.slug}_raw.mp4 -i stitched_audio.mp3 -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest stitched/${p.slug}_final.mp4`);
  lines.push("```");
  lines.push("");

  // Phase 5 metadata
  lines.push("---");
  lines.push("");
  lines.push("## Phase 5 — YouTube Metadata");
  lines.push("");
  lines.push("**Title options:**");
  p.metadata.titles.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
  lines.push("");
  lines.push("**Description (copy-paste):**");
  lines.push("```text");
  lines.push(p.metadata.description);
  lines.push("```");
  lines.push("");
  lines.push("**Tags:**");
  lines.push("```text");
  lines.push(p.metadata.tags.join(", "));
  lines.push("```");
  lines.push("");
  lines.push("**Thumbnail concept:**");
  lines.push(`- A: ${p.metadata.thumbnail.conceptA}`);
  lines.push(`- B: ${p.metadata.thumbnail.conceptB}`);
  lines.push(`- On-image text: \`${p.metadata.thumbnail.text}\``);
  lines.push("");

  // QC
  lines.push("---");
  lines.push("");
  lines.push("## Final QC checklist");
  lines.push(`- [ ] ${p.clipCount} clips present, no duplicates (hash check)`);
  lines.push("- [ ] same style/palette/anchors across clips");
  lines.push("- [ ] recurring characters consistent when reused");
  lines.push("- [ ] no text/logos/modern objects");
  lines.push("- [ ] motion natural (no frozen/static clips, no weird morph)");
  lines.push(`- [ ] audio matches plan (${p.audioMode}) and timeline`);
  lines.push(`- [ ] final duration ~${secToTs(p.totalSec)}`);
  lines.push("- [ ] metadata/description/tags ready");
  lines.push("");
  return lines.join("\n");
}

export function writeProductionPack(plan, rootOutDir) {
  const outDir = path.join(rootOutDir, plan.slug);
  fs.mkdirSync(outDir, { recursive: true });
  const md = renderProductionMd(plan);
  const mdPath = path.join(outDir, `PRODUCTION_${plan.slug}.md`);
  const jsonPath = path.join(outDir, "plan.json");
  const metaPath = path.join(outDir, "metadata.json");
  const transcriptPath = path.join(outDir, "transcript.txt");

  fs.writeFileSync(mdPath, md, "utf8");
  fs.writeFileSync(jsonPath, JSON.stringify(plan, null, 2), "utf8");
  fs.writeFileSync(metaPath, JSON.stringify(plan.metadata, null, 2), "utf8");

  const transcriptLines = plan.transcript.map(r => `[${r.time}] Clip ${pad2(r.clip)}: ${r.narration || "(nature only)"}${r.natureSfx ? ` | SFX: ${r.natureSfx}` : ""}`);
  fs.writeFileSync(transcriptPath, transcriptLines.join("\n") + "\n", "utf8");

  // also copy a root-level convenient pointer
  return { outDir, mdPath, jsonPath, metaPath, transcriptPath };
}

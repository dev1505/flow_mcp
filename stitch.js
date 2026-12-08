/**
 * stitch.js
 * Concatenates clips (360p) into one video, builds a gapless audio mix
 * (50% nature / 30% narrator / 20% reaction) via ffmpeg filters, muxes it,
 * and writes YouTube metadata + thumbnail plan.
 *
 * Bootstrap: downloads a static ffmpeg into output/tools/ if ffmpeg is missing
 * (no sudo needed). Kokoro model weights are downloaded separately by tts.js;
 * real Kokoro narrator audio can be swapped in later (see tts-generate.py).
 */

import * as fs from "node:fs";
import * as path from "node:path";
import { execFile } from "node:child_process";

const ROOT = process.cwd();
const OUTPUT = path.join(ROOT, "output");
const TOOLS = path.join(OUTPUT, "tools");
const AUDIO = path.join(OUTPUT, "audio");
fs.mkdirSync(TOOLS, { recursive: true });
fs.mkdirSync(AUDIO, { recursive: true });

const FFMPEG_URL =
  "https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz";

let FFMPEG = "ffmpeg";
let FFPROBE = "ffprobe";

function run(cmd, args, timeoutMs = 300000) {
  return new Promise((resolve, reject) => {
    const p = execFile(cmd, args, { timeout: timeoutMs, maxBuffer: 50 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) { err.stderr = stderr; err.stdout = stdout; reject(err); return; }
      resolve({ stdout, stderr });
    });
  });
}

export async function ensureFfmpeg() {
  const bin = path.join(TOOLS, "ffmpeg");
  if (fs.existsSync(bin)) { FFMPEG = bin; FFPROBE = path.join(TOOLS, "ffprobe"); return bin; }
  // try system ffmpeg
  try {
    await run("ffmpeg", ["-version"], 15000);
    FFMPEG = "ffmpeg"; FFPROBE = "ffprobe"; return "ffmpeg";
  } catch { /* need download */ }
  // download static ffmpeg
  try {
    const res = await fetch(FFMPEG_URL);
    if (!res.ok) throw new Error(`ffmpeg download HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const tar = path.join(TOOLS, "ffmpeg.tar.xz");
    fs.writeFileSync(tar, buf);
    await run("tar", ["-xJf", tar, "-C", TOOLS], 300000);
    // find extracted ffmpeg binary
    const entries = fs.readdirSync(TOOLS);
    const dir = entries.find((e) => e.startsWith("ffmpeg-release-") && fs.statSync(path.join(TOOLS, e)).isDirectory());
    const candidate = path.join(TOOLS, dir, "ffmpeg");
    if (fs.existsSync(candidate)) {
      fs.chmodSync(candidate, 0o755);
      FFMPEG = candidate;
      FFPROBE = path.join(TOOLS, dir, "ffprobe");
      return candidate;
    }
    throw new Error("ffmpeg binary not found in extracted archive");
  } catch (e) {
    throw new Error(`ffmpeg unavailable and download failed: ${e.message}`);
  }
}

export async function ffprobeDuration(file) {
  const { stdout } = await run(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1", file], 30000);
  return parseFloat(stdout.trim()) || 0;
}

/**
 * Generate a nature bed (rain/wind = pink noise), a narrator placeholder tone,
 * and reaction blips — all gapless, full mix duration.
 * Returns { nature, narrator, reaction } wav paths.
 */
export async function generateAudioBeds(durationSec) {
  const T = Math.max(5, Math.ceil(durationSec));
  const nature = path.join(AUDIO, "nature-bed.wav");
  const narrator = path.join(AUDIO, "narrator-placeholder.wav");
  const reaction = path.join(AUDIO, "reaction.wav");

  // nature bed: pink-ish noise (rain/wind ambience), low volume
  await run(FFMPEG, ["-y", "-f", "lavfi", `-i`, `anoisesrc=color=pink:duration=${T}`, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", nature], 120000);

  // narrator placeholder: gentle speaking-like tone (REPLACE with real Kokoro WAV)
  await run(FFMPEG, ["-y", "-f", "lavfi", `-i`, `aevalsrc=0.15*sin(2*pi*220*t)+0.08*sin(2*pi*330*t):duration=${T}`, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", narrator], 120000);

  // reaction blips every 2s
  const blips = [];
  for (let i = 1; i <= Math.floor(T / 2); i++) {
    const b = path.join(AUDIO, `blip-${i}.wav`);
    await run(FFMPEG, ["-y", "-f", "lavfi", `-i`, `aevalsrc=0.3*sin(2*pi*880*t)*exp(-12*t):duration=0.3`, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", b], 60000);
    blips.push(b);
  }
  if (blips.length) {
    const list = path.join(AUDIO, "blips.txt");
    fs.writeFileSync(list, blips.map((b) => `file '${b}'`).join("\n"));
    await run(FFMPEG, ["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", reaction], 120000);
    // pad/reaction to duration T
    await run(FFMPEG, ["-y", "-i", reaction, "-af", `atrim=0:${T},apad=pad_dur=${T}`, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", path.join(AUDIO, "reaction-full.wav")], 120000);
    fs.copyFileSync(path.join(AUDIO, "reaction-full.wav"), reaction);
  } else {
    await run(FFMPEG, ["-y", "-f", "lavfi", "-i", `anullsrc=duration=${T}:r=44100`, "-ar", "44100", "-ac", "1", "-sample_fmt", "s16", reaction], 60000);
  }
  return { nature, narrator, reaction };
}

/**
 * Mix: nature 50%, narrator 30%, reaction 20% -> mix.wav, then mux into video.
 */
export async function mixAudio(nature, narrator, reaction, durationSec, outMix) {
  await run(FFMPEG, [
    "-y",
    "-i", nature, "-i", narrator, "-i", reaction,
    "-filter_complex",
    `[0:a]volume=0.50[n];[1:a]volume=0.30[v];[2:a]volume=0.20[r];[n][v][r]amix=inputs=3:duration=longest[a]`,
    "-map", "[a]",
    "-ar", "44100", "-ac", "1", "-sample_fmt", "s16",
    "-t", String(durationSec),
    outMix,
  ], 180000);
}

export async function stitchAndMix(clips, story, outDir = OUTPUT) {
  await ensureFfmpeg();
  fs.mkdirSync(outDir, { recursive: true });

  const clipFiles = Array.isArray(clips) ? clips : [];
  const sorted = clipFiles
    .map((c) => (typeof c === "string" ? { file: c } : c))
    .sort((a, b) => (a.clipNo || 0) - (b.clipNo || 0));

  if (sorted.length === 0) {
    return { ok: false, error: "No clips to stitch. Run flow_generate first." };
  }

  // concat list
  const listFile = path.join(outDir, "concat.txt");
  fs.writeFileSync(listFile, sorted.map((c) => `file '${c.file}'`).join("\n"));

  const finalVideo = path.join(outDir, "final.mp4");
  const mixWav = path.join(AUDIO, "mix.wav");

  // total duration
  let totalSec = 0;
  for (const c of sorted) { totalSec += c.durationSec || 8; }

  // audio beds + mix
  const beds = await generateAudioBeds(totalSec);
  await mixAudio(beds.nature, beds.narrator, beds.reaction, totalSec, mixWav);

  // stitch video (re-encode to 360p) without audio first
  const silent = path.join(outDir, "final-silent.mp4");
  await run(FFMPEG, [
    "-y", "-f", "concat", "-safe", "0", "-i", listFile,
    "-vf", "scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2:black",
    "-c:v", "libx264", "-crf", "23", "-preset", "fast", "-pix_fmt", "yuv420p",
    "-r", "24", "-an", silent,
  ], 600000);

  // mux gapless mixed audio
  await run(FFMPEG, [
    "-y", "-i", silent, "-i", mixWav,
    "-map", "0:v:0", "-map", "1:a:0",
    "-c:v", "copy", "-c:a", "aac", "-b:a", "128k",
    "-shortest",
    finalVideo,
  ], 600000);

  // metadata
  const title = (story && story.metadataDraft && story.metadataDraft.title)
    || "Ghibli Village Story for Kids";
  const description = (story && story.metadataDraft && story.metadataDraft.description)
    || "A gentle Studio Ghibli style village story for kids.";
  const tags = (story && story.metadataDraft && story.metadataDraft.tags)
    || ["ghibli", "kids story", "animated village", "nature sounds"];
  const metadata = {
    title,
    description,
    tags,
    finalVideo,
    clips: sorted.map((c) => ({ clipNo: c.clipNo, scene: c.scene, file: c.file, durationSec: c.durationSec })),
    audioMix: "50% nature / 30% narrator / 20% reaction",
    audioNote: "Narrator is a placeholder tone. Replace with real Kokoro output: install onnxruntime + espeak-ng, run tts-generate.py, then re-run flow_stitch with narratorWav.",
    quality: "360p",
    style: "Ghibli hand-drawn anime",
    totalSec,
  };
  fs.writeFileSync(path.join(outDir, "metadata.json"), JSON.stringify(metadata, null, 2));

  // thumbnail plan
  fs.writeFileSync(path.join(outDir, "thumbnail.md"), `# Thumbnail\nGenerate 1 Ghibli-style thumbnail image (1280x720) via Flow AI / GPT: ${title}. Save as output/thumbnail.jpg.\n`);

  return {
    ok: true,
    finalVideo,
    audioMix: mixWav,
    metadata: path.join(outDir, "metadata.json"),
    thumbnailPlan: path.join(outDir, "thumbnail.md"),
    clips: sorted.length,
    totalSec,
    message: "Stitched final.mp4 (360p) with gapless narrator+nature+reaction audio. Metadata written.",
  };
}

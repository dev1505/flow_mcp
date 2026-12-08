#!/usr/bin/env node
/**
 * flow-mcp MCP server (stdio, Content-Length framed).
 * End-to-end kids AI video generation via Google Flow AI using Dev Shah's
 * Chrome profile (Profile 4 / devshah152004@gmail.com).
 *
 * DESIGN (final):
 *   - ONE browser session per job; stay on Flow AI creation page.
 *   - Per-clip: fill prompt -> click "Start generation" -> short wait for auto-download.
 *   - Flow AI rarely auto-downloads -> clip marked "needs-download"; browser LEFT OPEN.
 *   - User downloads each generated clip from Flow AI gallery to output/clips/clip-<N>.mp4.
   - Re-run flow_generate (resume=true) to skip done clips, then flow_stitch builds final.mp4.
 *   - Resumable checkpoints in output/jobs.json after every clip.
 *   - Audio: gapless narrator(30%)+nature(50%)+reaction(20%) mix via ffmpeg.
 */

import * as fs from "node:fs";
import * as path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const OUTPUT = path.join(ROOT, "output");
const CLIPS = path.join(OUTPUT, "clips");
const JOBS_FILE = path.join(OUTPUT, "jobs.json");
fs.mkdirSync(OUTPUT, { recursive: true });
fs.mkdirSync(CLIPS, { recursive: true });

let storyMod, browserMod, stitchMod, ttsMod, renderMod, engineMod;
const loadStory = () => (storyMod || (storyMod = import("./story.js")));
const loadBrowser = () => (browserMod || (browserMod = import("./flow-browser.js")));
const loadStitch = () => (stitchMod || (stitchMod = import("./stitch.js")));
const loadTts = () => (ttsMod || (ttsMod = import("./tts.js")));
const loadRender = () => (renderMod || (renderMod = import("./render-md.js")));
const loadEngine = () => (engineMod || (engineMod = import("./script-engine.js")));

// ---------- Job persistence ----------
let jobs = { jobs: [] };
function loadJobs() {
  try {
    const raw = fs.readFileSync(JOBS_FILE, "utf8");
    jobs = JSON.parse(raw);
    if (!jobs || !Array.isArray(jobs.jobs)) jobs = { jobs: [] };
  } catch { jobs = { jobs: [] }; }
}
function saveJobs() { fs.writeFileSync(JOBS_FILE, JSON.stringify(jobs, null, 2)); }
loadJobs();

function jobIndex(topic) { return jobs.jobs.findIndex((j) => j.topic === topic); }
function now() { return new Date().toISOString(); }
function log(msg) { process.stderr.write(`[flow-mcp] ${msg}\n`); }

// ---------- JSON-RPC ----------
function send(obj) {
  const s = JSON.stringify(obj);
  const buf = Buffer.from(s, "utf8");
  process.stdout.write(`Content-Length: ${buf.length}\r\n\r\n`);
  process.stdout.write(buf);
}
function result(id, payload) { send({ jsonrpc: "2.0", id, result: payload }); }
function error(id, code, message, data) {
  send({ jsonrpc: "2.0", id, error: { code, message, data } });
}

// ---------- Tools ----------
const TOOLS = [
  {
    name: "flow_plan",
    description: "MAIN: Create full production plan + MD (Chhoti-Nadi style) from topic + language + total duration. Writes PRODUCTION_<slug>.md, plan.json, metadata.json, transcript.txt.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Video topic" },
        language: { type: "string", description: "Narration language (Hindi/English/...)" , default: "Hindi" },
        duration: { type: "string", description: "Total video duration, e.g. '2m 30s', '90s', '2.5min'" },
        totalDurationSec: { type: "number", description: "Total duration in seconds (alternative to duration)" },
        clipSec: { type: "number", default: 8 },
        audioMode: { type: "string", enum: ["mix", "nature-only", "narrator"], default: "mix" },
        audience: { type: "string", default: "kids" },
      },
      required: ["topic", "language"],
    },
  },
  {
    name: "flow_suggest_topics",
    description: "Suggest kid-safe video topics with hook/why. Use before flow_plan when user wants ideas.",
    inputSchema: {
      type: "object",
      properties: {
        niche: { type: "string", enum: ["kids-village", "bedtime", "moral", "nature"], default: "kids-village" },
        language: { type: "string", default: "Hindi" },
        count: { type: "number", default: 5 },
      },
    },
  },
  {
    name: "flow_transcript",
    description: "Return duration-wise transcript/audio timeline from a plan (by topic/slug or planPath).",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string" },
        slug: { type: "string" },
        planPath: { type: "string" },
      },
    },
  },
  {
    name: "flow_prompts",
    description: "Generate production plan/prompts for a topic. If language+duration provided, returns full plan (continuity refs, detailed prompts, transcript). Else legacy 6-scene plan.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Video topic" },
        language: { type: "string", default: "Hindi" },
        duration: { type: "string", description: "Total duration e.g. 2m30s" },
        totalDurationSec: { type: "number" },
        clipSec: { type: "number", default: 8 },
        audioMode: { type: "string", enum: ["mix", "nature-only", "narrator"], default: "mix" },
        clipCount: { type: "number", default: 6 },
        durationSec: { type: "number", default: 8 },
      },
      required: ["topic"],
    },
  },
  {
    name: "flow_generate",
    description: "Generate ONE topic end-to-end (resumable): plan/MD -> Chrome Profile 4 -> Flow AI -> per-clip generate -> download -> stitch. Accepts language+duration for full plan mode.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Video topic" },
        language: { type: "string", default: "Hindi" },
        duration: { type: "string", description: "Total duration e.g. 2m30s" },
        totalDurationSec: { type: "number" },
        clipSec: { type: "number", default: 8 },
        audioMode: { type: "string", enum: ["mix", "nature-only", "narrator"], default: "mix" },
        clipCount: { type: "number", default: 6 },
        durationSec: { type: "number", default: 8 },
        headless: { type: "boolean", default: false },
        resume: { type: "boolean", default: true },
      },
      required: ["topic"],
    },
  },
  {
    name: "flow_queue",
    description: "Generate MULTIPLE topics sequentially with per-clip checkpoints and resume.",
    inputSchema: {
      type: "object",
      properties: {
        topics: { type: "array", items: { type: "string" } },
        clipCount: { type: "number", default: 6 },
        durationSec: { type: "number", default: 8 },
        headless: { type: "boolean", default: false },
      },
      required: ["topics"],
    },
  },
  {
    name: "flow_resume",
    description: "Resume a job (by topic) from its last checkpoint.",
    inputSchema: { type: "object", properties: { topic: { type: "string" }, headless: { type: "boolean", default: false } }, required: ["topic"] },
  },
  {
    name: "flow_progress",
    description: "Return a progress table of all jobs/clips (status, files, errors) to poll ongoing work.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "flow_stitch",
    description: "Stitch output/clips/*.mp4 into output/final.mp4 (360p) + gapless narrator(30%)+nature(50%)+reaction(20%) audio. Writes metadata.json + thumbnail plan.",
    inputSchema: {
      type: "object",
      properties: {
        clipsDir: { type: "string", default: "output/clips" },
        narratorWav: { type: "string", description: "Optional real Kokoro narrator WAV" },
      },
    },
  },
  {
    name: "flow_tts_model",
    description: "Download Kokoro (koroko) open TTS model weights to output/models/kokoro/ (no API key).",
    inputSchema: { type: "object", properties: { force: { type: "boolean", default: false } } },
  },
  {
    name: "flow_status",
    description: "Overall status: output, clips, final video, metadata, kokoro model, jobs.",
    inputSchema: { type: "object", properties: {} },
  },
];

function handleListTools() {
  return { tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })) };
}

function statusSnapshot() {
  const list = (dir) => { try { return fs.readdirSync(dir).filter(f => !f.startsWith(".")).sort(); } catch { return []; } };
  return {
    output: OUTPUT,
    clipFiles: list(CLIPS).filter(f => f.endsWith(".mp4")),
    finalVideo: fs.existsSync(path.join(OUTPUT, "final.mp4")) ? path.join(OUTPUT, "final.mp4") : null,
    metadata: fs.existsSync(path.join(OUTPUT, "metadata.json")) ? path.join(OUTPUT, "metadata.json") : null,
    kokoroModel: fs.existsSync(path.join(OUTPUT, "models", "kokoro", "kokoro-v0_19.onnx")),
    jobs: jobs.jobs.length,
  };
}

// ---------- Orchestrate one job ----------
async function runJob(topic, { clipCount = 6, durationSec = 8, headless = false, resume = true, pauseAfterRefs = false, plan = null, mdPath = null } = {}) {
  const s = await loadStory();
  const story = plan ? {
    ...plan,
    clipCount: plan.clipCount,
    durationSec: plan.clipSec || durationSec,
    clips: plan.clips.map(c => ({
      ...c,
      scene: c.scene || c.beatLabel || `scene-${c.clipNo}`,
      durationSec: c.durationSec || plan.clipSec || durationSec,
      audioPlan: c.audioPlan || { natureSounds: c.natureSfx || [], narratorCue: c.narration || "", reactionCue: "" },
    })),
    metadataDraft: plan.metadata ? { title: plan.metadata.title, description: plan.metadata.description, tags: plan.metadata.tags } : (plan.metadataDraft || {}),
  } : s.buildScenes(topic, clipCount, durationSec);
  const b = await loadBrowser();
  const st = await loadStitch();
  const t = await loadTts();
  try { await t.downloadKokoro(false); } catch { /* ok */ }

  const REFS = path.join(OUTPUT, "refs");
  fs.mkdirSync(REFS, { recursive: true });

  let job = jobs.jobs[jobIndex(topic)];
  const isNew = !job;
  if (isNew) {
    job = {
      id: `job-${Date.now()}`, topic, clipCount, durationSec, status: "running",
      createdAt: now(), updatedAt: now(), phase: "refs",
      clips: story.clips.map((c) => ({
        clipNo: c.clipNo, scene: c.scene, status: "pending", file: null, refFile: null,
        error: null, attempt: 0, needsDownload: false, needsHuman: false, durationSec: c.durationSec,
      })),
      finalVideo: null, audioMix: null, metadata: null, error: null, mdPath: mdPath || null, planSlug: story.slug || null, language: story.language || null, audioMode: story.audioMode || null,
    };
    jobs.jobs.push(job); saveJobs();
  } else {
    job.status = "running"; job.error = null; job.updatedAt = now(); saveJobs();
  }

  let context, page;
  try {
    ({ context, page } = await b.launchBrowser({ headless }));
  } catch (e) {
    job.status = "error"; job.error = `browser launch failed: ${e.message}`;
    job.updatedAt = now(); saveJobs();
    return { ok: false, job, error: job.error };
  }

  // Navigate to Flow AI; stop & leave browser open if sign-in needed.
  const flowState = await b.gotoFlow(page);
  if (flowState.needsSignin) {
    job.status = "needs-signin"; job.error = flowState.message; job.updatedAt = now(); saveJobs();
    return { ok: false, job, needsSignin: true, message: flowState.message,
      hint: "Sign into Flow AI in the open Chrome window, then re-run: flow_generate (resume=true)" };
  }

  // Always use existing project (no new project).
  const creation = await b.openCreationPage(page);
  if (!creation.ok) {
    job.status = "error"; job.error = creation.message; job.updatedAt = now(); saveJobs();
    try { await b.closeBrowser(); } catch {}
    return { ok: false, job, error: creation.message };
  }

  // ---------- PHASE 1: reference images (one per clip) ----------
  job.phase = "refs"; saveJobs();
  let refsReady = 0, refErrors = 0;
  for (const clip of story.clips) {
    const jobClip = job.clips.find((jc) => jc.clipNo === clip.clipNo);
    const refPath = path.join(REFS, `ref-${clip.clipNo}.png`);
    if (resume && fs.existsSync(refPath) && fs.statSync(refPath).size > 5000) {
      jobClip.refFile = refPath; jobClip.refStatus = "done"; refsReady++; continue;
    }
    // make sure on project page (not scene)
    const onProject = await b.openCreationPage(page);
    if (!onProject.ok) {
      jobClip.refStatus = "error"; jobClip.error = `ref ${clip.clipNo}: ${onProject.message}`;
      jobClip.needsHuman = true; refErrors++; job.updatedAt = now(); saveJobs();
      job.status = "needs-human"; job.error = jobClip.error; saveJobs();
      return { ok: false, job, needsHuman: true, message: `Stopped for human review: ${jobClip.error}. Browser left open.` };
    }
    const res = await b.generateReferenceImage(page, clip, refPath);
    jobClip.refFile = res.file || null;
    jobClip.refStatus = res.ok ? "done" : "error";
    jobClip.refError = res.error || null;
    jobClip.attempt = (jobClip.attempt || 0) + 1;
    job.updatedAt = now(); saveJobs();
    if (res.ok) { refsReady++; }
    else {
      refErrors++;
      jobClip.needsHuman = !!res.needsHuman;
      job.status = "needs-human";
      job.error = `Stopped at ref ${clip.clipNo} (${clip.scene}): ${res.error}`;
      saveJobs();
      // leave browser open for human intervention
      return { ok: false, job, needsHuman: true, message: job.error, hint: "Check browser/Flow state. Fix if needed, then rerun flow_generate (resume=true)." };
    }
  }

  // write refs manifest
  const refsManifest = story.clips.map(c => {
    const jc = job.clips.find(x=>x.clipNo===c.clipNo);
    return { clipNo: c.clipNo, scene: c.scene, refFile: jc?.refFile || null, imagePrompt: c.imagePrompt };
  });
  fs.writeFileSync(path.join(OUTPUT, "refs-manifest.json"), JSON.stringify(refsManifest, null, 2));
  fs.writeFileSync(path.join(OUTPUT, "REFS_READY.md"), [
    "# Reference images ready", "", `Topic: ${topic}`, "",
    "Review these refs before video generation. If any is wrong, replace the file and rerun.",
    "", ...refsManifest.map(r => `- ref ${r.clipNo} (${r.scene}): ${r.refFile || "MISSING"}`),
  ].join("\n"));

  if (pauseAfterRefs) {
    job.status = "needs-human"; job.phase = "refs-ready"; job.updatedAt = now(); saveJobs();
    return { ok: false, job, needsHuman: true, message: `Refs ready (${refsReady}/${story.clips.length}). Review output/refs then rerun flow_generate resume=true.` };
  }

  // ---------- PHASE 2: video clips from refs ----------
  job.phase = "videos"; saveJobs();
  // Use scene flow for video generation
  let useScene = false;
  const sceneRes = await b.openNewScene(page);
  if (sceneRes.ok) { useScene = true; job.sceneUrl = page.url(); saveJobs(); }
  else {
    log(`Scene open failed (${sceneRes.message}); will try project page fallback for video generation`);
  }

  let produced = 0, anyError = false, anyNeedsDownload = false;
  const seenHashes = new Set();
  try {
    for (const clip of story.clips) {
      const jobClip = job.clips.find((jc) => jc.clipNo === clip.clipNo);
      const localFile = path.join(CLIPS, `clip-${clip.clipNo}.mp4`);
      // Resume: skip if valid local file exists
      if (resume && fs.existsSync(localFile) && fs.statSync(localFile).size > 50000) {
        const h = fileHash(localFile);
        if (!seenHashes.has(h)) {
          jobClip.status = "done"; jobClip.file = localFile; jobClip.hash = h; seenHashes.add(h); produced++; continue;
        } else {
          log(`clip ${clip.clipNo} is duplicate of earlier clip (hash ${h}); will STOP for human review (no delete, no credit waste)`);
          jobClip.status = "needs-human"; jobClip.error = `duplicate local clip file (hash ${h})`; job.status='needs-human'; job.updatedAt=now(); saveJobs();
          return { ok:false, job, needsHuman:true, message: jobClip.error };
        }
      }

      if (!useScene) {
        // try opening scene again
        const sr = await b.openNewScene(page);
        if (sr.ok) { useScene = true; job.sceneUrl = page.url(); saveJobs(); }
      }

      const res = useScene ? await b.generateSceneClip(page, clip) : await b.generateClip(page, clip);
      jobClip.file = res.file || null;
      jobClip.error = res.error || null;
      jobClip.needsDownload = !!res.needsDownload;
      jobClip.needsHuman = !!res.needsHuman;
      jobClip.attempt = (jobClip.attempt || 0) + 1;

      if (res.ok && jobClip.file && fs.existsSync(jobClip.file)) {
        const h = fileHash(jobClip.file);
        if (seenHashes.has(h)) {
          jobClip.status = "needs-human";
          jobClip.error = `duplicate clip detected (same hash as previous clip). Stopped for human review.`;
          job.updatedAt = now(); saveJobs();
          job.status = "needs-human"; job.error = jobClip.error; saveJobs();
          return { ok: false, job, needsHuman: true, message: jobClip.error, hint: "Flow may have reused same result. Check browser, regenerate this clip, then resume." };
        }
        seenHashes.add(h); jobClip.hash = h; jobClip.status = "done"; produced++;
      } else {
        jobClip.status = res.needsHuman ? "needs-human" : (res.needsDownload ? "needs-download" : "error");
        if (res.needsHuman) {
          job.updatedAt = now(); job.status = "needs-human"; job.error = `Stopped at clip ${clip.clipNo} (${clip.scene}): ${res.error}`; saveJobs();
          return { ok: false, job, needsHuman: true, message: job.error, hint: "Check browser/Flow. Fix issue then rerun flow_generate (resume=true)." };
        }
        if (res.needsDownload) { anyNeedsDownload = true; }
        else { anyError = true; job.error = (job.error || "") + ` clip${clip.clipNo}: ${res.error}; `; }
      }
      job.updatedAt = now(); saveJobs();
    }

    // If scene produced clips but no auto-download, try Download scene button.
    if (useScene && anyNeedsDownload) {
      try {
        const dlBtn = page.locator('[aria-label="Download scene"]').first();
        if (await dlBtn.isVisible().catch(()=>false)) {
          const enabled = await dlBtn.isEnabled().catch(()=>false);
          if (enabled) {
            const [dl] = await Promise.all([
              page.waitForEvent('download', { timeout: 120000 }),
              dlBtn.click({ timeout: 8000 }),
            ]);
            const dest = path.join(OUTPUT, `scene-${job.id.slice(0,8)}.mp4`);
            await dl.saveAs(dest);
            log(`Downloaded scene video: ${dest}`);
            job.sceneDownload = dest; saveJobs();
          }
        }
      } catch (e) { log(`scene download failed: ${e.message}`); }
    }
  } finally {
    // Leave browser OPEN for human/manual cases.
    if (!anyNeedsDownload && !anyError && job.status !== 'needs-human') { try { await b.closeBrowser(); } catch {} }
    else { log("Browser LEFT OPEN for manual review/download."); }
  }

  if (job.sceneDownload && fs.existsSync(job.sceneDownload)) {
    job.finalVideo = job.sceneDownload;
    job.status = "done"; job.updatedAt = now(); saveJobs();
    return { ok: true, job, sceneDownload: job.sceneDownload, produced, total: story.clips.length, note: "Scene video downloaded as whole." };
  }

  job.status = anyError ? "error" : (anyNeedsDownload ? "needs-download" : "done");
  job.updatedAt = now(); saveJobs();

  const needDl = job.clips.filter((c) => c.status === "needs-download" || (c.status !== "done" && (!c.file || !fs.existsSync(c.file))));
  if (needDl.length > 0) {
    const md = [
      "# Manual download needed", "", `Topic: ${job.topic}`,
      "Flow AI generated clips but did not auto-download them.",
      "", "## What to do",
      "1. In the OPEN Flow AI browser window, download each generated clip.",
      "2. Save to output/clips/clip-1.mp4 ... clip-N.mp4",
      "3. Re-run flow_generate (resume=true) to stitch.",
      "", "## Clips still needed:",
      ...needDl.map((c) => `- clip ${c.clipNo} (${c.scene}): ${c.status} ${c.error||""}`),
    ].join("\n");
    fs.writeFileSync(path.join(OUTPUT, "MANUAL_DOWNLOAD.md"), md);
  }

  const doneClips = job.clips
    .filter((c) => c.status === "done" && c.file && fs.existsSync(c.file))
    .map((c) => ({ file: c.file, clipNo: c.clipNo, durationSec: c.durationSec }));

  // dedupe before stitch
  const unique = []; const hashes = new Set();
  for (const c of doneClips) { const h = fileHash(c.file); if (hashes.has(h)) { log(`skipping duplicate clip ${c.clipNo} in stitch`); continue; } hashes.add(h); unique.push(c); }

  let stitched = null;
  if (unique.length > 0) {
    try {
      stitched = await st.stitchAndMix(unique, story, OUTPUT);
      job.finalVideo = stitched.finalVideo; job.audioMix = stitched.audioMix;
      job.metadata = stitched.metadata; job.status = (unique.length === story.clips.length) ? "done" : "partial";
    } catch (e) {
      job.error = (job.error || "") + ` stitch failed: ${e.message}; `; job.status = "error";
    }
  } else if (!anyError && !anyNeedsDownload) {
    job.error = "no clips produced to stitch"; job.status = "error";
  }
  job.updatedAt = now(); saveJobs();

  return {
    ok: job.status === "done", job, produced, total: story.clipCount, finalVideo: job.finalVideo,
    message: job.status === "done"
      ? `Job done: ${produced}/${story.clipCount} clips -> ${job.finalVideo}`
      : `Job ${job.status}: ${produced}/${story.clipCount} clips. ${job.error || ""}`,
  };
}

function fileHash(file) {
  try { return crypto.createHash("md5").update(fs.readFileSync(file)).digest("hex"); } catch { return `missing-${file}`; }
}
function resolvePlanInput(args = {}) {
  const duration = args.duration ?? args.totalDurationSec ?? args.totalDurationMin ?? args.totalDuration;
  return {
    topic: args.topic,
    language: args.language || "Hindi",
    duration,
    totalDurationSec: args.totalDurationSec,
    totalDurationMin: args.totalDurationMin,
    clipSec: args.clipSec || args.durationSec || 8,
    audioMode: args.audioMode || "mix",
    audience: args.audience || "kids",
  };
}

async function buildAndWritePlan(args = {}) {
  const eng = await loadEngine();
  const rnd = await loadRender();
  const input = resolvePlanInput(args);
  if (!input.topic) throw new Error("topic is required");
  if (!input.duration && !input.totalDurationSec && !input.totalDurationMin) throw new Error("duration is required (e.g. '2m 30s' or totalDurationSec)");
  const plan = eng.buildProductionPlan(input);
  const written = rnd.writeProductionPack(plan, OUTPUT);
  return { plan, ...written };
}

async function loadPlanByRef({ topic, slug, planPath } = {}) {
  let p = planPath;
  if (!p && (slug || topic)) {
    const s = (slug || String(topic).toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/gi, "_").replace(/^_+|_+$/g, "")).slice(0,80);
    p = path.join(OUTPUT, s, "plan.json");
  }
  if (!p) throw new Error("provide topic, slug, or planPath");
  const raw = fs.readFileSync(p, "utf8");
  return { plan: JSON.parse(raw), planPath: p };
}

async function handleCall(name, args) {
  try {
    if (name === "flow_suggest_topics") {
      const eng = await loadEngine();
      return { ok: true, suggestions: eng.suggestTopics({ niche: args.niche, language: args.language, count: args.count }) };
    }
    if (name === "flow_plan") {
      const { plan, mdPath, jsonPath, transcriptPath, outDir } = await buildAndWritePlan(args);
      return {
        ok: true,
        message: `Production plan created: ${mdPath}`,
        topic: plan.topic,
        language: plan.language,
        duration: `${plan.totalSec}s (${plan.clipCount} clips x ${plan.clipSec}s)`,
        audioMode: plan.audioMode,
        outDir,
        mdPath,
        planPath: jsonPath,
        transcriptPath,
        clipCount: plan.clipCount,
        firstClips: plan.clips.slice(0, 3).map(c => ({ n: c.n, time: c.time, beat: c.beatLabel, ref: c.refFile })),
      };
    }
    if (name === "flow_transcript") {
      const { plan, planPath } = await loadPlanByRef(args);
      return { ok: true, planPath, topic: plan.topic, language: plan.language, audioMode: plan.audioMode, timeline: plan.transcript, fullNarration: plan.transcript.map(r => `[${r.time}] ${r.narration || "(nature only)"}`).join("\n") };
    }
    if (name === "flow_prompts") {
      const hasDuration = !!(args.duration || args.totalDurationSec || args.totalDurationMin);
      if (hasDuration) {
        const { plan, mdPath, jsonPath } = await buildAndWritePlan(args);
        return { ok: true, mode: "production-plan", mdPath, planPath: jsonPath, plan };
      }
      const s = await loadStory(); return s.buildScenes(args.topic, args.clipCount, args.durationSec);
    }
    if (name === "flow_tts_model") {
      const t = await loadTts(); return t.downloadKokoro(args.force);
    }
    if (name === "flow_status") {
      return { ...statusSnapshot(), jobs: jobs.jobs.map((j) => ({ id: j.id, topic: j.topic, status: j.status, clips: j.clips.length, done: j.clips.filter(c => c.status === "done").length, finalVideo: j.finalVideo })) };
    }
    if (name === "flow_progress") {
      const rows = jobs.jobs.map((j) => {
        const done = j.clips.filter((c) => c.status === "done").length;
        return { topic: j.topic, status: j.status, progress: `${done}/${j.clipCount}`,
          clips: j.clips.map((c) => `${c.clipNo}:${c.status}`).join(" "),
          finalVideo: j.finalVideo || "—", error: j.error || "—", updated: j.updatedAt };
      });
      return { jobs: rows, totalJobs: jobs.jobs.length, note: "Poll flow_progress to track ongoing work." };
    }
    if (name === "flow_generate") {
      const hasDuration = !!(args.duration || args.totalDurationSec || args.totalDurationMin);
      if (hasDuration) {
        const { plan, mdPath, jsonPath, transcriptPath, outDir } = await buildAndWritePlan(args);
        const r = await runJob(plan.topic, { clipCount: plan.clipCount, durationSec: plan.clipSec, headless: args.headless, resume: args.resume !== false, plan, mdPath });
        return { ...r, mdPath, planPath: jsonPath, transcriptPath, outDir };
      }
      return runJob(args.topic, { clipCount: args.clipCount, durationSec: args.durationSec, headless: args.headless, resume: args.resume !== false });
    }
    if (name === "flow_resume") {
      // try to load existing plan for topic
      let plan = null;
      try { const r = await loadPlanByRef({ topic: args.topic }); plan = r.plan; } catch {}
      return runJob(args.topic, { clipCount: plan?.clipCount || 6, durationSec: plan?.clipSec || 8, headless: args.headless, resume: true, plan });
    }
    if (name === "flow_queue") {
      const results = [];
      for (const topic of args.topics) {
        const hasDuration = !!(args.duration || args.totalDurationSec || args.totalDurationMin);
        let plan = null;
        if (hasDuration) { const r = await buildAndWritePlan({ ...args, topic }); plan = r.plan; }
        results.push({ topic, ...(await runJob(topic, { clipCount: plan?.clipCount || args.clipCount, durationSec: plan?.clipSec || args.durationSec, headless: args.headless, resume: true, plan })) });
      }
      return { ok: results.every((r) => r.ok), jobs: results, message: `Queued ${results.length} topic(s).` };
    }
    if (name === "flow_stitch") {
      const st = await loadStitch();
      const files = fs.readdirSync(args.clipsDir || CLIPS)
        .filter(f => f.endsWith(".mp4")).sort()
        .map((f, i) => ({ file: path.join(args.clipsDir || CLIPS, f), clipNo: i + 1, durationSec: 8 }));
      return st.stitchAndMix(files, {}, OUTPUT);
    }
    throw new Error(`Unknown tool: ${name}`);
  } catch (e) { return { ok: false, error: String(e) }; }
}

// ---------- stdio Content-Length framing ----------
let buffer = Buffer.alloc(0); let expectLen = null;
function feed(data) {
  buffer = Buffer.concat([buffer, data]);
  while (true) {
    if (expectLen === null) {
      const idx = buffer.indexOf("\r\n\r\n");
      if (idx === -1) break;
      const head = buffer.subarray(0, idx).toString("utf8");
      const m = head.match(/Content-Length:\s*(\d+)/i);
      if (!m) { buffer = Buffer.alloc(0); continue; }
      expectLen = parseInt(m[1], 10); buffer = buffer.subarray(idx + 4);
    }
    if (buffer.length < expectLen) break;
    const msg = buffer.subarray(0, expectLen).toString("utf8");
    buffer = buffer.subarray(expectLen); expectLen = null;
    handleMessage(msg);
  }
}
async function handleMessage(text) {
  let msg;
  try { msg = JSON.parse(text); } catch { return; }
  const { id, method, params } = msg;
  if (method === "initialize") {
    result(id, { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "flow-mcp", version: "1.2.0" } });
    return;
  }
  if (method === "initialized") return;
  if (method === "tools/list") { result(id, handleListTools()); return; }
  if (method === "tools/call") {
    const { name, arguments: args } = params || {};
    const payload = await handleCall(name, args);
    result(id, payload);
    return;
  }
  if (id !== undefined) error(id, -32601, `Method not found: ${method}`);
}
process.stdin.on("data", (d) => feed(d));
process.stdin.on("end", () => process.exit(0));
process.stderr.write("[flow-mcp] stdio server ready. Profile: Profile 4 (Dev Shah / devshah152004@gmail.com)\n");

#!/usr/bin/env node
/**
 * flow-mcp  - MCP server (stdio, Content-Length framed) for end-to-end kids
 * AI video generation via Google Flow AI using Dev Shah's Chrome profile
 * (~/.config/google-chrome/Profile 4 = Dev Shah / devshah152004@gmail.com).
 * No API key: browser automation does the generation; ffmpeg stitches; Kokoro
 * weights downloaded for optional narrator audio replacement.
 */

import * as fs from "node:fs";
import * as path from "node:path";

const ROOT = process.cwd();
const OUTPUT = path.join(ROOT, "output");
const CLIPS = path.join(OUTPUT, "clips");
fs.mkdirSync(OUTPUT, { recursive: true });
fs.mkdirSync(CLIPS, { recursive: true });

let storyMod, browserMod, stitchMod, ttsMod;
const loadStory = () => (storyMod || (storyMod = import("./story.js")));
const loadBrowser = () => (browserMod || (browserMod = import("./flow-browser.js")));
const loadStitch = () => (stitchMod || (stitchMod = import("./stitch.js")));
const loadTts = () => (ttsMod || (ttsMod = import("./tts.js")));

// ---------- JSON-RPC ----------
let idCounter = 0;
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

// ---------- Capabilities ----------
const TOOLS = [
  {
    name: "flow_prompts",
    description: "Generate story scenes, image prompts, video prompts, checklist + audio plan for a topic. Disconnected scenes (switch every clip), Ghibli style, 360p, 7-10s per clip, 50/30/20 audio.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Video topic" },
        clipCount: { type: "number", default: 6 },
        durationSec: { type: "number", default: 8 },
      },
      required: ["topic"],
    },
  },
  {
    name: "flow_generate",
    description: "FULL AUTOMATION: Chrome (Dev Shah Profile 4) -> Flow AI -> reference image per clip -> 7-10s video clip at 360p -> download -> stitch -> gapless narrator+nature audio mix -> metadata.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Video topic" },
        clipCount: { type: "number", default: 6 },
        durationSec: { type: "number", default: 8 },
        headless: { type: "boolean", default: false },
      },
      required: ["topic"],
    },
  },
  {
    name: "flow_stitch",
    description: "Stitch output/clips/*.mp4 into output/final.mp4 (360p) and mix gapless narrator(30%)+nature(50%)+reaction(20%) audio. Writes metadata.json + thumbnail plan.",
    inputSchema: {
      type: "object",
      properties: {
        clipsDir: { type: "string", default: "output/clips" },
        narratorWav: { type: "string", description: "Optional real Kokoro narrator WAV to use instead of placeholder" },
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
    description: "Check output dir, clips, final video, metadata.",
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
    models: fs.existsSync(path.join(OUTPUT, "models", "kokoro", "kokoro-v0_19.onnx")),
  };
}

async function handleCall(name, args) {
  try {
    if (name === "flow_prompts") {
      const s = await loadStory();
      return s.buildScenes(args.topic, args.clipCount, args.durationSec);
    }
    if (name === "flow_tts_model") {
      const t = await loadTts();
      return t.downloadKokoro(args.force);
    }
    if (name === "flow_status") {
      return statusSnapshot();
    }
    if (name === "flow_generate") {
      const b = await loadBrowser();
      const st = await loadStitch();
      const t = await loadTts();
      const s = await loadStory();
      const story = s.buildScenes(args.topic, args.clipCount, args.durationSec);
      await t.downloadKokoro(false);
      const generated = await b.runFlowAutomation(story, { headless: args.headless });
      const stitched = await st.stitchAndMix(generated.clips, story, OUTPUT);
      return {
        ok: true,
        topic: args.topic,
        clips: generated.clips,
        clipsDir: generated.clipsDir,
        produced: generated.produced,
        total: generated.total,
        finalVideo: stitched.finalVideo,
        audioMix: stitched.audioMix,
        metadata: stitched.metadata,
        message: stitched.message,
      };
    }
    if (name === "flow_stitch") {
      const st = await loadStitch();
      const files = fs.readdirSync(args.clipsDir || CLIPS)
        .filter(f => f.endsWith(".mp4"))
        .sort()
        .map((f, i) => ({ file: path.join(args.clipsDir || CLIPS, f), clipNo: i + 1, durationSec: 8 }));
      return st.stitchAndMix(files, {}, OUTPUT);
    }
    throw new Error(`Unknown tool: ${name}`);
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

// ---------- stdio Content-Length framing ----------
let buffer = Buffer.alloc(0);
let expectLen = null;

function feed(data) {
  buffer = Buffer.concat([buffer, data]);
  while (true) {
    if (expectLen === null) {
      const idx = buffer.indexOf("\r\n\r\n");
      if (idx === -1) break;
      const head = buffer.subarray(0, idx).toString("utf8");
      const m = head.match(/Content-Length:\s*(\d+)/i);
      if (!m) { buffer = Buffer.alloc(0); continue; }
      expectLen = parseInt(m[1], 10);
      buffer = buffer.subarray(idx + 4);
    }
    if (buffer.length < expectLen) break;
    const msg = buffer.subarray(0, expectLen).toString("utf8");
    buffer = buffer.subarray(expectLen);
    expectLen = null;
    handleMessage(msg);
  }
}

async function handleMessage(text) {
  let msg;
  try { msg = JSON.parse(text); } catch { return; }
  const { id, method, params } = msg;
  if (method === "initialize") {
    result(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: "flow-mcp", version: "1.0.0" },
    });
    return;
  }
  if (method === "initialized") return;
  if (method === "tools/list") {
    result(id, handleListTools());
    return;
  }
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

/**
 * tts.js
 * Downloads Kokoro (koroko) open TTS model weights so narrator audio can replace
 * generated-clip audio. No API key needed (open weights on Hugging Face).
 * Models saved to output/models/kokoro/
 */

import * as fs from "node:fs";
import * as path from "node:path";

const ROOT = process.cwd();
const MODEL_DIR = path.join(ROOT, "output", "models", "kokoro");
fs.mkdirSync(MODEL_DIR, { recursive: true });

const HF = "https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/";

// Files to download (open weights, no key)
const FILES = [
  { file: "kokoro-v0_19.onnx", url: HF + "kokoro-v0_19.onnx" },
  { file: "config.json", url: HF + "config.json" },
  { file: "voices/af_bella.pt", url: HF + "voices/af_bella.pt" },   // warm female narrator
  { file: "voices/af_sarah.pt", url: HF + "voices/af_sarah.pt" },    // alternative narrator
  { file: "voices/af_heart.pt", url: HF + "voices/af_heart.pt" },    // gentle
];

export async function downloadKokoro(force = false) {
  const results = [];
  for (const { file, url } of FILES) {
    const dest = path.join(MODEL_DIR, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    if (!force && fs.existsSync(dest) && fs.statSync(dest).size > 0) {
      results.push({ file, status: "cached", path: dest });
      continue;
    }
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
      results.push({ file, status: "downloaded", bytes: buf.length, path: dest });
    } catch (e) {
      results.push({ file, status: "failed", error: String(e) });
    }
  }
  const ok = results.some((r) => r.status === "downloaded" || r.status === "cached")
    && results.every((r) => r.status !== "failed");
  return {
    ok,
    modelDir: MODEL_DIR,
    model: path.join(MODEL_DIR, "kokoro-v0_19.onnx"),
    voicesDir: path.join(MODEL_DIR, "voices"),
    results,
    note: "Kokoro weights downloaded. To synthesize narrator audio you need onnxruntime + espeak-ng/piper-phonemize (see README). Nature sounds can be layered with ffmpeg.",
  };
}

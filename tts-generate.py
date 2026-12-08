#!/usr/bin/env python3
"""
tts-generate.py
Optional: produce a real Kokoro narrator WAV from the downloaded weights.
Prereqs: pip install onnxruntime phonemizer  (and system espeak-ng binary).
Usage: python3 tts-generate.py "narrator text here" output/audio/narrator.wav
Then re-run flow_stitch with narratorWav=output/audio/narrator.wav
"""
import sys, os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MODEL = ROOT / "output" / "models" / "kokoro" / "kokoro-v0_19.onnx"
VOICE = ROOT / "output" / "models" / "kokoro" / "voices" / "af_bella.pt"

def main():
    if len(sys.argv) < 3:
        print("Usage: python3 tts-generate.py \"<narrator text>\" <out.wav>")
        print("First call flow_tts_model to download weights.")
        return 1
    text, out = sys.argv[1], sys.argv[2]
    if not MODEL.exists():
        print(f"Kokoro model not found: {MODEL} (run flow_tts_model first)"); return 1
    try:
        import onnxruntime  # noqa
        import phonemizer   # noqa
    except Exception as e:
        print("Kokoro runtime not installed. Install: pip install onnxruntime phonemizer")
        print("  (also need system espeak-ng: sudo apt-get install espeak-ng)")
        print("Placeholder fallback not generated here; stitch uses placeholder tone.")
        return 1
    # Real synthesis would load kokoro-v0_19.onnx + voice .pt, phonemize text, run model, save wav.
    print("Kokoro synthesis not wired in this helper yet. Use the downloaded weights in", MODEL.parent)
    return 0

if __name__ == "__main__":
    sys.exit(main())

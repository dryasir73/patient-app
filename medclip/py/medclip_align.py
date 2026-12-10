#!/usr/bin/env python3
"""Word timestamps with faster-whisper (local; GPU if available).

Usage: medclip_align.py <audio.wav> <out.json> [--model small.en]
Exit code 3 when faster-whisper is not installed (caller falls back to estimated timing).
"""
import argparse
import json
import sys


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio")
    ap.add_argument("out")
    ap.add_argument("--model", default="small.en")
    args = ap.parse_args()
    try:
        from faster_whisper import WhisperModel
    except Exception:
        sys.exit(3)
    try:
        import torch  # optional
        device = "cuda" if torch.cuda.is_available() else "cpu"
    except Exception:
        device = "cpu"
    model = WhisperModel(args.model, device=device, compute_type="float16" if device == "cuda" else "int8")
    segments, _ = model.transcribe(args.audio, language="en", word_timestamps=True, vad_filter=False)
    words = []
    for seg in segments:
        for w in seg.words or []:
            words.append({"text": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3), "p": round(w.probability, 3)})
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump({"engine": "faster-whisper", "model": args.model, "device": device, "words": words}, f, indent=1)


if __name__ == "__main__":
    main()

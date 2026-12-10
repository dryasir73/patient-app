#!/usr/bin/env python3
"""MedClip voice synthesis: one WAV per beat.

Engines (free, local):
  kokoro  - Kokoro-82M via the `kokoro` package (pip install kokoro soundfile). Best quality; GPU if available.
  espeak  - espeak-ng. Robotic; PREVIEW ONLY (used when Kokoro is not installed, e.g. in CI).

Input JSON:  {"items": [{"id": "hook", "text": "..."}], "voice": "am_michael"}
Output: <out>/<id>.wav and <out>/voice_manifest.json
"""
import argparse
import json
import shutil
import subprocess
import sys
import wave
from pathlib import Path


def wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as w:
        return w.getnframes() / float(w.getframerate())


def kokoro_available() -> bool:
    try:
        import kokoro  # noqa: F401
        import numpy  # noqa: F401
        return True
    except Exception:
        return False


def synth_kokoro(items, voice, out: Path):
    import numpy as np
    from kokoro import KPipeline

    lang = "b" if voice.startswith("b") else "a"  # b* = British voices, a* = American voices
    pipe = KPipeline(lang_code=lang)
    for it in items:
        chunks = [audio for _, _, audio in pipe(it["text"], voice=voice, speed=0.95)]
        audio = np.concatenate([np.asarray(c, dtype=np.float32) for c in chunks]) if chunks else np.zeros(2400, np.float32)
        pcm = (np.clip(audio, -1, 1) * 32767).astype("<i2")
        with wave.open(str(out / f"{it['id']}.wav"), "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(24000)
            w.writeframes(pcm.tobytes())


def synth_espeak(items, voice, out: Path):
    exe = shutil.which("espeak-ng") or shutil.which("espeak")
    if not exe:
        sys.exit("No TTS engine: install Kokoro (pip install kokoro soundfile) or espeak-ng.")
    for it in items:
        subprocess.run([exe, "-v", voice or "en-gb+m3", "-s", "150", "-w", str(out / f"{it['id']}.wav"), it["text"]], check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--input", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--engine", default="auto", choices=["auto", "kokoro", "espeak"])
    args = ap.parse_args()

    spec = json.loads(Path(args.input).read_text(encoding="utf-8"))
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    engine = args.engine
    if engine == "auto":
        engine = "kokoro" if kokoro_available() else "espeak"
    if engine == "kokoro":
        voice = spec.get("voice") or "am_michael"
        synth_kokoro(spec["items"], voice, out)
    else:
        voice = "en-gb+m3"
        synth_espeak(spec["items"], voice, out)

    manifest = {
        "engine": engine,
        "voice": voice,
        "preview_only": engine == "espeak",
        "synthetic": True,
        "items": [{"id": it["id"], "file": f"{it['id']}.wav", "duration_s": round(wav_duration(out / f"{it['id']}.wav"), 4)} for it in spec["items"]],
    }
    (out / "voice_manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps({"engine": engine, "voice": voice, "count": len(spec["items"])}))


if __name__ == "__main__":
    main()

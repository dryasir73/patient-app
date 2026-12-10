# Changelog

## Unreleased
- Method 8 `needle-navigator` (ملاح الإبرة): probe-position, sono-view, needle-path, spread, stat, golden-rule shots; vertical + horizontal.
- Hard routing rule: ultrasound/fluoroscopy-guided topics must use `needle-navigator` (`topic.guidance`, `routing_override` to opt out).
- Channel logos from `assets/brand/` (`logo_pain_*`, `logo_ra_*`, `logo_mark_*`) replace the dashed placeholder; `MedClip-Studio.ico` for the shortcut.
- Pipeline renders several formats per clip (`--formats vertical,horizontal`); QA runs per format. New `medclip still` command.
- First needle-navigator clip: `ra-0001-peng-block`.
- Windows fixes: `npx medclip` launcher, `python` lookup, `av` pin for faster-whisper.

## 0.1.0 — 2026-12-10 — Milestone 1 (Core)
- Config (`config.yaml`), profiles (`pain`, `anaesthesia`) with signature blocks, brand tokens, bundled OFL fonts, platform safe zones, asset licence manifest.
- Method plugin registry (drop-in folders) and the `cinematic-atlas` method: title card, self-drawing illustrations with ember point, metaphor dial, stat card, looping golden rule, shared end card.
- Clip spec format with claim ledger + evidence snapshot; automated ledger check (`medclip check`).
- Voice: Kokoro (production) / espeak-ng (preview) per beat, pronunciation lexicon, two-pass loudness normalisation.
- Captions: faster-whisper alignment or estimated timing; burned-in with ember keywords; SRT + VTT sidecars.
- Vertical 1080×1920 render (Remotion 4) + ffmpeg final encode.
- Automated QA report and review package in `out/YYYY-MM-DD/<channel>/<clip-id>/`.
- First clip: `pain-0001-gabapentinoids` (NeuPSIG 2025, J Neurochem 2025, BJA 2018).

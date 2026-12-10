# Decisions

Dated log of choices that affect cost, accuracy, platform rules or architecture.

## 2026-12-10 — Milestone 1

1. **MedClip lives in `medclip/` inside the `patient-app` repo**, isolated from the existing patient app (no shared files). It can be moved to its own repo later with `git subtree split`.
2. **Script authoring in M1 is human/Claude-in-session, not an API call.** The pipeline renders a reviewed `clips/<id>/clip.yaml`. No paid LLM API is called (`costs.allow_paid_apis: false`). Automated research → script drafting is M3, and any paid call will need the config flag + daily budget.
3. **Claim ledger is enforced by code.** Every quote must appear verbatim in the stored source excerpt, every number in a claim must appear in its quote, and every number shown or spoken must appear in a linked claim (or be the year of a cited source). Rendering is refused when the ledger fails. This proves *traceability*, not *correctness*; the independent fact-check agent (M3) and Dr Yasir's review remain mandatory.
4. **Evidence for clip 0001 relies on abstracts only** (marked `access: abstract`). Full texts were not read.
5. **Core frame vs method plugins.** The core frame (`src/remotion/ClipFrame.tsx`) always draws background, signature block, captions, ember-flash transitions and audio, so no method can omit the signature. A method (`methods/<id>/index.tsx` + `method.yaml`) only supplies shots. Methods are auto-discovered on both the Node side (`discoverMethods`) and in the Remotion bundle (`require.context`).
6. **Voice engines:** Kokoro-82M (Apache-2.0, local) is the production AI voice; espeak-ng is a *preview-only* fallback and QA marks it ⚠️. Own-voice and cloned-voice modes are M4 (cloned requires Dr Yasir's written consent file in the repo).
7. **Caption timing:** faster-whisper word timestamps when installed; otherwise syllable-weighted estimates inside exact per-beat boundaries. Estimated timing is flagged in QA because the ≤100 ms sync target cannot be verified.
8. **Final encode by ffmpeg, not Remotion.** Remotion renders a near-lossless muted intermediate (CRF 10); ffmpeg makes the deliverable H.264 High, yuv420p, BT.709 limited range, AAC 48 kHz 192 kb/s. Remotion's direct output was full-range `yuvj420p`, which some platforms mishandle.
9. **Loudness:** two-pass EBU R128 `loudnorm` to −14 LUFS with true peak aimed 0.5 dB under −1.5 dBTP to leave headroom for AAC.
10. **Safe zones:** one conservative union of TikTok / Reels / Shorts / Facebook overlays (`assets/brand/platform-safe-zones.json`; 1080×1920: top 160, bottom 480, left 60, right 150). QA fails any text region outside it.
11. **Teal ban is checked twice:** on the brand tokens and on rendered frames (1 frame/s, hue 160–195°, S ≥ 0.35, V ≥ 0.25; fail above 0.2 % of pixels).
12. **Remotion licence:** free for individuals and companies of up to 3 people. If MedClip is ever run by a larger organisation, a Remotion company licence is needed. **Ask before that changes.**
13. **Fonts** are OFL-1.1 from the google/fonts repository, bundled in `assets/brand/fonts` with their licence files.

## 2026-12-10 — Needle Navigator and logos

14. **Method 8 was built from Dr Yasir's brief, not from the updated spec file** (the file and the logo images were not available on disk at the time). The §4.2 beat sheet in `SPEC.md` is therefore a draft to reconcile with his final text.
15. **Routing is enforced in code, not just described.** `topic.guidance: [ultrasound|fluoroscopy]` forces `needle-navigator`; a clip can only opt out with a written `routing_override`, which appears in `qa_report.md`.
16. **Logos are never altered.** Profiles reference `assets/brand/logo_<channel>_*.png` by pattern; the widest PNG is copied byte-for-byte into the render. No mask, ring, tint or redraw. `logo_mark_*` is used only below 64 px. No placeholder is drawn: a missing logo is a QA warning and the slot is omitted.
17. **The sono-anatomy is a schematic drawn in code**, labelled "SCHEMATIC · NOT TO SCALE", never a real scan, and limited to structures named in the clip's cited claims (e.g. no femoral artery until a source names it). Dr Yasir must review each new drawing.
18. **The first PENG clip relies on abstracts**, and its technique steps come from a *cadaveric* study; the clip says so on screen and in the voice. Clinical results come from a 2025 RCT and a 2025 meta-analysis.
19. **Several formats per build:** one voice/caption pass and one Remotion bundle are shared; each format is rendered, encoded and QA'd separately (`vertical.mp4`, `horizontal.mp4`, one combined `qa_report.md`).


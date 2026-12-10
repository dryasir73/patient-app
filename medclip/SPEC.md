# MedClip Studio — Build Spec

> Source: Dr Yasir Alkhazraji's build prompt (2026-12-10). Kept here so every milestone works from the same spec.

## 0. Role
Senior full-stack engineer, motion designer and medical-education producer for **Dr Yasir Alkhazraji**, interventional pain physician and anaesthetist in **Baghdad, Iraq**. Build **MedClip Studio**: a local-first, mostly free, automated pipeline that produces short, evidence-based educational videos daily for YouTube, Facebook, TikTok and Instagram.
Work in small, testable milestones. Before coding a milestone, restate the plan in 5–10 lines and list assumptions. Surface every decision that could cost money, break a platform rule, or put medical accuracy at risk. Simple readable code; change only what the milestone needs; tests for every module.

## 1. Goal
Every day: pick syllabus-level topics, research the most recent high-quality evidence, write a clear English script, choose the best presentation method (7, extensible), produce **vertical 9:16 and horizontal 16:9**, add optional **English or Arabic captions**, attach **references**, check against platform and legal rules, and place a ready-to-publish package in a **review queue** for approval.
Default daily output: **Pain Medicine** 2 clips (board/fellowship pain medicine); **Anaesthesia** 2 clips (priority on regional anaesthesia).

## 2. Audience and language
Postgraduate trainees, residents, nurses, physiotherapists, technicians, students worldwide. Global English, CEFR B2, short sentences, active voice, define abbreviations on first use, correct drug/eponym pronunciation (TTS lexicon). 30–75 s per clip (configurable per method); hook in first 2 s; one idea per clip.

## 3. Brand system
### 3.1 Palette — blue · violet · orange (no turquoise/teal anywhere)
night `#070C22` deepest bg · navy `#0E1A3F` panels · royal `#1F3FA8` gradient mid · electric `#4D8DFF` lines/"patient" · violet `#7C5CFF` secondary · deepViolet `#3B1F7A` gradient end · ember `#FF8A2B` primary accent = key point · emberCore `#FFD58A` glow/keywords · ivory `#EADFC8` line art/body text · signalRed/Amber/Green `#FF4A4A/#FFB020/#5BE08A` Signal Road boxes only.
Gradients: night→royal→deepViolet backgrounds; electric→violet lines; ember is the only warm colour and always marks the key point.
### 3.2 Typography
Anton (headlines), Poppins Medium/Bold (UI, captions), Lora Italic (subtitles/quotes), Tajawal ExtraBold (Arabic, RTL). OFL, bundled locally.
### 3.3 Signature block (every clip, every format)
Pain: `Dr Yasir Alkhazraji` / `Pain Clinic – Iraq / Baghdad`. Anaesthesia: `Dr Yasir Alkhazraji` / `Anesthetist – Iraq / Baghdad`. Name Poppins Bold, sub-line tracked in ember. Channel logo left, drawn exactly as supplied (never recoloured, redrawn, masked or tinted; aspect ratio kept). Logo files live in `assets/brand/`: `logo_pain_*.png` (pain clips), `logo_ra_*.png` (anaesthesia clips, "Regional Anesthesia"), `logo_mark_*.png` (small sizes below 64 px and watermark only), `MedClip-Studio.ico` (desktop shortcut icon). Profiles point at them with a `*` pattern; the widest matching PNG is used. There is no dashed placeholder: if no logo file matches, the slot is omitted and QA shows a ⚠️ warning. Inside every platform safe zone.
### 3.4 Motion
Disney's 12 principles; no robotic linear motion. Hard cuts with a 4-frame ember flash. Low-opacity paper grain and vignette.

## 4. Presentation methods (plugin registry)
Each in `methods/<id>/` with `method.yaml` (name, best_for, required inputs, duration range, voice style) and a Remotion composition. New methods = drop in a folder, no core changes.
1. `neon-framework` (طريقة النيون): mnemonic letters, neon line anatomy, stacking cards, live angle counter — exam sequences, classifications.
2. `cinematic-atlas` (الأطلس السينمائي): narrated documentary, self-drawing ivory illustrations, ember point, title card, metaphor shot, looping golden-rule ending — mechanisms, physiology, pharmacology.
3. `story-dive` (الغوص القصصي): TOP 5 countdown, recurring cartoon patient, iris dive, stat card — vignettes, complications.
4. `bedside-test` (اختبار السرير): Dr Yasir's filmed test/block + self-drawing arrows, ring, "POSITIVE IF" chip, PiP anatomy, Evidence Check card (Sn/Sp) — needs his footage.
5. `live-still` (اللقطة الحيّة): one owned image + numbered arrows + building step list — needs his photo/scan.
6. `living-anatomy` (التشريح الحيّ): recurring skeleton character (navy cap, ember brim), glowing load points, split panels — everyday load, referred pain.
7. `signal-road` (طريق الإشارات): top-down road; checkpoints; red STOP / amber CAUTION / green GO — algorithms, triage, guidelines.
8. `needle-navigator` (ملاح الإبرة): schematic probe placement, labelled sono-anatomy screen, in-plane needle path to its endpoint, injectate spread with the structure to spare outlined, ember on the key point, golden-rule ending; vertical + horizontal — every ultrasound- or fluoroscopy-guided procedure (blocks, interventional pain).
### 4.1 Router
Score each method 0–10 per topic on content fit, available assets (skip 4/5 without footage or queue a film request), novelty (max twice in a row per channel), recent performance. Log scores and reason.
**Hard routing rule (overrides scoring):** a topic whose `guidance` includes `ultrasound` or `fluoroscopy` is routed to `needle-navigator`. `medclip check`/`build` refuse any other method for such a topic unless the clip carries `routing_override: "<reason>"`, which is recorded in `qa_report.md`. Implemented in `src/methods/router.ts`.
### 4.2 Needle Navigator beat sheet (method 8)
*Drafted from Dr Yasir's brief; reconcile with the final spec text when supplied.* 30–75 s, vertical 1080×1920 and horizontal 1920×1080. The core frame still adds background, signature, captions, ember-flash cuts and audio.
| # | Role | Shot | Shows | Evidence rule |
|---|---|---|---|---|
| 1 | hook | `title-card` | procedure name slams in ≤ 2 s; subtitle "Where does the needle go?" | cites a claim for the block's target/intent |
| 2 | core | `probe-position` | schematic anatomy, transducer slides in, beam fan, orientation chip (e.g. transverse, medial + caudal to a bony landmark) | probe position traced to a claim |
| 3 | core | `sono-view` | schematic sono-anatomy: bone surface draws, landmarks appear one by one with labels, ember on the key landmark | every label is a landmark named in a cited claim |
| 4 | core | `needle-path` | needle enters in-plane from the lateral edge to its endpoint (bone contact / target); ember ring + endpoint label | approach and endpoint traced to a claim |
| 5 | core | `spread` | injectate blooms in the target plane; structure to spare outlined (dashed violet); ember "TARGET" | plane and sparing traced to a claim; say if cadaver, not live |
| 6 | core (optional) | `stat` | one number: volume, or trial result vs comparator | every number in a linked claim; model (cadaver / RCT) stated |
| 7 | take-home | `golden-rule` | two-line rule, looping glow | claims for both lines, including any limitation |
| 8 | cta | `end-card` | CTA, short references | exempt |

Always on screen with a sono view: "SCHEMATIC · NOT TO SCALE" and LATERAL / MEDIAL orientation. Drawings are teaching diagrams in code, never presented as real scans; Dr Yasir reviews each new drawing before publication. Only blue, violet, orange and ivory are used.

## 5. Topic engine
Versioned YAML bank in `topics/`, mapped (not copied) to: Pain — IASP curriculum, FPM ANZCA, FFPMRCA, EDPM, ABA Pain outline. Anaesthesia/regional — EDRA, ASRA/ESRA guidelines and Plan A blocks, FRCA/ABA/EDAIC, ESRA–ASRA fascial plane nomenclature.
Record: `id, channel, domain, subtopic, syllabus_refs[], level, learning_objective, prerequisites[], suggested_methods[], last_published, performance`.
Scheduler: no repeat within 90 days unless new evidence; mix core/advanced; series ("Block of the Week", "Pain Pharmacology in 60 s", "Guideline Update"); prerequisites; pin/ban.

## 6. Evidence and accuracy (non-negotiable)
1. Hierarchy: guidelines/consensus (ASRA, ESRA, IASP, NICE, ESA, Association of Anaesthetists, WHO) → systematic reviews/meta-analyses → major RCTs → textbooks only for stable anatomy. Prefer last 5–10 years; flag older as "classic".
2. Retrieval via PubMed / Consensus / Clinical Trials connectors or NCBI E-utilities. Store PMID/DOI, title, year, journal and the exact sentence each claim relies on.
3. Claim ledger: every number, dose, Sn/Sp, recommendation and anatomical statement maps to a stored source; no source → claim removed; never invent references.
4. Independent fact-check agent re-checks claims, doses, units, outdated guidance; disagreements to Dr Yasir.
5. On-screen short refs on end card; full citations in description and `references.txt`.
6. Disclaimer in every description ("Educational content for healthcare professionals; not individual medical advice"). Doses only with source and context.
7. Dated `evidence_snapshot` per clip; re-flag when guidelines change.

## 7. Pipeline
topic → research → claim ledger → script (EN) → fact-check → router → storyboard → assets → voice → word timestamps → captions (EN/AR) → render 9:16 + 16:9 → QA → package → review queue → (approved) publish.
- Script: hook ≤ 2 s, one idea in 3–6 beats, take-home, CTA; voice and on-screen versions.
- Assets copyright-safe only: own drawings preferred; CC0/CC-BY with attribution (e.g. Servier Medical Art CC BY 4.0, suitable Wikimedia Commons); Dr Yasir's own consented, de-identified footage. Never textbook figures, paid atlases, others' media, NYSORA/brand illustrations. Licence + attribution in `assets/manifest.json`.
- Voice: (a) his recording via teleprompter PDF, auto-cleaned; (b) cloned voice only with written consent in repo, local engines; (c) free local AI voices (Kokoro, Chatterbox, VibeVoice; Habibi-TTS/SILMA for Arabic). −14 LUFS, true peak −1.5 dB.
- Captions: faster-whisper word timestamps; none/EN/AR (AR medically reviewed); burned-in and sidecar `.srt/.vtt`; ember keyword highlight; Tajawal RTL.
- Formats: 1080×1920 and 1920×1080, 30 fps, H.264 High, AAC 48 kHz. Horizontal is re-laid-out, not padded.
- Thumbnails 1280×720 and 1080×1920.

## 8. Compliance gate (automated, then human)
Platform medical-misinformation policies (YouTube, TikTok, Meta); AI/synthetic-content labels when realistic synthetic voice/imagery is used; copyright (licensed assets, royalty-free music with licence, no trademarks); privacy (no identifiable patient data; strip DICOM tags; written consent); professional rules (education, not advertising; local medical-council rules); safe zones. Fail → blocked with reason; pass → ready for review.

## 9. Trend & performance agent (official APIs only)
YouTube Data API v3 and official TikTok/Meta APIs where access exists; no ToS-violating scraping, no re-use of others' videos. Extract patterns (hook type/length, clip length, cuts/10 s, caption density, text size, angle, title/thumbnail wording, posting time, comment themes). Weekly Insights report with template changes, A/B ideas, new-method proposals. Feed own analytics into router and scheduler.

## 10. Automation, control and review
`config.yaml`: clips per channel/day, channels on/off, voice mode, caption default, methods enabled, max length, posting windows (Baghdad time), series rules. Daily scheduled run → `out/YYYY-MM-DD/<channel>/<clip-id>/` with `vertical.mp4`, `horizontal.mp4`, `captions.en.srt`, `captions.ar.srt`, `thumbnail_*.png`, `title.txt`, `description.txt`, `references.txt`, `qa_report.md`, `compliance_report.md`. Local review dashboard (preview, script + sources side by side, approve/edit/reject, re-render with note). **Nothing published without approval** (default ON). Optional publishing via official APIs; tokens never in the repo. Free/local by default; paid APIs need an explicit flag and daily budget cap.

## 11. Multi-profile
Profiles (`profiles/pain.yaml`, `profiles/anaesthesia.yaml`, later `profiles/lulu.yaml`) define brand kit, signature, audience, language, topic bank, methods, voices, safety pack. Lulu's Stories = English children's content with a kids safety pack (made-for-kids, COPPA-style, no data collection) — possible without core changes.

## 12. Tech stack
Node + TypeScript + Remotion 4; Python for research, TTS, Whisper; ffmpeg; SQLite for topics/claims/analytics; simple local web UI. Runs on Dr Yasir's GPU computer. Each module a CLI command (`medclip topics`, `medclip research`, `medclip render`, …).

## 13. Milestones
1. **M1 Core:** config, profiles, brand kit, signature (both channels), `cinematic-atlas`, AI voice, EN captions, vertical render. ✅ when one evidence-checked pain clip renders end-to-end with references in the description.
2. **M2:** all 7 methods as plugins + router + horizontal re-layout. ✅ same topic renders in all methods, both formats.
3. **M3:** topic bank (≥150 pain + ≥150 regional/anaesthesia), claim ledger, independent fact-check agent. ✅ every on-screen fact links to a PMID/DOI/guideline.
4. **M4:** Arabic captions, own-voice mode, thumbnails, compliance gate, review UI.
5. **M5:** daily scheduler (2 + 2), packaging, optional API publishing.
6. **M6:** trend & analytics agent, weekly insights, new-method proposals.
7. **M7:** Lulu's Stories profile.
Global acceptance: no unsourced claim, unlicensed asset, turquoise/teal, or missing signature; both formats pass safe zones; −14 LUFS; captions in sync within 100 ms.

## 14. Working rules
Ask before paid services, accounts, publishing, or deleting files. Paywalled source → use abstract/guideline summary and say so; never guess. Keep `CHANGELOG.md` and `DECISIONS.md`. Unsure about medical content → stop and ask Dr Yasir.

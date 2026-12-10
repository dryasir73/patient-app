---
name: medclip
description: Use for MedClip Studio, Dr Yasir's pipeline that turns an evidence-checked clip spec into a short educational video (vertical 1080x1920). Trigger on /medclip, مقطع، فيديو تعليمي، ولّد مقطع، ابنِ المقطع, بناء فيديو طبي, or any request to check, build, or list MedClip clips and methods.
---

# MedClip Studio

Project folder: `medclip/` in this repository. Full spec: `medclip/SPEC.md`. Decisions: `medclip/DECISIONS.md`.

## Commands (run from `medclip/`)

| Request | Command |
|---|---|
| List methods | `npx medclip methods` |
| Check a clip and its claim ledger (no render) | `npx medclip check <clip-id>` |
| Build a clip (voice, captions, render, QA, package) | `npx medclip build <clip-id>` |
| Unit tests | `npm test` and `python3 -m unittest discover -s py/tests` |

Output goes to `medclip/out/YYYY-MM-DD/<channel>/<clip-id>/`. Read `script.md`, `qa_report.md` and `references.txt` before telling Dr Yasir anything about the clip.

## Where it runs

Rendering is slow here and there is no GPU. For the real voice (Kokoro) and caption timing (faster-whisper), the build should run on Dr Yasir's computer after `pip install -r py/requirements.txt`. Use `MEDCLIP_BROWSER` if Remotion cannot find a browser.

## Making a new clip

1. Copy `medclip/clips/pain-0001-gabapentinoids/clip.yaml` to `medclip/clips/<new-id>/clip.yaml`.
2. Find sources on PubMed. Copy each `excerpt` from the abstract or guideline text, and each `quote` verbatim from that excerpt. Never write a reference from memory.
3. Every number on screen or in the voice must appear in a claim. Every core beat needs a claim.
4. Run `npx medclip check <new-id>` until it passes.
5. Tell Dr Yasir that a medical review of `script.md` is required before publication. Never mark a clip approved yourself.

## Rules

- No unsourced claim, dose, or number. If a source is only an abstract, say so in the output.
- Nothing is published automatically. `review.require_approval` stays `true`.
- Do not add paid services or API calls. `costs.allow_paid_apis` stays `false` unless Dr Yasir changes it.
- Do not change the teal ban, the signature text, or the disclaimer without asking.

# MedClip Studio

Local-first pipeline that turns a reviewed, evidence-checked script into short educational
clips for **Dr Yasir Alkhazraji** (Pain Medicine and Anaesthesia channels). The full spec is in
[`SPEC.md`](SPEC.md); choices and trade-offs are in [`DECISIONS.md`](DECISIONS.md).

**Status: Milestone 1** — one method (`cinematic-atlas`), AI voice, English captions, vertical render,
automated QA, review package. Nothing is ever published automatically.

## Setup (Dr Yasir's GPU computer)

```bash
cd medclip
npm install                                   # Node 20+; Remotion 4
pip install -r py/requirements.txt            # Kokoro TTS + faster-whisper (free, local)
# ffmpeg must be on PATH
```

Without Kokoro the pipeline falls back to espeak-ng (robotic, preview only); without
faster-whisper caption timing is estimated. QA flags both.

If Remotion cannot download its own headless Chrome, point it at one:
`MEDCLIP_BROWSER=/path/to/chrome-headless-shell` or `render.browser_executable` in `config.yaml`.

## Commands

```bash
npx medclip methods                              # list presentation methods
npx medclip check pain-0001-gabapentinoids       # validate the clip + claim-ledger check
npx medclip build pain-0001-gabapentinoids       # voice → captions → render → QA → package
npm test                                         # unit tests (vitest)
python3 -m unittest discover -s py/tests         # Python tests
npm run studio                                   # Remotion Studio for visual work
```

## Output

`out/YYYY-MM-DD/<channel>/<clip-id>/` (date in Baghdad time):

| File | What |
|---|---|
| `vertical.mp4` | 1080×1920, 30 fps, H.264 High, AAC 48 kHz, −14 LUFS |
| `captions.en.srt` / `.vtt` | sidecar captions |
| `title.txt`, `description.txt` | post text with full references, disclaimer, AI-voice note, hashtags |
| `references.txt` | full citations with DOI + PMID |
| `script.md` | each beat with the exact source sentence behind it — **review this** |
| `teleprompter.txt` | plain script for recording in your own voice |
| `claim_ledger.json`, `evidence_snapshot.json` | dated evidence for later re-checks |
| `qa_report.md`, `review_status.json` | automated checks; status starts as `awaiting-review` |

## Writing a clip

Copy `clips/pain-0001-gabapentinoids/clip.yaml`. Rules enforced by `medclip check`:
- every source has a PMID, DOI or guideline URL and an `excerpt` copied from the abstract/guideline;
- every claim's `quote` appears **verbatim** in its source excerpt;
- every number spoken or shown appears in a claim linked to that beat;
- every hook/core/take-home beat cites at least one claim.

Pronunciations go in `assets/lexicon.en.yaml`.

## Adding a method

Create `methods/<id>/method.yaml` and `methods/<id>/index.tsx` (default export: a `MethodModule`
with its shots). It is discovered automatically. The core frame adds background, signature block,
captions, transitions and audio, so a method cannot drop the signature.

## Logo

Put your logo at `assets/brand/logo.svg` (and a one-line `assets/brand/logo.licence.txt`
saying it is yours). It replaces the dashed placeholder automatically.

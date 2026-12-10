import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


@unittest.skipUnless(shutil.which("espeak-ng"), "espeak-ng not installed")
class VoiceTest(unittest.TestCase):
    def test_espeak_writes_wavs_and_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            inp = Path(d) / "in.json"
            inp.write_text(json.dumps({"items": [{"id": "a", "text": "Hello."}, {"id": "b", "text": "Second beat."}]}))
            subprocess.run([sys.executable, str(ROOT / "py" / "medclip_voice.py"), "--input", str(inp), "--out", d, "--engine", "espeak"], check=True, capture_output=True)
            m = json.loads((Path(d) / "voice_manifest.json").read_text())
            self.assertEqual(m["engine"], "espeak")
            self.assertTrue(m["preview_only"])
            self.assertEqual([i["id"] for i in m["items"]], ["a", "b"])
            self.assertTrue(all(i["duration_s"] > 0.2 for i in m["items"]))


class AlignTest(unittest.TestCase):
    def test_exits_3_without_faster_whisper(self):
        try:
            import faster_whisper  # noqa: F401
            self.skipTest("faster-whisper installed")
        except ImportError:
            pass
        r = subprocess.run([sys.executable, str(ROOT / "py" / "medclip_align.py"), "x.wav", "y.json"], capture_output=True)
        self.assertEqual(r.returncode, 3)


if __name__ == "__main__":
    unittest.main()

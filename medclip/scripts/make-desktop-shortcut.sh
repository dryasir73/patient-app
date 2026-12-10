#!/usr/bin/env bash
# macOS / Linux: creates "MedClip Studio" on the Desktop.
# Double-click it (macOS: .command opens Terminal) to open a terminal in the MedClip folder.
set -euo pipefail
MEDCLIP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DESKTOP="${HOME}/Desktop"
mkdir -p "$DESKTOP"

if [[ "$(uname)" == "Darwin" ]]; then
  OUT="$DESKTOP/MedClip Studio.command"
  cat > "$OUT" <<CMD
#!/usr/bin/env bash
cd "$MEDCLIP_DIR" || exit 1
echo "MedClip Studio — folder: $MEDCLIP_DIR"
echo "Commands: npx medclip methods | npx medclip check <clip> | npx medclip build <clip>"
exec "\${SHELL:-/bin/zsh}" -l
CMD
  chmod +x "$OUT"
  echo "Created: $OUT"
else
  OUT="$DESKTOP/MedClip Studio.desktop"
  cat > "$OUT" <<DESK
[Desktop Entry]
Type=Application
Name=MedClip Studio
Comment=Open a terminal in the MedClip Studio folder
Exec=x-terminal-emulator -e bash -lc 'cd "$MEDCLIP_DIR" && echo "MedClip Studio: npx medclip methods | check <clip> | build <clip>" && exec bash'
Path=$MEDCLIP_DIR
Terminal=false
Categories=Education;
DESK
  chmod +x "$OUT"
  echo "Created: $OUT"
fi

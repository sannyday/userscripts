#!/usr/bin/env bash
# Install Sine in Zen Flatpak using its user-level systemconfig extension.
# No root and no /app writes: the extension is mounted at /app/etc/zen.
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ASSETS="$ROOT/../librewolf/assets"
if [[ -n "${ZEN_PROFILE:-}" ]]; then
  PROFILE="$ZEN_PROFILE"
elif [[ -d "$HOME/.zen/day" ]]; then
  PROFILE="$HOME/.zen/day"
else
  PROFILE="$HOME/.var/app/app.zen_browser.zen/.zen/day"
fi
[[ -d "$PROFILE" ]] || { echo "Zen profile not found: $PROFILE" >&2; exit 2; }
[[ -f "$ASSETS/program/config.js" ]] || { echo "Missing Sine assets: $ASSETS" >&2; exit 2; }

if pgrep -x zen >/dev/null 2>&1; then
  echo "Close Zen before installing Sine." >&2
  exit 2
fi

EXT="$HOME/.local/share/flatpak/extension/app.zen_browser.zen.systemconfig/x86_64/stable"
backup="$PROFILE/sine-systemconfig-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup"
[[ -f "$EXT/config.js" ]] && cp -a "$EXT/config.js" "$backup/"
[[ -f "$EXT/defaults/pref/config-prefs.js" ]] && cp -a "$EXT/defaults/pref/config-prefs.js" "$backup/"

mkdir -p "$EXT/defaults/pref" "$PROFILE/chrome"
cp -a "$ASSETS/program/config.js" "$EXT/config.js"
cp -a "$ASSETS/program/defaults/pref/config-prefs.js" "$EXT/defaults/pref/config-prefs.js"
cp -a "$ASSETS/profile/utils" "$PROFILE/chrome/"
cp -a "$ASSETS/engine/JS" "$PROFILE/chrome/"
rm -rf "$PROFILE/startupCache"

if ! grep -q 'sine.allow-unsafe-js' "$PROFILE/user.js" 2>/dev/null; then
  {
    echo
    echo '// Allow local Sine mods to load chrome JS (Infoboard).'
    echo 'user_pref("sine.allow-unsafe-js", true);'
  } >> "$PROFILE/user.js"
fi

echo "Sine installed for Zen:"
echo "  bootloader: $EXT"
echo "  profile:    $PROFILE/chrome"
echo "Restart Zen, then install mods from Settings -> Sine Mods."

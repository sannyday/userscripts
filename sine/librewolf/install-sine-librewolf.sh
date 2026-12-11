#!/usr/bin/env bash
# Install/restore Sine inside the LibreWolf Flatpak application.
#
# This is option 3: the bootloader is appended to the application's
# librewolf.cfg, with a defaults/pref file that disables the autoconfig
# sandbox. A normal LibreWolf update replaces /app, so run this again after
# every update. Profile assets live in the profile and are not lost.
#
# Usage (run as your normal user):
#   sudo ./change-owner-librewolf.sh   # once per LibreWolf update
#   ./install-sine-librewolf.sh
#   ./install-sine-librewolf.sh --profile-only   # no /app write
#   ./install-sine-librewolf.sh --restore        # remove app changes
#
# LW_PROFILE can override the detected profile.
set -euo pipefail

ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
MODE="install"
[[ "${1:-}" == "--profile-only" ]] && MODE="profile-only"
[[ "${1:-}" == "--restore" ]] && MODE="restore"

APP_ID="io.gitlab.librewolf-community"
APP_DIR="/var/lib/flatpak/app/$APP_ID"

if [[ -n "${LW_PROFILE:-}" ]]; then
  PROFILE="$LW_PROFILE"
else
  PROFILE="$HOME/.var/app/$APP_ID/.librewolf/day"
fi
[[ -d "$PROFILE" ]] || { echo "Profile not found: $PROFILE" >&2; exit 2; }

if pgrep -x librewolf >/dev/null 2>&1; then
  echo "Close LibreWolf before installing Sine." >&2
  exit 2
fi

marker="// SINE-BOOTSTRAP"

app_cfg=""
if [[ "$MODE" != "profile-only" ]]; then
  LOC="$(flatpak info --show-location "$APP_ID" 2>/dev/null || true)"
  [[ -n "$LOC" ]] || { echo "Cannot locate $APP_ID" >&2; exit 2; }
  app_cfg="$LOC/files/lib/librewolf/librewolf.cfg"
  pref_dir="$LOC/files/lib/librewolf/defaults/pref"
  [[ -f "$app_cfg" ]] || { echo "Missing $app_cfg" >&2; exit 2; }
  if [[ ! -w "$app_cfg" || ! -w "$pref_dir" ]]; then
    echo "App files are not writable by $(id -un)." >&2
    echo "Run: sudo $ROOT/change-owner-librewolf.sh" >&2
    exit 2
  fi
fi

if [[ "$MODE" == "restore" ]]; then
  if [[ -n "$app_cfg" ]]; then
    python3 - "$app_cfg" "$marker" <<'PY'
import sys
p, marker = sys.argv[1], sys.argv[2]
s = open(p).read()
i = s.find(marker)
if i >= 0:
    open(p, "w").write(s[:i].rstrip() + "\n")
    print("removed bootloader from", p)
PY
    rm -f "$LOC/files/lib/librewolf/defaults/pref/sine-prefs.js"
  fi
  echo "App patches removed. Profile assets were left in place."
  exit 0
fi

# Profile engine + utils (extracted assets, no zip at runtime)
mkdir -p "$PROFILE/chrome"
cp -a "$ROOT/assets/profile/utils" "$PROFILE/chrome/"
cp -a "$ROOT/assets/engine/JS" "$PROFILE/chrome/"
echo "Profile: Sine engine + utils installed"

if [[ "$MODE" == "profile-only" ]]; then
  echo "Profile-only mode; app bootloader not installed."
  exit 0
fi

# Keep a copy of the app config before the first modification.
backup="$PROFILE/sine-app-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$backup"
cp -a "$app_cfg" "$backup/librewolf.cfg"
[[ -f "$LOC/files/lib/librewolf/defaults/pref/sine-prefs.js" ]] && cp -a "$LOC/files/lib/librewolf/defaults/pref/sine-prefs.js" "$backup/sine-prefs.js"

# Bootloader defaults must be read before librewolf.cfg.
mkdir -p "$LOC/files/lib/librewolf/defaults/pref"
cat > "$LOC/files/lib/librewolf/defaults/pref/sine-prefs.js" <<'PREF'
pref("general.config.obscure_value", 0);
pref("general.config.sandbox_enabled", false);
PREF

# Append Sine's loader to the app config, once.
if ! grep -qF "$marker" "$app_cfg"; then
  {
    printf '\n%s\n' "$marker"
    cat "$ROOT/assets/program/config.js"
  } >> "$app_cfg"
  echo "App: bootloader appended to $app_cfg"
else
  echo "App: bootloader already present"
fi

echo "Done. Start LibreWolf and clear the startup cache if Sine's settings tab is missing."

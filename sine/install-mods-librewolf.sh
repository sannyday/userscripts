#!/usr/bin/env bash
# Install the Sine-format mods from this repo into LibreWolf's profile.
# No root. Close LibreWolf afterwards/restart to load them.
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PROFILE="${LW_PROFILE:-$HOME/.var/app/io.gitlab.librewolf-community/.librewolf/day}"
MODS="$PROFILE/chrome/sine-mods"
[[ -d "$PROFILE" ]] || { echo "Missing profile: $PROFILE" >&2; exit 2; }
mkdir -p "$MODS"

for dir in librewolf/mod close-left rose-pine square-interface infoboard; do
  src="$ROOT/$dir"
  [[ -f "$src/theme.json" ]] || continue
  id="$(jq -r .id "$src/theme.json")"
  mkdir -p "$MODS/$id"
  find "$src" -maxdepth 1 -type f \( -name 'theme.json' -o -name '*.css' -o -name '*.uc.js' \) -exec cp -a {} "$MODS/$id/" \;
  echo "installed $id"
done

python3 - "$MODS" <<'PY'
import json, sys
from pathlib import Path
mods = Path(sys.argv[1])
registry = mods / "mods.json"
data = json.loads(registry.read_text()) if registry.exists() else {}
if not isinstance(data, dict):
    data = {}
for theme in mods.glob("*/theme.json"):
    meta = json.loads(theme.read_text())
    meta["enabled"] = True
    data[meta["id"]] = meta
registry.write_text(json.dumps(data, indent=2))
print("registry:", ", ".join(sorted(data)))
PY
echo "Done. Restart LibreWolf."

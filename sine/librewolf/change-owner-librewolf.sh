#!/usr/bin/env bash
# Give one user ownership of the two LibreWolf Flatpak paths that the
# profile-side Sine installer writes. Run this once with sudo after each
# LibreWolf Flatpak update; then run install-sine-librewolf.sh as your user.
#
# It deliberately does NOT chown the whole app/deployment.
set -euo pipefail

APP_ID="io.gitlab.librewolf-community"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run with sudo: sudo $0" >&2
  exit 2
fi

user="${SUDO_USER:-}"
if [[ -z "$user" || "$user" == root ]]; then
  echo "SUDO_USER is not set; run this via sudo as your normal user." >&2
  exit 2
fi
group="$(id -gn "$user")"

loc="$(flatpak info --show-location "$APP_ID")"
app_cfg="$loc/files/lib/librewolf/librewolf.cfg"
pref_dir="$loc/files/lib/librewolf/defaults/pref"

[[ -f "$app_cfg" ]] || { echo "Missing $app_cfg" >&2; exit 2; }
[[ -d "$pref_dir" ]] || { echo "Missing $pref_dir" >&2; exit 2; }

chown "$user:$group" "$app_cfg"
chown -R "$user:$group" "$pref_dir"

echo "Owned by $user:$group:"
echo "  $app_cfg"
echo "  $pref_dir"
echo "Now run ./install-sine-librewolf.sh as $user."

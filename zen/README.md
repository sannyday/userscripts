# Zen Browser

Hand-made Zen Browser UI mods and the Infoboard extension. Everything here
lives in the **profile** (`chrome/zen-themes/`, `extensions/`) or a local XPI,
so it can be installed and edited without touching the browser installation
(`/app/zen` in the Flatpak) or the host system.

| Folder | Kind | What it does |
|---|---|---|
| `close-left/` | Zen mod (CSS) | Close button left, favicon right, close always visible |
| `rose-pine/` | Zen mod (CSS) | Rosé Pine tabs/URL bar/menus, scoped to one Space |
| `square-interface/` | Zen mod (CSS) | Squares every chrome/content radius, including menus and essentials |
| `infoboard/zen-mod/` | Zen mod (CSS) | Docks the Infoboard sidebar above the media controls |
| `infoboard/extension/` | WebExtension | Live clock/crypto/RUB/weather dashboard |

## Profile paths

Flatpak Zen:

```sh
# inside the sandbox / profile:
~/.zen/day
# on the host:
~/.var/app/app.zen_browser.zen/.zen/day
```

Native Zen is normally `~/.zen/<profile>`. The examples below use
`$ZEN_PROFILE`; set it to your profile directory.

## Install the mods

Each folder is a Zen mod. Zen expects the `<id>/chrome.css` layout:

```sh
PROFILE="$HOME/.zen/day"   # adjust

cp -r close-left           "$PROFILE/chrome/zen-themes/local-close-left"
cp -r rose-pine            "$PROFILE/chrome/zen-themes/local-rose-pine"
cp -r square-interface     "$PROFILE/chrome/zen-themes/local-square-interface"
mkdir -p                  "$PROFILE/chrome/zen-themes/local-infoboard"
cp infoboard/zen-mod/chrome.css \
   "$PROFILE/chrome/zen-themes/local-infoboard/chrome.css"
```

Register them in `$PROFILE/zen-themes.json` under the matching IDs:

```json
{
  "local-close-left": { "id": "local-close-left", "name": "Close Left", "enabled": true },
  "local-rose-pine": { "id": "local-rose-pine", "name": "Rosé Pine", "enabled": true },
  "local-square-interface": { "id": "local-square-interface", "name": "Square Interface", "enabled": true },
  "local-infoboard": { "id": "local-infoboard", "name": "Infoboard", "enabled": true }
}
```

Merge those keys into the existing object; do not replace unrelated mods. Zen
does **not** rebuild `zen-themes.css` on a normal startup. After adding or
editing a mod, toggle `zen.mods.updated-value-observer` once in `about:config`
(or toggle a mod in Settings → Zen Mods), then restart.

`rose-pine/chrome.css` is scoped to a Space UUID:
`{7d75883c-3eba-430c-96a8-97bf2f86097f}`. Replace it with the `uuid` of the
Space you want to theme; other Spaces keep their own colours.

## Install the Infoboard extension

The extension is unsigned and local. Firefox/Zen needs:

```js
// user.js (survives restarts)
user_pref("xpinstall.signatures.required", false);
user_pref("extensions.autoDisableScopes", 0);
```

Build the XPI and place it in the profile:

```sh
cd infoboard/extension
zip -qr /tmp/infoboard.xpi .
cp /tmp/infoboard.xpi "$PROFILE/extensions/infoboard@local.xpi"
```

Restart Zen. The sidebar command is
`infoboard_local-sidebar-action`; the toolbar button (unified extensions menu)
or `Alt+Shift+I` opens the panel if it isn't already open. The mod docks it
above the media controls, max 30% height.

The extension uses CoinGecko (crypto), open.er-api (RUB), and Open-Meteo
(Moscow/Tver) and stores its cache in `storage.local`. No host filesystem
access is needed.

## Notes for sandboxed agents

See [AGENTS.md](AGENTS.md) for the profile layout, rebuild rule, generated file
warning, extension UUID handling, and what is *not* possible without privileged
chrome JS (Sine).

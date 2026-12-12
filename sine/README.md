# Sine mods

Sine-format ports of the LibreWolf chrome and the Zen UI mods.

| Folder | What |
|---|---|
| `librewolf/` | Sine mod for LibreWolf's existing `userChrome.css`/`userContent.css`, plus the Flatpak bootloader installer |
| `close-left/` | Zen tab close-left / icon-right |
| `rose-pine/` | Rosé Pine chrome (Space-scoped in the Zen version) |
| `square-interface/` | Square chrome/content radii |
| `infoboard/` | Cross-browser Infoboard Sine widget (LibreWolf + Zen); legacy extension source kept for reference |

Install into the LibreWolf profile:

```sh
cd ~/git/userscripts/sine
./install-mods-librewolf.sh
```

Then restart LibreWolf. The script updates `chrome/sine-mods/mods.json`; Sine shows
the mods under **Settings → Sine Mods**. Enable **Allow unsafe JS** in Sine
settings for the Infoboard widget (`sine.allow-unsafe-js`).

The legacy `chrome/userChrome.css` / `chrome/userContent.css` are no longer
active: the files were moved out of `chrome/` and
`toolkit.legacyUserProfileCustomizations.stylesheets` is false. The
`librewolf` Sine mod is now the only chrome/content style source.

See [AGENTS.md](AGENTS.md) for the profile and agent constraints.

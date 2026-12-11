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

The LibreWolf mod currently duplicates the legacy `chrome/userChrome.css` and
`chrome/userContent.css`; those files are kept until the Sine version has been
verified, then they can be renamed away and the legacy stylesheet pref disabled.

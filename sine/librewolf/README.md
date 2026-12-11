# Sine on LibreWolf Flatpak (option 3)

LibreWolf Flatpak has no `systemconfig` extension point like Zen. Its
`librewolf.overrides.cfg` autoconfig is sandboxed and exposes only
`pref()` — `Services`, `ChromeUtils` and `Components` are `undefined`, so
Sine's bootloader cannot register `chrome://userscripts`.

This installer appends the bootloader to the app's `librewolf.cfg` and adds a
defaults/pref file that disables the autoconfig sandbox. It needs **root** to
write `/var/lib/flatpak/app/io.gitlab.librewolf-community/...`.

Flatpak updates replace `/app`; **rerun the installer after every LibreWolf
update**. Profile assets (`chrome/JS`, `chrome/utils`) survive updates.

```sh
cd ~/git/userscripts/sine/librewolf
sudo ./install-sine-librewolf.sh
```

`--profile-only` installs only the profile assets. `--restore` removes the
app-side bootloader. `LW_PROFILE=` overrides profile detection.

Assets are extracted from Sine v2.3.3 `engine.zip` and bootloader v0.1.4
`profile.zip` / `program.zip` (`assets/engine/JS`, `assets/profile/utils`,
`assets/program/config.js`). No archive is needed at install time. The bootloader
`defaults/pref/config-prefs.js` is intentionally not used (it would replace
LibreWolf's `librewolf.cfg` entry point).

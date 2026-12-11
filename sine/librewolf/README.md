# Sine on LibreWolf Flatpak (option 3)

LibreWolf Flatpak has no `systemconfig` extension point like Zen. Its
`librewolf.overrides.cfg` autoconfig is sandboxed and exposes only
`pref()` — `Services`, `ChromeUtils` and `Components` are `undefined`, so
Sine's bootloader cannot register `chrome://userscripts`.

`change-owner-librewolf.sh` transfers only two app paths to your user:
`librewolf.cfg` and `defaults/pref/`. It does **not** chown the whole app.
`install-sine-librewolf.sh` then runs as your normal user and appends the
bootloader, writes `sine-prefs.js`, and installs the profile engine.

Flatpak updates replace `/app` with a root-owned deployment, so after every
LibreWolf update run both scripts again:

```sh
cd ~/git/userscripts/sine/librewolf
sudo ./change-owner-librewolf.sh
./install-sine-librewolf.sh
```

`--profile-only` installs only the profile assets (no ownership change needed).
`--restore` removes the app-side bootloader; it needs the app files to be
writable, so run `sudo ./change-owner-librewolf.sh` first if an update reset
them. `LW_PROFILE=` overrides profile detection.

Assets are extracted from Sine v2.3.3 `engine.zip` and bootloader v0.1.4
`profile.zip` / `program.zip` (`assets/engine/JS`, `assets/profile/utils`,
`assets/program/config.js`). No archive is needed at install time. The bootloader
`defaults/pref/config-prefs.js` is intentionally not used (it would replace
LibreWolf's `librewolf.cfg` entry point).

# Sine on Zen Flatpak

Uses Zen's user-level Flatpak extension point:

```
~/.local/share/flatpak/extension/app.zen_browser.zen.systemconfig/x86_64/stable/
├── config.js
└── defaults/pref/config-prefs.js
```

That extension is mounted at `/app/etc/zen`, outside the immutable `/app`, so
no root or app ownership change is needed. Profile assets (`chrome/JS`,
`chrome/utils`) live in the Zen profile.

```sh
cd ~/git/userscripts/sine/zen
./install-sine-zen.sh
```

Then restart Zen, open **Settings → Sine Mods**, enable **Allow unsafe JS**, and
install the mods by GitHub URL:

- `https://github.com/sannyday/userscripts/tree/main/sine/close-left`
- `https://github.com/sannyday/userscripts/tree/main/sine/rose-pine`
- `https://github.com/sannyday/userscripts/tree/main/sine/square-interface`
- `https://github.com/sannyday/userscripts/tree/main/sine/infoboard`

The `sine/librewolf/mod` UI mod is LibreWolf-specific and should not be
installed in Zen.

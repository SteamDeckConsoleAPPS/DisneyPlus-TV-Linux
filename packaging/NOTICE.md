# Disney+ TV Linux preview packaging

This AppImage contains this project's owned Linux host and the Electron for
Content Security (ECS) 44.10.1+wvcus runtime. The runtime executable and FFmpeg
are unmodified. The packaged runtime omits only `chrome-sandbox`: setuid does
not work on a normal AppImage mount, and Chromium's namespace sandbox is the
default. No system sandbox configuration is changed. An explicit existing
administrator-installed helper may be selected with `CHROME_DEVEL_SANDBOX`;
its ownership and mode are checked before use. Failure never retries with
`--no-sandbox`.

No original Disney+ IPK, bootstrap, frontend, Widevine binary, browser profile,
cookies, pairing data, account session, television provisioning or user token
is included. The original interface loads dynamically from the provider. The
receiving device's official Component Updater prepares the playback component
in the app's private profile. One genuine child-process restart may be needed.

ECS/Electron's MIT license and complete Chromium third-party notices remain
in `opt/electron/LICENSE` and `opt/electron/LICENSES.chromium.html`. The AppImage
runtime's source and its pinned libfuse/squashfuse sources accompany the binary
as `-runtime-sources.tar.xz`. Source URLs and SHA-256 values are recorded in
`packaging/tooling.json`.

ECS source/build information:
https://github.com/castlabs/electron-releases/tree/v44.10.1%2Bwvcus
Electron upstream sources: https://github.com/electron/electron . Their build
instructions identify the matching Chromium, FFmpeg and other dependencies.

The host supplies graphics drivers, GTK3, NSS/NSPR, GBM, X11/Wayland, audio and
D-Bus libraries. This package does not replace glibc, Mesa, libstdc++ or system
graphics libraries. Source-host account linking and one 720p playback session
were confirmed on Linux; this does not establish Steam Deck compatibility,
the complete catalog, persistent licenses, every DRM profile or 4K.

Use `--appimage-extract-and-run` if FUSE is unavailable. `--check` validates
packaged host resources without a window, component installation, profile or
network; it is not a graphical-startup or playback test. Startup failures are
written to the private `$XDG_STATE_HOME/disneyplus-tv-linux/startup.log`.

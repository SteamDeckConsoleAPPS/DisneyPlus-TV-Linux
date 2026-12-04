# Disney+ TV for Linux

The original Disney+ television interface, dynamically served in an independent Linux host.

**Working playback preview.** Sign-in, profiles and catalogue navigation work in the tested Linux integration. *Deadpool & Wolverine* played with picture and sound; the measured stream adapted up to **1280×720**. **1080p and 4K are not confirmed.**

[Ελληνικά](README.el.md) · [All apps](https://github.com/SteamDeckConsoleAPPS) · [Releases](https://github.com/SteamDeckConsoleAPPS/DisneyPlus-TV-Linux/releases)

<!-- release-status:start -->
**AppImage:** [Download 0.1.0-preview.2](https://github.com/SteamDeckConsoleAPPS/DisneyPlus-TV-Linux/releases/tag/v0.1.0-preview.2) for Linux x86_64. The release includes the image, build information, runtime-source notices and SHA-256 checksums. Package checks passed; physical Steam Deck playback remains a separate test.
<!-- release-status:end -->

## Features

- Original service-supplied TV screens, profiles, catalogue and artwork.
- Native content-security runtime with normal playback-component preparation.
- The AAC compatibility adapter used by the tested playback integration.
- Proportional TV layout, resizable window and F11 fullscreen.
- Private local session; no shipped account or copied TV certification.

## Screenshots

<table>
<tr><td width="50%"><img src="docs/screenshots/disney-tv-welcome.png" alt="Original Disney+ TV welcome." width="480" /><br />Original Disney+ TV welcome.</td><td width="50%"><img src="docs/screenshots/disney-tv-home.png" alt="Original signed-in Disney+ TV Home." width="480" /><br />Original signed-in Disney+ TV Home.</td></tr>
<tr><td width="50%"><img src="docs/screenshots/disney-tv-playback.png" alt="Actual video frame from the AAC-compatible playback trial." width="480" /><br />Actual video frame from the AAC-compatible playback trial.</td></tr>
</table>

## Try on Steam Deck / Linux

Download the AppImage preview when listed in Releases, make it executable and open it once in Desktop Mode. Add it to Steam as a native Linux non-Steam game, **without Proton**. Use the provider's ordinary sign-in screens. First setup needs internet access; some playback runtimes request one restart.

If FUSE is unavailable, `--appimage-extract-and-run` is the fallback for supporting AppImages. Keep sandboxing enabled. Each app, build and handheld needs its own physical-device test; a development-PC playback result is a separate milestone.

## Controls

D-pad / left stick → arrows · A → Enter · B → Back where supported · F11 → fullscreen. Physical-controller behavior remains app/build dependent.

## Validation and limits

Maximizing, F11 fullscreen and returning to the maximized window were confirmed in the development host. UI dimensions are separate from decoded video resolution. The complete catalogue, every subtitle/audio configuration and physical Steam Deck operation remain unverified. Service-side UI rollouts can change independently of this host.

[Playback](docs/PLAYBACK.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [Roadmap](docs/ROADMAP.md)

<details>
<summary>Source development</summary>

```sh
npm ci
npm test
npm run check
npm start
npm run build:appimage
```

The published source now includes the playback runtime, AAC compatibility adapter and proportional window layout used by the working integration. The adapter activates only for the measured runtime and codec build. Source and packaging checks pass; a fresh installation and physical Steam Deck playback still require testing.

</details>

## Credits and license

The host code is [MIT licensed](LICENSE) and uses [Electron](https://www.electronjs.org/). Disney+, its interface and artwork belong to their respective rightsholders. This is an independent interoperability project, unaffiliated with Disney.

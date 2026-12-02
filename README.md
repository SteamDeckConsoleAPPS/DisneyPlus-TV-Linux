# Disney+ TV for Linux

A small Linux host for the original, dynamically served Disney+ TV interface. Built for a television-style experience on Linux, with Steam Deck support under development.

[Ελληνικά](README.el.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [Roadmap](docs/ROADMAP.md)

![Original Disney+ TV welcome screen observed on Linux](docs/screenshots/disney-tv-welcome.png)

*Actual Linux prototype capture, 2 December 2026, 1280 × 720. The screenshot contains the provider’s welcome screen, without a signed-in account.*

## Current preview

Version **0.1.0-preview.1** provides the source of the Linux host and its compatibility layer. The original welcome screen has loaded in a controlled Linux trial using Electron 44.8.0. **Sign-in and protected video playback have not been verified.** This is an experimental preview, with no Disney+ AppImage release yet.

| Area | Status |
| --- | --- |
| Original TV welcome interface | Observed on Linux |
| Dynamic frontend | Loaded from Disney’s official CDN |
| Local host and platform shim | Own source; nine offline checks passing |
| Sign-in, profiles and video | Not tested |
| Widevine/CDM and output quality | Pending integration and playback validation |
| SteamOS / physical Steam Deck controls | Not tested |

## Run from source

Requires Linux x86_64, Node.js 22 or newer, npm, a graphical session, and the desktop libraries required by Electron. Chromium sandbox support must be available.

```sh
npm ci
npm test
npm run check
npm start
```

For fullscreen:

```sh
npm start -- --fullscreen
```

`npm run check` checks local resources without opening a browser, reading account state or contacting a service. Electron is pinned to **44.8.0**, matching the welcome-screen trial; that does not establish protected-media support.

## Interface and controls

The provider supplies the interface, artwork and server-side rollout. The project does not ship a copied frontend or hardcoded catalogue. Updates to the remote UI may appear automatically, subject to Disney’s rollout and continued host compatibility.

Mouse, touch and keyboard events are passed to the original interface. **F11** toggles host fullscreen. An experimental standard-gamepad translator maps the D-pad/left stick to arrows, A to Enter and B to the TV Back key. It has been exercised with simulated input; physical controller navigation inside Disney+ remains unverified.

The host fits a logical 1280 × 720 interface into the window without cropping, including letterboxing for a 1280 × 800 display.

## Local data and boundaries

State is kept privately under `$XDG_CONFIG_HOME/disneyplus-tv-linux`, or `~/.config/disneyplus-tv-linux`. A fresh local installation identifier is used; the bridge reports Linux and explicitly marks the viewport as logical. It does not claim LG hardware, certification, HDR or DRM capability.

The repository contains our host, compatibility code, tests and a generic welcome screenshot. Original IPKs, proprietary frontend files, LG libraries, credentials, cookies and private diagnostics are excluded. The host keeps Chromium’s sandbox, context isolation and web security enabled, and blocks external popups and downloads.

## Credits and license

The host code is [MIT licensed](LICENSE). It uses [Electron](https://www.electronjs.org/). Disney+, its original interface and the artwork in the screenshot belong to their respective rightsholders and are not covered by the host’s MIT license. This is an independent project, unaffiliated with Disney.

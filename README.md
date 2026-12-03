# Disney+ TV for Linux

The original, dynamically served Disney+ television interface on Linux, with a desktop host and a Steam Deck development target.

**Development playback now works:** sign-in, profiles and catalogue navigation have been exercised, and **Deadpool & Wolverine** has played with picture and sound. The measured stream adapted from 854 × 480 to 1280 × 720. **1080p and 4K have not been confirmed.**

The published **0.1.0-preview.1 source entry remains the welcome-screen host**, pinned to Electron 44.8.0. The checked playback candidate uses a separate content-security runtime and AAC compatibility correction; portable playback integration and an AppImage are the next steps. Running `npm start` currently starts the public welcome host.

[Ελληνικά](README.el.md) · [Playback findings](docs/PLAYBACK.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [Roadmap](docs/ROADMAP.md)

![Original Disney+ TV welcome screen observed on Linux](docs/screenshots/disney-tv-welcome.png)

*Actual Linux prototype capture, 2 December 2026, 1280 × 720. This is the original guest welcome screen.*

## Progress

| Area | Verified state |
| --- | --- |
| Original TV interface | Dynamically loaded from Disney’s service |
| Sign-in, profiles and catalogue | Working in the development playback candidate |
| Named playback test | Deadpool & Wolverine — user confirmed picture and sound |
| Video quality | 854 × 480 → 1280 × 720 observed; no confirmed 1080p or 4K |
| Codec correction | Runtime-gated AAC selection, with actual AVC/AAC buffers and successful Widevine setup |
| Published source entry | Welcome host; portable playback integration pending |
| Fullscreen/resize update | 38 checks passing; maximize, F11 and return to maximized window confirmed |
| Physical Steam Deck / AppImage | Pending |

The user also reported other titles playing. The catalogue has not been tested title by title, and the named confirmation above is the recorded playback checkpoint. See the [sanitized research record](research/playback-2026-12-03.json).

## Run the public source

Requires Linux x86_64, Node.js 22 or newer, npm, a graphical session, Electron’s desktop libraries and working Chromium sandbox support.

```sh
npm ci
npm test
npm run check
npm start
npm start -- --fullscreen
```

These commands run the **welcome host**. `npm run check` checks local resources without opening a browser, contacting the service or reading account state; its result does not validate protected playback.

The published [AAC adapter](research/audio/audio-compat.cjs) is a research component and is not yet wired into this source entry. Its focused checks run separately:

```sh
node --test research/audio/audio-compat.test.cjs
```

## Interface and controls

Disney supplies the original interface, artwork and server-side rollout. The project does not bundle a copied frontend or hardcoded catalogue. Remote UI updates can appear dynamically, subject to Disney’s rollout and continued host compatibility.

The public host passes mouse, touch and keyboard events to the TV interface. **F11** toggles fullscreen. Experimental standard-gamepad input maps D-pad/left stick to arrows, A to Enter and B to the TV Back key. Simulated-input checks pass; physical controller navigation inside Disney+ remains unverified.

A logical 1280 × 720 interface scales within the desktop window, including letterboxing on a 1280 × 800 display. The updated development host has now passed a live user check of maximizing, F11 fullscreen and returning to the maximized window. Its measured 1920 × 1080 fullscreen layout describes the interface; decoded video resolution remains separately measured at up to 1280 × 720.

## Local data

The public host stores its own state under `$XDG_CONFIG_HOME/disneyplus-tv-linux`, or `~/.config/disneyplus-tv-linux`. Sandbox, context isolation and web security remain enabled. The compatibility layer reports Linux and a logical UI viewport; it does not manufacture TV hardware, certification, HDR or DRM capabilities.

This repository includes our host, compatibility research, tests and selected screenshots. Account sessions, cookies, credentials, private diagnostics, proprietary frontend files and original TV packages are excluded.

<!-- screenshots:start -->

## Screenshots

<table>
<tr><td width="50%"><img src="docs/screenshots/disney-tv-welcome.png" alt="Original Disney+ TV welcome screen." width="480" /><br />Original Disney+ TV welcome screen.</td><td width="50%"><img src="docs/screenshots/disney-tv-home.png" alt="Original signed-in Disney+ TV home." width="480" /><br />Original signed-in Disney+ TV home.</td></tr>
<tr><td width="50%"><img src="docs/screenshots/disney-tv-playback.png" alt="Actual video frame from the AAC-compatible playback trial." width="480" /><br />Actual video frame from the AAC-compatible playback trial.</td></tr>
</table>

<!-- screenshots:end -->

## Credits and license

The host code is [MIT licensed](LICENSE) and uses [Electron](https://www.electronjs.org/). Disney+, its interface and artwork belong to their respective rightsholders. This is an independent interoperability project, unaffiliated with Disney.

# Playback checkpoint — 3 December 2026

The Linux development candidate has completed sign-in, profile selection, catalogue navigation and a protected playback test. The user explicitly confirmed picture and sound for **Deadpool & Wolverine**. Additional titles were reported working, without an exhaustive catalogue test.

This checkpoint describes the checked development candidate. The published package entry remains **0.1.0-preview.1**, the Electron 44.8.0 welcome-screen host. Portable playback integration and AppImage packaging are still pending.

## What the measurements establish

| Observation | Result |
| --- | --- |
| Playback runtime | Electron for Content Security 44.10.1+wvcus |
| Actual SourceBuffer codecs | AVC video and AAC audio |
| AAC compatibility hook | Applied during the provider playback-session setup |
| Widevine setup | Access, key-system creation and attachment succeeded |
| Observed video dimensions | 854 × 480, adapting to 1280 × 720 |
| Recorded media errors in this checkpoint | None |
| User confirmation | Picture and sound for Deadpool & Wolverine |

No Disney+ video at 1920 × 1080 or 4K has been confirmed. A 1280 × 720 logical interface or screenshot does not establish the decoded video resolution. The observations above come from the player, with the named-title confirmation supplied by the user.

The [sanitized playback record](../research/playback-2026-12-03.json) retains runtime identity, codec results, measured dimensions, adapter hashes and limitations. It contains no account session, license payload or media file.

## Why AAC was needed

Some titles failed before decoding video. A separate local test using generated, unencrypted audio fixtures showed a mismatch in the measured runtime: AAC played, while EAC3 failed with `UNSUPPORTED_CODEC`. Browser capability probes and MSE acceptance alone had advertised support and therefore were insufficient evidence of an actual decoder.

The correction selects `AAC_STEREO` through the original provider’s playback-session audio preferences. It preserves the original video, DRM and network options. Its activation is restricted to the measured Linux runtime, decoder identity and retained codec-proof identity; a future runtime needs its own validation.

The published [audio adapter](../research/audio/audio-compat.cjs) and its [focused tests](../research/audio/audio-compat.test.cjs) are reusable research source. They are not yet integrated into the public `npm start` entry.

## Validation scopes

| Check set | Result | Scope |
| --- | --- | --- |
| Public welcome-host tests | 9 passing | Host resources, policies and compatibility behavior |
| Published audio-adapter tests | 9 passing | Hook behavior, option preservation and bounded diagnostics |
| Development playback candidate | 28 passing | Audio gate, telemetry and associated compatibility logic |
| Fullscreen/resize candidate | 38 passing | Maximize, F11 and return to maximized window confirmed by the user |

```sh
npm test
npm run check
node --test research/audio/audio-compat.test.cjs
```

The headless source check inspects local resource availability and explicitly reports that protected playback is not verified for that entry. It does not open the service or inspect account data. Offline checks supplement the recorded live trial; they do not establish stable release readiness.

## Window layout verified separately

The updated development host has passed the live maximize/F11 test with the original profile preserved. The runtime recorded these stable layouts:

| State | Window content | Remote view | Zoom |
| --- | --- | --- | --- |
| Maximized | 1920 × 1048 | 1863 × 1048, centered horizontally | 1.45546875 |
| F11 fullscreen | 1920 × 1080 | 1920 × 1080 | 1.5 |
| Return from fullscreen | Maximized layout restored | 1863 × 1048 | 1.45546875 |

These are interface dimensions, not decoded video dimensions. This window verification does not add a 1080p or 4K playback result. The public welcome-only source entry is unchanged.

## Next steps

- Integrate the checked runtime, official component readiness and AAC adapter into a portable public playback launcher.
- Carry the verified fullscreen/resize behavior into the portable playback integration and test further display sizes.
- Exercise audio/subtitle selection, seeking, resume and further titles.
- Test physical Steam Deck navigation and playback, then package an AppImage with its own validation record.

The original TV interface remains remotely supplied. UI changes can arrive through the provider’s rollout; compatibility changes may still require a host update.

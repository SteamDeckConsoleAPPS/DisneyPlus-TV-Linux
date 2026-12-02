# Validation

## Observed Linux prototype

On 2 December 2026, the original remote Disney+ TV welcome screen rendered in Electron 44.8.0 on Linux at a logical 1280 × 720 viewport. The screenshot in this repository is a real capture of that prototype. It contains no account, pairing code or playback session.

No login or video was attempted in that welcome-screen trial. The trial does not establish DRM support, playback quality or Steam Deck compatibility. The clean source in this repository derives from the working prototype; its separate offline checks do not replace a fresh end-to-end account test.

## Repeatable offline checks

```sh
npm test
npm run check
```

Nine tests cover service-domain boundaries, unsafe navigation, letterboxing, self-contained preload generation, XDG storage, private persistent identity, unsupported platform-service failures, initially held gamepad controls and the resource-only check.

The tests use temporary local fixtures and simulated controller input. They do not authenticate, access account profiles, request media licenses or play content.

## Next manual validation

1. Open a clean Linux session with the sandbox enabled and confirm the welcome screen.
2. Check keyboard, mouse, touch and real controller navigation independently.
3. Test the service’s normal sign-in flow using the account holder’s own interaction.
4. Identify real EME/CDM capabilities before attempting protected playback.
5. Record a successful playback trial with measured codec/quality and device details before marking media support complete.
6. Repeat on SteamOS in Desktop and Gaming Mode.

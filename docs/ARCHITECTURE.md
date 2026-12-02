# Architecture and investigation notes

The application has three small layers:

1. `src/main.cjs` creates an isolated Electron session, a local black window and the remote TV view. It fits the view to a logical 1280 × 720 surface and keeps normal Linux window controls.
2. `src/platform-shim.cjs` provides bounded compatibility callbacks for the platform interfaces the frontend expects. Device metadata explicitly describes Linux; unsupported native services return failure. It does not implement a DRM provider.
3. The original remote application is selected and served by Disney’s public loader at `https://cd-dmgz.bamgrid.com/bbd/lg_tv_webos/index.html`. Its code and assets are not included here.

`src/storage.cjs` creates owner-private state and a fresh installation UUID. `src/policy.cjs` limits resources and navigation to the observed service domain families. `src/gamepad-input.cjs` translates a small set of standard-controller inputs; it is not a native TV remote service.

## What the investigation established

REA package inventory identified a web application with an `index.html` entrypoint and no Disney ELF or WebAssembly payload in the retained IPK. The application bootstrap leads to the public remote loader, whose rollout logic selects the frontend build independently of the IPK version.

Focused Ghidra findings for the separate LG native libraries clarified their application-code loading contracts. Those ARM libraries are not bundled or loaded by this Linux host. Reading an entitled application bootstrap is separate from acquiring a media license or establishing a working video CDM.

The working Linux prototype required a bounded platform facade and a valid `deviceResolution` response. Providing the explicitly logical UI resolution allowed the welcome screen to appear. This is startup evidence, not proof of account or playback compatibility.

## Explicit boundaries

- No LG hardware identity, media credentials, CDM or service keys are supplied by the shim.
- Browser sandboxing, context isolation, HTTPS verification and web security stay enabled.
- The application has no host command-execution or filesystem-export bridge exposed to remote pages.
- No account contents, request bodies, raw URLs or console messages are written to diagnostic logs.
- Sign-in may require additional observed service origins or platform work. The current allowlist is not a promise that every account flow works.
- Stock Electron is not assumed to provide a usable Widevine implementation. Media integration and service authorization need separate validation.

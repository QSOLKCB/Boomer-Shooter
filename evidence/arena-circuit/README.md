# Arena Circuit verification

Gameplay source `7c670b42ef5170f89f495a316a72e8488b75ad53` on base `a47610d01e36d999af5a7af6b0ed4cdfead66015`. Screenshots are direct captures of the packaged WebGL game. Pinned engine and armour derivative unchanged.

[Ion Cathedral menu](ion-menu.jpg) · [Ion launch](ion-flight.jpg) · [Solar Divide menu](solar-menu.jpg) · [Solar play](solar-play.jpg)

## Six default-seed matches

Run `node scripts/circuit-matches.mjs` to reproduce [the records](matches.json) on Node 24.24.0. Each human slot sent only neutral commands. All matches used Normal, Arena movement, 10 frags and 18,000 ticks. The CPU frag column excludes player deaths and self-eliminations. These samples measure activity and termination. They cannot establish difficulty for a human player.

| Map | Rivals | Game seconds | Winner | End | Launches | Haste claims | CPU vs CPU frags |
| --- | ---: | ---: | --- | --- | ---: | ---: | ---: |
| Ion | 1 | 300 | Kiln | Time | 14 | 8 | 0 |
| Ion | 2 | 123.8 | Vise | Frags | 6 | 4 | 12 |
| Ion | 3 | 93.5 | Kiln | Frags | 7 | 3 | 15 |
| Solar | 1 | 300 | Kiln | Time | 10 | 9 | 0 |
| Solar | 2 | 156.6 | Vise | Frags | 7 | 4 | 14 |
| Solar | 3 | 103.7 | Vise | Frags | 8 | 6 | 14 |

The Solar three-rival run at `b01303dc45fa76015f3b07b667e1001ce5057d5e` exposed repeated cover renewal. Injured bots would abandon their routes to health before reaching it. The same run went from three CPU frags in five minutes to fourteen in 6,220 ticks after adding a three-second break between retreats and refreshing the route when resuming a supply run. Bots use the ground navigation grid and explicit launch triggers. They can drop off decks and use the pads. They have no general multi-floor route planner.

## Checks and limits

- [Node](node.log) ran `node --test tests/*.test.mjs` with 45 passes. The original 4,220-tick Node replay also verified with `node scripts/verify-replay.mjs evidence/bs-001/node-reference-replay.json`.
- [Packaged Chromium 141](circuit.json) ran `scripts/browser.py --suite circuit` using Playwright and Linux ANGLE SwiftShader. Inputs covered a real launch and Haste claim, held jump, wheel selection, Tab, pause, fresh match, all roster sizes and replay re-execution. We disabled networking after boot. Eleven map changes kept seven live buffers and one program. The browser recorded zero external requests, HTTP errors, page errors or console errors.
- [Foundry interactions](pit-interactions.json) ran on the earlier `8eb173cb6b42b7c136d31ab49a26c5e53a1200e5` gameplay commit. This probe included capture, blur, audio and WebGL failure handling, repeated restarts and cleanup. Subsequent gameplay changes affected the new arenas and version 3 AI.
- Bun 1.3.5 ran `bun test --timeout 120000 tests/*.test.mjs`. All ten Circuit tests passed. Three older checks fail on both the base and this build under Bun. They cover the Storm trajectory digest, archived Node replay and a one-ULP quaternion case. The original Node expectations are intact.
- The older browser tuning check in `--suite all` expected a Chromium 151 replay. Chromium 141 produced a different digest on the base and on the modified game. Direct 4,220-tick re-execution produced the same state hash on both checkouts, `77ed34e9dbd9fb24e6a9a5c1b3f9b77793c7023650c88bd531079cbf21b3cda2`. The combined suite stopped there. Only same-runtime replay matching is supported.
- Native GPU performance, physical input feel, other browsers and owner sign-off remain open.

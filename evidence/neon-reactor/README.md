# Storm Protocol Overdrive and Arena Circuit visuals

Base after PR #10 `0de8a983ef36d0df386774cbe59a9035a285c173`. Gameplay and tests `9ddfe8f7c73184f6156afa139d53560fae5a71ff`. The follow-up commit contains documentation, credits and evidence only. No changes to the VANILLAJS pin, its armour adapter or the deathmatch simulation.

## Playthrough

[Overdrive](overdrive.json) used keyboard entry, held F, an E pulse, wheel scrolling, mouse drags between banks and Space for the two low sweeps. With networking disabled after loading the package, the run reached victory in 1,094 ticks with 48 HP remaining and three hazards cleared. The [saved commands](overdrive-replay.json) verified independently in the same Chromium runtime. Changing the selector to Classic and pressing **Watch replay** still reproduced the Overdrive run.

![Reactor menu](storm-menu.jpg)
![Live spiral volley and radar](storm-spiral.jpg)
![Overdrive victory](storm-victory.jpg)

[Classic](classic.json) covers the original single-core encounter. Checks include a stationary defeat, a dodge, a victory, replay verification, mouse capture rejection, focus loss, context loss and restoration, unavailable WebGL and ten switches between the two games.

[Arena Circuit](circuit.json) covers all three layouts, rivals, launch and landing, jumping, wheel selection, scoreboard, restart and replay verification. Eleven offline map changes retained seven buffers and one program.

![Ion Cathedral with procedural map previews](ion-menu.jpg)
![Solar Divide](solar-play.jpg)
![Foundry Pit](foundry-play.jpg)

## Checks

- [Node 24.24.0](node.log) ran all 51 tests. The [archived 4,220-tick reference](reference.json) verified.
- [Bun 1.3.5](bun.log) ran the 16 Circuit, controls and Overdrive tests. The new tests use the 60 Hz simulation at 30, 60 and 120 Hz render schedules. A fixed operator that only tracks targets loses. Jumping wins, and the pulse preserves more HP.
- [Fallback check](fallback.json) used a browser test override that returned null for the OES_standard_derivatives extension before page load. Both games advanced offline past the start with one WebGL program, the original materials and no recorded errors.
- [Load fixture](load.json) exercises the reactor renderer with 64, 128 and 256 occupied slots. Extra emissions during this artificial full-field test are deliberately rejected. The separate seven-pattern test checks normal emissions with no rejections.

Reproduce from the repository root with Python Playwright and a Chromium executable in `CHROMIUM`. The browser scripts package the game into a temporary directory and serve the local `/Boomer-Shooter/` subpath.

```sh
node --test tests/*.test.mjs
node scripts/verify-replay.mjs evidence/bs-001/node-reference-replay.json
bun test --timeout 120000 tests/circuit.test.mjs tests/controls.test.mjs tests/overdrive.test.mjs
python3 scripts/browser.py --chromium "$CHROMIUM" --suite circuit --out /tmp/circuit
python3 scripts/storm_browser.py --chromium "$CHROMIUM" --suite overdrive --out /tmp/overdrive
python3 scripts/storm_browser.py --chromium "$CHROMIUM" --suite play --out /tmp/classic
python3 scripts/storm_browser.py --chromium "$CHROMIUM" --suite load --out /tmp/load
(cd evidence/neon-reactor && sha256sum -c SHA256SUMS)
```

## Limits

Chromium 141.0.7390.0 on Linux with Playwright 1.62.0 and Vulkan SwiftShader. Overdrive used a 960 × 600 viewport at 70% gameplay resolution. Arena Circuit used 1100 × 680 at native scale. These are automated browser inputs and direct screenshots. Timing samples share a software renderer with other tests. Physical GPU performance, manual feel, audio quality and other browsers remain untested.

Replays are scoped to the producing runtime. This review uses the targeted Bun and browser commands above. The [previous verification record](../arena-circuit/README.md) describes three older Bun differences and a Chromium 151 reference mismatch in the combined browser suite.

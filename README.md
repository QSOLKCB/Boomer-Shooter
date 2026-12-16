# BOOMER-SHOOTER — ARENA CIRCUIT

**ONE OPERATOR. THREE ARENAS. UP TO THREE RIVALS.**

An original, fast, offline-first industrial arena FPS built with [QSOLKCB/VANILLAJS v3.2.0](https://github.com/QSOLKCB/VANILLAJS/releases/tag/v3.2.0). Play against **Kiln**, **Vise** and **Flux** in a real free-for-all: the machines hunt, fight and eliminate *one another*, not just you.

[**Play the game**](https://qsolkcb.github.io/Boomer-Shooter/) · [Release notes — proposed v0.1.0](RELEASE_NOTES_v0.1.0.md) · [Development roadmap](ROADMAP.md) · [Verification evidence](evidence/bs-002/README.md)

![Ion Cathedral with its central skybridge, launch pad and elevated Haste pickup](evidence/neon-reactor/ion-menu.jpg)

## Arena Circuit

Choose a map on the title screen. The previews show the actual map layout with your starting point in white and launch pads in cyan. After loading, you can switch between the three deathmatch maps offline. Selecting another map during a pause ends the current match. Save the replay first if you want to keep it.

| Arena | Route to try |
| --- | --- |
| **Ion Cathedral** | Run straight ahead onto the cyan arrows. Coast to the skybridge and grab the gold Haste pickup. The opposite pad feeds the same bridge. |
| **Solar Divide** | Take the stairs or a diagonal launch to either side rail. Drop below the deck to break line of sight. |
| **The Foundry Pit** | Fight for armour on the casting floor and west gantry. The original Arcade preset remains the default here. |

**Arena movement** starts at 12 m/s at full run. Hold Space to chain jumps. Turn as you strafe in midair to carry speed through a corner. The horizontal speed limit is 18 m/s. Haste boosts running and sprinting speed by 25% for 12 seconds, expires on respawn and returns to its pedestal after 30 seconds. Rivals use the same pads and can claim it first.

Use **Options → Rivals** for a duel against Kiln, a three-way match with Kiln and Vise, or the full field including Flux. Open **Storm Protocol** separately for the boss encounter.

![Solar Divide during play](evidence/neon-reactor/solar-play.jpg)

The new lighting pass adds panel seams, rivets, reflected colour and pools of light. It falls back to the original renderer when the browser lacks the required WebGL features. The bottom strip shows the ammunition in each slot and highlights your selection.

[Current browser captures and checks](evidence/neon-reactor/README.md) · [Original Circuit match results](evidence/arena-circuit/README.md)

> Arena Circuit is a BS-003 review build. GitHub Pages follows the deployed main branch. For this build, run the checkout locally using the instructions below.

## Play now

**Browser:** [qsolkcb.github.io/Boomer-Shooter/](https://qsolkcb.github.io/Boomer-Shooter/)

Select **Enter arena** or **Enter the pit** to request mouse capture in the same click that starts the match. The arena, bots and clock remain frozen while capture is pending; the entry click cannot accidentally fire a shot. If your browser declines pointer lock, try the arena again or choose **Play without capture** for drag/arrow-key aiming. Keyboard activation of the entry button works without mouse capture.

The default match is **one human versus three CPU rivals**, first to **10 frags** or the highest score after **five minutes**. Every combatant can win. Self-eliminations give no frag; ties use fewer deaths and then a stable ID.

| Machine | Style | Weapon |
| --- | --- | --- |
| **Kiln** | Aggressive, closes distance | **Arc Repeater** — automatic |
| **Vise** | Uses cover and precise sightlines | **Rivet Rifle** — precision hitscan |
| **Flux** | Mobile patrol and area pressure | **Slag Launcher** — travelling explosive shot |

The Foundry Pit has a central casting floor, cover, a west gantry and contested health, armour and ammunition supplies. The Slag Launcher can inflict self-damage. A frag feed, live scoreboard, incoming-damage indicator and match results show the consequences of actual combat events.

## Controls

| Input | Action |
| --- | --- |
| **W A S D** / **Shift** | Move and strafe / sprint |
| **Mouse** or **arrow keys** | Look; drag to look in uncaptured mode |
| **Left click** / **F** | Fire (tap rifle/launcher; hold repeater) |
| **Right click** / **Q** | Hold sights for narrower FOV and finer aim |
| **Space** | Jump. Hold for auto-hop in Arena. Arcade buffers a single press. |
| **R** | Reload. Arena also reloads a dry magazine when reserve ammo is available. |
| **1 / 2 / 3** or **wheel** | Rivet Rifle / Arc Repeater / Slag Launcher |
| **Tab** | Hold live scoreboard |
| **P / Escape** | Pause; Escape releases mouse capture |
| **Rematch** | Begin a fresh match |

**Options** offers **Arena, Arcade or Classic** movement, **Easy/Normal/Hard** CPU opponents, mouse sensitivity/invert Y, native or 70% render scale, adjustable frag and time limits and opt-in procedural audio. The sound starts muted. Health pads recharge after **9 seconds** and ammo after **6 seconds** of simulation time. Pads do not refill ammunition that is already full.

## Run locally — no npm installation

With Python 3 and a modern WebGL-capable browser:

```sh
git clone https://github.com/QSOLKCB/Boomer-Shooter.git
cd Boomer-Shooter
python3 -m http.server 8000 --bind 127.0.0.1
```

Open **http://127.0.0.1:8000/**. The browser game uses native ES modules and locally packaged assets. A network connection is not required after cloning, but the local HTTP server **must remain running for cold starts and reloads**. Opening `index.html` directly with `file://` is not supported. The project does **not** install a service worker, and a fresh browser load is not available without an HTTP origin.

## Real engine integration

The project vendors the bounded public-module closure from **VANILLAJS v3.2.0 — SEDIMENT & SIGNAL** at immutable commit:

```text
7a3a5a3ec49aed5b7063a05614951e69bb257da6
```

The engine provides the character controller, fixed time, input, collision, projectiles, Combat3D damage/attribution, weapon feel, navigation primitives and WebGL1 rendering. The *game* owns its arena, CPU decision-making, match rules, presentation, UI and replay format. Original procedural graphics and locally generated audio do not depend on a remote asset service.

The only approved consumer derivative is the documented **Combat3D armour pickup** extension. See [engine integration](docs/ENGINE_INTEGRATION.md) and the [per-file vendoring manifest](vendor/vanillajs/manifest.json). Do not silently upgrade to VANILLAJS `main` or treat demo code as a public API.

Gameplay advances at **60 authoritative simulation ticks per second** with a five-step catch-up cap. Render frames, visual effects and audio do not define combat outcomes. The recorded replay format binds the accepted commands, seed, movement and difficulty rules to the match state. Format 3 records roster size and covers launches and Haste. The verifier selects local maps by SHA-256 and retains version 1 and 2 support. Same-runtime verification is supported; the archived Node and Chromium Float64 hashes are **not** cross-runtime identical.

From pause or results, choose **Save command replay**. To verify it, use **Options → Verify saved replay** in the **same browser environment** that produced the tape.

## Test and package

Node is used for developer verification, **not** as a browser runtime dependency:

```sh
node --test tests/*.test.mjs
bun test --timeout 120000 tests/circuit.test.mjs tests/controls.test.mjs tests/overdrive.test.mjs
node scripts/circuit-matches.mjs
node scripts/verify-replay.mjs evidence/bs-001/node-reference-replay.json
(cd evidence/bs-002 && sha256sum -c SHA256SUMS)
```

To package into a fresh, empty directory:

```sh
python3 scripts/package_pages.py /tmp/foundry-site
python3 -m http.server 8001 --bind 127.0.0.1 --directory /tmp/foundry-site
```

For **actual Chromium interaction and replay evidence**, install Python Playwright separately (testing only), provide a Chromium binary and run:

```sh
python3 scripts/browser.py --chromium /path/to/chromium --suite circuit --out /tmp/circuit-evidence
python3 scripts/storm_browser.py --chromium /path/to/chromium --suite overdrive --out /tmp/overdrive-evidence
python3 scripts/storm_browser.py --chromium /path/to/chromium --suite play --out /tmp/classic-evidence
python3 scripts/browser.py --chromium /path/to/chromium --suite interactions --out /tmp/foundry-evidence
```

The [Pages workflow](.github/workflows/pages.yml) runs the consumer tests and packages the complete static runtime. Deployment is restricted to reviewed `main`; the merge of BS-002 has a [successful Pages workflow](https://github.com/QSOLKCB/Boomer-Shooter/actions/runs/45036209648).

## Performance: measured, not assumed

The [BS-002 evidence record](evidence/bs-002/README.md) documents a **1920×1080** browser drawing buffer using **Chrome Headless Shell 151 / ANGLE Vulkan SwiftShader (software rendering)**, as well as a played deathmatch, actual bot-versus-bot frags and verified replays. In that software reference, BS-002 Arcade recorded **p50/p95 render callback intervals of 100.1/250.0 ms** and **p50/p95 individual simulation steps of 1.0/5.4 ms**.

Those numbers describe **that measured hosted run only**. They are *not* native GPU timing, a proven speedup over BS-001 or evidence of 1080p/60 FPS on physical hardware. The CPU and software renderer were shared, and the comparison rulesets behaved differently. See the [raw frame and tick samples](evidence/bs-002/README.md#1080p-reference).

The recorded BS-002 execution passed **28 consumer tests** on Node 24.22.3, verified browser replay in the producing Chromium environment, and exercised repeated match teardown. Manual mouse-feel/audio assessment, native GPU testing, other browser families and an eight-bot stress ladder remain open.

## Storm Protocol — Overdrive

Choose **Storm Protocol · Bullet hell** from the arena menu, or open `storm.html` on the same local HTTP server.

![The Cathedral Engine with three reactor banks](evidence/neon-reactor/storm-menu.jpg)

**Overdrive** starts with the centre core. Break it, turn left during the one-second changeover, then switch to the right for the final bank. Each core has 120 HP. Breaking a bank clears the court and restores up to 10 HP. You start with 100 HP and have five minutes.

Watch the overhead display for incoming rows and openings. The gold bar marks the active core. Press **E** to clear hazards within the five-metre ring around you. The pulse takes seven seconds to recharge. **Q** and right click also trigger it. Release and press again for the next pulse.

**Classic** keeps the original 240 HP central target and five attacks. Select it before starting a run. The two variants store separate best victory times locally.

| Attack | How to read it |
| --- | --- |
| Clockwork fan | The dotted floor line marks the sampled aim. Move sideways after the aim locks. |
| Concentric rings | Look between the bright cyan heads for the gaps in successive rings. |
| Rotating spiral | Follow an opening between the rotating violet streams. |
| Split gate | Floor strips mark the opening in the next amber curtain. The second row shifts the opening. |
| Forge sweep | Jump the low cyan wall as it approaches. |
| Cross current · Overdrive | Watch both sides for alternating pink fans. Strafe into a gap before the next fan crosses. |
| Twin surge · Overdrive | Jump the first green wall, land and watch for the second jump cue. |

![A spiral volley seen from the left core with the live overhead view](evidence/neon-reactor/storm-spiral.jpg)

Use WASD / Shift to move, mouse or arrows to aim, Space to jump and left click or F to fire the Arc Driver. R reloads early. Holding fire on an empty magazine reloads automatically. P or Escape pauses. Mouse entry waits for capture. **Play without capture** enables drag or arrow-key aiming and F to fire. Reactor audio is opt-in.

After victory or defeat, choose **Watch replay** for an immediate re-run of the accepted commands, **Save replay** for the versioned JSON, or **Restart encounter**. The replay selects its original encounter even if you switch the menu setting. Classic uses v1 and Overdrive uses v2. Verify in the same runtime that recorded the run. Victory rank counts damaging hits. A clean run earns S, one to three hits earn A, four or five earn B and six or more earn C.

[Overdrive playthrough and replay](evidence/neon-reactor/README.md)

### Original encounter records

[Design](docs/BULLET_HELL_001.md) · [Numerical verification](evidence/bh-001a/README.md) · [Browser screenshots, replays and performance samples](evidence/bh-001b/README.md) · [VANILLAJS #151 packing comparison](evidence/render-packing-001/README.md)

## Documentation and next work

| Document | Purpose |
| --- | --- |
| [Roadmap](ROADMAP.md) | BS-000 through BS-006, including the BS-003 arena expansion candidate |
| [AGENTS.md](AGENTS.md) | Repo policy, pinned APIs and review gates |
| [Game design](docs/GAME_DESIGN.md) | Arena, weapons, bot personalities, match rules |
| [BS-002 engineering notes](docs/BS_002.md) | Arcade handling, capture gate, impacts, bot skill, supply tuning |
| [Acceptance](docs/ACCEPTANCE.md) / [Performance](docs/PERFORMANCE.md) | Behavioral gates and measurement rules |
| [BS-001 evidence](evidence/bs-001/README.md) / [BS-002 evidence](evidence/bs-002/README.md) | Reproduction logs, screenshots, match receipts and hardware caveats |
| [Original ChatGPT Work handoff](docs/WORK_HANDOFF.md) | Historical implementation brief |
| [Credits](CREDITS.md) / [Provenance](docs/PROVENANCE.md) | Original game content and upstream licensing |

**QSOL-IMC — THIS IS NOT A PRODUCT. THIS IS INDEPENDENCE.**

Apache-2.0. Original game content and included source are covered by the repository licence; vendored VANILLAJS licence and notices remain in `vendor/vanillajs/`.

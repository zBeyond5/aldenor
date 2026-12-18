# Game Development

Build, port and debug games, and play the build before it ships. This skill is the general spine; project-specific craft lives in sibling skills — `canvas_pixel_sprite_craft` for code-drawn pixel sprites and VFX, `cooperative_multiplayer_playability` for online coop, `autonomous_improvement_missions` for scheduled improvement cycles. Read the sibling that matches the work instead of duplicating it here. A sibling named here but not installed is a broken reference: report it, do not improvise its method, and never treat it as permission to change renderer or framework. A project's own rules file (e.g. repo `AGENTS.md`) outranks this skill.

## Start from a playable slice, not a feature list

- Define the smallest loop a player can actually play end to end — move, act, get feedback, reach an outcome — and build that first. A menu, inventory or settings screen in front of an unproven loop is decoration on a guess.
- Name the target device and input before designing controls. A portrait phone game, a desktop keyboard game and a controller game are different designs; judge every screen at the real size and input the player uses.
- Write acceptance criteria as player-visible behavior before building, with the proof shape named: a capture at device scale, a simulation number, a timed run, a reproduced bug now fixed.

## Keep rules deterministic and presentation replaceable

- Separate game rules from rendering. Rules that can run headless — combat math, loot, quests, economy, enemy decisions — belong in a core with seeded randomness, so balance is simulated and bugs are reproduced instead of argued about.
- Advance simulation in fixed steps from an accumulator, clamp frame time so returning from a hidden tab cannot fast-forward the world, and interpolate rendering between steps. Variable dt multiplied into movement fixes speed, not determinism.
- Treat the save format as a contract. Version it, migrate additively, keep old saves loading, and test a legacy save in the new build before shipping a format change.
- Treat browser storage as best-effort, not permanent: writes can throw on quota, the browser can evict the whole origin under pressure, and persistence requests can be refused. Catch save failures, tell the player, and keep an export path for progress that matters; rotating backups inside the same origin do not survive eviction.
- Balance by simulation over thousands of runs, not by feel. Simulation never closes the verdict by itself — feel and readability stay PARTIAL until a human playtest. Check that every player option is worth choosing at least sometimes; an option that is mathematically dominated, like defending against a telegraphed heavy hit when attacking always wins more, is a design bug even when the numbers look reasonable one fight at a time.

## Port and debug against evidence

- When porting, inventory what the original actually does — frame timing, input latency, save behavior, edge cases — before rewriting. Preserve behavior first, improve second, and keep the original runnable as the reference until parity is proven.
- Reproduce a bug in the real game state before fixing it. A contact sheet, unit test or isolated prototype cannot prove the state the player lives in works; in December 2026 monsters animated on a contact sheet and stood frozen in the real battle choice phase.
- Fix the root cause, then check the same cause in sibling systems. A stuck dialogue, a stale snapshot and a vanished quest card can be one bug wearing three costumes.

## Playtest the build before it ships

- Actually run the finished build through real routes before calling it done: start the game, play the loop, reach the new content the way a player reaches it, on the target form factor. Automated tests green is not gameplay; a build nobody played is a hypothesis.
- For multiplayer, play with two real clients against the real server, including disconnect, reconnect and one player idling far from the other. Latency and softlocks only appear under real distance and real timing.
- Protect first-time sessions: a player who already knows the game cannot test onboarding or discoverability. Give goals, not instructions, watch without helping, and treat the stuck moment as the data. One tester's taste is an opinion; the same failure across sessions is a design defect.
- Verify the exact link or artifact the player will open serves the new build, not a preview or a cached old version. A correct fix tested on a stale build reads as a failed fix.
- Report an honest verdict — PASS, PARTIAL or FAIL — naming what was played, what was only simulated or tested, and what still needs a human playtest on a real device. Never declare a game playable, balanced or finished on automation alone when feel, readability or latency is the claim.

## Accessibility is a ship gate, not polish

- Check the basic tier before calling a feature done: remappable or reconfigurable controls, adjustable game speed or timing, clear subtitles/text, and no essential information conveyed by color, sound or precise timing alone. Rarity, danger and objective states need a second channel — shape, icon, label or position.
- Respect reduce-motion and reduce-flashes as behavior changes, not just fewer particles: replace large movement with fades or holds, and never flash more than three times per second above threshold.

## Performance and polish with a budget

- Measure frame rate, build size and per-step network cost before optimizing, and optimize the measured bottleneck. Keep a particle and effects budget that respects reduce-motion and reduce-flashes settings.
- Polish is dose and signature: anticipation before impact, feedback at contact, recovery after. Effects are emitted energy with depth, scaled to the moment, never decoration that hides gameplay information such as health, intention or the objective marker.

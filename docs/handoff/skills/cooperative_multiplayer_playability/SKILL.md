# Cooperative Multiplayer Playability

## Separate automated proof from playability

- Treat green unit tests, smoke tests and a remote contract suite as proof of rules and transport only. In December 2026 a cooperative build passed all three and still failed its first human playtest on movement latency and a shared dialogue softlock.

- Keep the verdict partial until two people play on separate real devices over the real network and call the result fluid. Name what was measured, what was simulated and what only that playtest can prove.

- Measure round trip time, jitter and prediction corrections from the players' devices before choosing new infrastructure. A measurement from a build machine or proxy in another country proves neither the players' latency nor where a Durable Object runs.

- Ship a small in-game latency lab when players report lag, showing round trip percentiles, jitter, edge location and frame rate in a copyable report without credentials. Decide placement hints, a regional backend or peer to peer only from that evidence.

- Do not infer Durable Object placement from a nearby Cloudflare edge location. Location hints are suggestions, and a hint aimed at one region can still allocate the object on another continent.

## Make movement survive jitter

- Start the local hero moving on input and reconcile against the authoritative server. Waiting for server confirmation before the first visual step makes every step cost a full round trip.

- Send gameplay commands over the already open WebSocket instead of parallel HTTP requests. Keep snapshots light during movement and send full state only when something structural changes.

- Give each player an independent revision or sequence for movement. A single global revision lets one player's step invalidate the partner's otherwise valid step.

- Budget movement on the server with a token bucket or equivalent allowance instead of a minimum interval between command arrivals. Jitter compresses arrival times, so an arrival-based rate limit rejects valid steps sent at a legal cadence.

- Retry a step refused only by the movement budget instead of discarding the whole predicted path. Discarding all prediction on one refusal is what players feel as snap-back.

- Size the pending input queue and the number in flight from measured round trip time and step cadence. A fixed small queue starves movement at high latency and a fixed large one hides divergence.

- Simulate jitter, not only steady latency, at several round trip times before claiming a fix. Count rejected valid steps and visible corrections, since a steady latency simulation passes designs that jitter breaks.

- Keep predicted effects reversible. Loot, quest completion, rewards and other irreversible outcomes wait for the server even when movement is predicted.

- Render the partner in the recent past, not at the latest snapshot: buffer timestamped snapshots and interpolate the remote hero between the two that bracket render time, with a buffer delay sized from measured jitter and send interval. Snapping the partner to each arrival reads as trembling and gets misdiagnosed as latency.
- Reconcile by sequence, not by hope: every command carries a per-player sequence number, the server reports the last one processed, and the client drops acknowledged commands, resets to the authoritative state and reapplies the rest. Smooth small corrections over a few frames; teleport only when the divergence is structural.
- Make every retry idempotent: a resent step, quest accept or reward claim carries the same command ID, and the server dedupes within a window and returns the original result. A lost acknowledgement must never apply an action twice.

## Treat the room as a security boundary

- A private room code is a credential: generate it with real entropy, rate-limit join attempts, validate the handshake Origin against an allowlist, and authorize every message from the identity bound at join — never from a player ID inside the message. Cap message size and rate, and schema-validate everything the client sends. Diagnostics and latency reports never include the room code, tokens or save data.
- Declare protocol version and world digest in the handshake and refuse incompatible clients with a clear update message. A stale cached frontend against a new backend is a softlock wearing a network costume.

## Keep shared state from locking the partner

- Store dialogue, menus and prompts per player, never as one global world state. One player talking to a character must leave the partner free to move, and every dialogue needs a visible close action even when it has no choices.

- Audit softlocks with the partner far away, offline, reconnecting and in another region or battle. Cover dialogue, quest accept and delivery, region transitions, battle start and end, and recovery of a campaign saved mid-interaction.

- Make collective quest acceptance a durable proposal the partner can answer from any position. Persist it in the snapshot and across reconnection, keep it visible until answered or expired, and make refusal or expiry non-blocking.

- Check that a quest proposal card cannot vanish on the next snapshot, revision change or rerender before the player answers. A card that appears and disappears reads as a lost quest even when the server state is correct.

- Render the proposal answer outside any mode panel that a layout can hide, and prove computed visibility and clickability in the real portrait interface on both clients. In December 2026 the card existed in the HTML inside an exploration panel that portrait layout set to display none, so the distant partner never saw it while automated checks passed on presence alone.

- Free the proposing player when the proposal is sent instead of leaving them in a choiceless dialogue waiting on the partner. Keep a cancel action reachable, close dialogue locally on tap without waiting for a round trip, and stop a stale snapshot from reopening a dialogue the player already dismissed.

- Reproduce the exact reported geometry before fixing a shared prompt. Put the proposer beside the character and the partner far away in exploration, then repeat with each player in dialogue, menu and battle, and accept and refuse from the distant client through the visible controls only.

- Migrate saved state that references a dialogue or proposal with no valid owner by discarding the stale interaction. Never reopen an ownerless interaction that neither player can close.

- Prove recovery during battle and during a pending quest proposal, not only in exploration. Reconnection that restores position but drops the pending decision is still a softlock.

## Stage and report honestly

- Verify a staging deploy with a health check, a contract run against the real staging URL and two independent clients joining through it. A local emulator run and an HTTP 200 on the frontend do not prove the deployed pair works together.

- Confirm the exact link players open serves a marker from the new frontend build, separately from the backend version. A successful preview deployment on another branch can leave that link on the old frontend while the backend updates, which makes a fixed bug look unfixed in the next playtest.

- State plainly when hibernation, persistence after restart or object placement has no isolated proof. Recovery through the contract suite does not by itself prove any of those three.

- Report root cause, the simulation numbers, the real device numbers and the remaining playtest step as separate facts. Never merge them into a claim that multiplayer is ready or playable.

- Know the hibernation contract before claiming it: accept sockets with `ctx.acceptWebSocket()` or the object stays pinned in memory; in-memory state resets on hibernate, so per-connection state belongs in `serializeAttachment()` (16,384-byte cap) restored in the constructor. Prove wake-from-hibernation with a real idle period, not a contract run.
- Do not expect a South America hint to place the object in South America: Durable Objects do not spawn there today and a `sam` hint lands in a nearby supported region, the hint counts only on the first `get()`, and the object does not move afterwards. Judge placement from device measurements, never from the hint you sent. A regional or paid backend, and peer-to-peer, are proposals for Christyan — never autonomous execution.
- Reconnect with capped exponential backoff plus jitter, heartbeat at the application level because an OPEN socket can be dead, and watch `bufferedAmount`: coalesce replaceable snapshots behind a high-water mark instead of queueing stale movement.

## Available connectors

- [Cloudflare](/opt/hatch/connectors/cloudflare/CONNECTOR.md) for Cloudflare documentation and API resources behind a Workers and Durable Objects backend.

- [GitHub](/opt/hatch/connectors/github/CONNECTOR.md) for publishing the branch and checking CI at the exact commit players will test.

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Websites

- [Cloudflare Durable Objects documentation](https://developers.cloudflare.com/durable-objects/) for placement, hibernation, storage and WebSocket behavior. Verify current limits and hint behavior there before changing infrastructure, and carry only the staging URLs into `browser.browse` when a live check is needed.

- [Gabriel Gambetta client side prediction](https://www.gabrielgambetta.com/client-side-prediction-live-demo.html) for a working model of prediction, reconciliation and entity interpolation. Compare its correction behavior with the game's own simulation rather than copying its constants.

## Alternatives for better results

- Run a disposable diagnostic room or echo endpoint to measure placement and round trip time without touching a real campaign. Experiments on a live save risk the progress players care about.

- Compare a regional authoritative backend or a peer to peer design only after device measurements show the current placement cannot meet the latency target. Each option trades authority, cost and reconnection behavior differently.

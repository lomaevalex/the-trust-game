<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Game logic lives in `src/lib/game.ts` as one engine used by both the server rooms (`src/lib/rooms.server.ts`, in-memory) and client-only training — keeps rules identical in both modes.
- Online play goes through `/api/room` (GET status/full, POST create/join/start/next/skip/finish/fill/report/delete); players poll ~1 s during an active duel because of the 1-second reveal.
- Deploy target is Amvera Node (nitro `node-server`, `npm start`), no external database.
- Final player and host histograms use the same engine-derived global score range and ten bins, so all blocks are comparable.
- Block charts use dedicated theme-aware block color tokens, keeping six series distinct without changing other chart roles.
- Track resolved participant decisions per game in the shared engine for cooperation percentages; exclude house bots and timeout placeholders to match participant scoring.
- Pace bot matches through engine timestamps in both modes; never fast-forward unplayed bot turns at game end, preserving realistic timing.
- Host modes share `HostScreen` with distinct session-key prefixes, so identical gameplay stays in sync without restoring another mode's room.

- Resolve mode-specific schedules and stage rules through `gamesFor` and `stagesFor` in the shared engine; engine deadlines, finalization, rules, and charts must use the same schedule.
- Final standings (winner blocks, tie-aware top-3, craftiest, dense block ranks over non-empty blocks) are computed only in the engine and matched by block id, so host and player screens never disagree.
- Reputation marks use `"s"` for skipped turns (green 0) distinct from mutual-cheat 0 (yellow); `endGame` fills unfinished turns with skips so every player has 10 per game.
- Real players' decisions are logged in `room.log` by the engine and exported via `eventRecord` as one JSONL line per event to `$DATA_DIR` or `/data/strategies.jsonl` (`strategies.server.ts`, dedup by eventId); training sends through a localStorage outbox to `/api/strategies`, download needs the `DATA_EXPORT_KEY` server variable — keeps data across rooms and restarts without a database.

- Keep pilot UI changes theme-scoped: shared score/turn/reveal components serve all modes, while architect vocabulary, quotes, block reveal, timer pulse and host return panel are gated by theme — prevents changes leaking to training or standard online play.
- Reputation views read live marks; fixed match snapshots remain for decision logs — updates both strips without changing recorded partner context.
- «Итоги 2026» (`/itogi/host`, `/itogi/remote`, `/api/event`) is a permanent architects room `ITOGI` flagged `event`, exempt from sweeps; one fixed public key `DKA2026` in `event.server.ts` for both links, the page sends its role as `as` (no secrecy needed, works without env setup); every advance command carries `stepOf(room)` and is ignored on mismatch (`src/lib/event.ts`) — makes double taps from phone and control room move exactly one step.
- Player entry goes only through `joinRoom` in the engine (token restores the session, taken lobby name → `name_taken`, name-only restore after start); UI marks "me" by `PlayerView.id`, never by name — duplicate names once merged two phones into one player.

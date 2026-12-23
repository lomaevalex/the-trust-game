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

> Do not rewrite or delete the rules in this section unless the user asks for it directly.

### Requirements live in docs/
- `docs/` is the source of truth for requirements. Before changing behaviour, read the matching file in `docs/requirements/` and `docs/modes.md`.
- Handle every remark in the same commit as its code:
  1. Requirements: new → new ID `TG-<AREA>-NNN`; changed → edit in place; removed → mark «Отменено в vX.Y»; never reuse an ID; state the modes and «Дано / Когда / Тогда» criteria.
  2. `docs/CHANGELOG.md`: a new version listing the affected requirement IDs.
  3. Tests: engine and API logic → an automated test with the requirement ID in its name; layout and animation → a manual check in `docs/test-plan.md`; update the coverage there.
  4. `docs/qa-brief.md`: when a manual case is added, changed or removed, update the brief in the same commit — testers and browser agents read only that file. Every scenario there has a «Вход» block (mode, room, player profiles, game number and phase) and a «Выход» block (the state it leaves). When a case is added or changed, check that it joins its neighbours: the phase one case ends in is the phase the next one needs. Statuses: screen reached but result differs from the expected one → FAIL («не пройден»); «не выполнен» only when the screen was not reached.
  5. ADR in `docs/decisions/` only for a decision with a trade-off or risk, never for cosmetics.
  6. `docs/modes.md` when the change does not apply to every mode; `docs/discrepancies.md`: close the item or add one.
- A purely visual change with no behaviour change needs only the CHANGELOG entry.
- Rules below cover code structure only; behaviour is specified in `docs/` and not repeated here.

### Code structure
- One engine, `src/lib/game.ts`, serves server rooms (`src/lib/rooms.server.ts`, in-memory) and client-only training — keeps rules identical in every mode (ADR-0001, ADR-0002).
- Deploy target is Amvera Node (nitro `node-server`, `npm start`), one process, no external database (ADR-0012).
- Online play goes through `/api/room` with polling, no realtime (ADR-0003).
- Mode schedules and stage rules come only from `gamesFor` and `stagesFor`; shared screens serve all modes and `theme` gates only architect vocabulary, quotes, block reveal and rule texts — stops a change leaking into another mode (ADR-0007).
- Standings, prizes, ranks, histograms and cooperation shares are computed only in the engine and matched by id — host and player screens never disagree (ADR-0008).
- Bot pacing runs on engine timestamps in every mode; never fast-forward unplayed bot turns (ADR-0005).
- Player entry goes only through `joinRoom`; the UI marks "me" by `PlayerView.id`, never by name — duplicate names once merged two phones into one player (ADR-0011).
- Reputation views read live marks; match snapshots stay only for decision logs.
- Host modes share `HostScreen` with distinct session-key prefixes, so one mode never restores another mode's room.
- Decisions of real players are logged by the engine and stored as JSONL without a database (`strategies.server.ts`, ADR-0009).
- «Итоги 2026» uses `/api/event` and `src/lib/event.ts`: a permanent room with step-checked commands, so a double tap moves exactly one step (ADR-0010).

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PlayerScreen } from "@/components/game/PlayerScreen";
import { archCheat, archCoop } from "@/lib/architects";
import { addPlayer, createRoom, fillBots, playerView, startGame, startRoom } from "@/lib/game";

const NOW = 1_700_000_000_000;

function matchView(theme?: "architects") {
  const r = createRoom("BTN1", "host", 4242, NOW);
  if (theme) r.theme = theme;
  addPlayer(r, "Вы", "tok", null, NOW);
  fillBots(r, 8, NOW);
  startRoom(r);
  startGame(r, NOW);
  const v = playerView(r, 0, NOW);
  const m = v.match;
  if (!m) throw new Error("expected a live match so the move buttons render");
  return { v, turn: m.turn };
}

function moveButtons() {
  return {
    coop: screen.getByRole("button", { name: /Сотрудничать/ }),
    cheat: screen.getByRole("button", { name: /Обмануть/ }),
  };
}

describe("Move buttons", () => {
  it("shows only the plain labels in the normal mode", () => {
    const { v } = matchView();
    render(<PlayerScreen view={v} offset={0} onMove={() => {}} onAccept={() => {}} top={null} />);
    const { coop, cheat } = moveButtons();
    expect(coop.textContent).toBe("Сотрудничать");
    expect(cheat.textContent).toBe("Обмануть");
  });

  it("puts the architect phrase on a second line under the main label", () => {
    const { v, turn } = matchView("architects");
    render(<PlayerScreen view={v} offset={0} onMove={() => {}} onAccept={() => {}} top={null} />);
    const { coop, cheat } = moveButtons();
    expect(coop.textContent).toContain("Сотрудничать");
    expect(coop.textContent).toContain(`«${archCoop(v.game, turn, v.name)}»`);
    expect(cheat.textContent).toContain("Обмануть");
    expect(cheat.textContent).toContain(`«${archCheat(v.game, turn, v.name)}»`);
  });
});

import { cleanup, render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { PlayerScreen } from "@/components/game/PlayerScreen";
import { addPlayer, createRoom, finishRoom, playerView, startGame, startRoom } from "@/lib/game";

describe("v1.18 fixes", () => {
  // the final screen draws charts, which need ResizeObserver; jsdom has none
  beforeAll(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  });
  it.each([
    [1, "1 балл"], [2, "2 балла"], [4, "4 балла"], [5, "5 баллов"],
    [11, "11 баллов"], [12, "12 баллов"], [13, "13 баллов"], [14, "14 баллов"],
    [21, "21 балл"], [0, "0 баллов"], [-1, "-1 балл"], [-2, "-2 балла"], [-5, "-5 баллов"], [-11, "-11 баллов"],
  ])("TG-PLAY-007: the final screen declines the total %s as «%s»", (total, text) => {
    for (const theme of [undefined, "architects"] as const) {
      const r = createRoom("FINAL", "h", 1, 1000);
      if (theme) r.theme = theme;
      addPlayer(r, "Юрий", "a", null, 1000);
      startRoom(r); startGame(r, 1000); finishRoom(r, 2000);
      const view = playerView(r, 0, 2000);
      expect(view.phase).toBe("finished");
      render(<PlayerScreen view={{ ...view, total }} offset={0} onMove={() => {}} onAccept={() => {}} top={null} />);
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(text);
      cleanup();
    }
  });
});

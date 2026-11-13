import { describe, expect, it } from "vitest";
import { addPlayer, botMove, createRoom, endGame, fillBots, payoff, playerView, startGame, startRoom, tick } from "@/lib/game";

describe("rules", () => {
  it("payoffs", () => {
    expect(payoff("C", "C")).toEqual([2, 2]);
    expect(payoff("D", "D")).toEqual([0, 0]);
    expect(payoff("C", "D")).toEqual([-1, 3]);
  });
  it("detective exploits a pushover", () => {
    const r = { seed: 1 };
    expect(botMove("detective", ["C", "D", "C", "C"], ["C", "C", "C", "C"], r)).toBe("D");
    expect(botMove("copykitten", ["C", "C"], ["D", "D"], r)).toBe("D");
  });
  it("pairs only within a block, 600-player full run finishes", () => {
    const now = 1_000_000;
    const room = createRoom("T", "h", 42, now);
    addPlayer(room, "Аня", "a", null, now);
    fillBots(room, 600, now);
    startRoom(room);
    for (let g = 0; g < 9; g++) {
      startGame(room, now);
      for (const m of room.matches.values()) if (m.b >= 0) expect(room.players[m.a].block).toBe(room.players[m.b].block);
      tick(room, now + 5000);
      endGame(room, now + 200_000);
    }
    expect(room.phase).toBe("finished");
    const v = playerView(room, 0, now);
    expect(v.final?.hist.length).toBe(90);
    expect(v.final?.totalPlayers).toBe(600);
  });
  it("red cross only for cheating a cooperator", () => {
    const now = 0;
    const room = createRoom("T", "h", 1, now);
    addPlayer(room, "A", "a", null, now);
    addPlayer(room, "B", "b", "coop", now);
    startRoom(room);
    startGame(room, now);
    const m = [...room.matches.values()][0];
    if (m.a === 0) m.ca = "D";
    else m.cb = "D";
    tick(room, now + 10);
    expect(room.players[0].marks).toEqual([false]);
    expect(room.players[1].marks).toEqual([true]);
  });
});

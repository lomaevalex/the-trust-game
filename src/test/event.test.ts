import { describe, expect, it } from "vitest";
import { addPlayer, endGame, gamesFor } from "@/lib/game";
import { eventCommand, newEventRoom, remoteButton, stepOf } from "@/lib/event";

const room = () => {
  const r = newEventRoom("tok", 1, 1000);
  addPlayer(r, "Анна", "a", null, 1000);
  return r;
};

describe("Итоги 2026 remote", () => {
  it("a repeated or simultaneous start moves the game exactly one step", () => {
    const r = room();
    const step = stepOf(r);
    expect(eventCommand(r, "remote", { action: "start", step }, 1000, 2).applied).toBe(true);
    expect(eventCommand(r, "host", { action: "start", step }, 1000, 2).applied).toBe(false);
    expect([r.phase, r.game]).toEqual(["playing", 0]);
  });
  it("a double next from the same step starts only one game", () => {
    const r = room();
    eventCommand(r, "remote", { action: "start", step: stepOf(r) }, 1000, 2);
    endGame(r, 2000);
    const step = stepOf(r);
    expect(eventCommand(r, "remote", { action: "next", step }, 2000, 2).applied).toBe(true);
    expect(eventCommand(r, "host", { action: "next", step }, 2000, 2).applied).toBe(false);
    expect([r.phase, r.game]).toEqual(["playing", 1]);
  });
  it("the remote can reset only in the lobby, keeping code and host token", () => {
    const r = room();
    const res = eventCommand(r, "remote", { action: "reset", step: stepOf(r) }, 1000, 2);
    expect(res.applied).toBe(true);
    expect(res.room.players).toHaveLength(0);
    expect([res.room.code, res.room.hostToken]).toEqual([r.code, "tok"]);
    eventCommand(r, "remote", { action: "start", step: stepOf(r) }, 1000, 2);
    expect(eventCommand(r, "remote", { action: "reset", step: stepOf(r) }, 1000, 2).applied).toBe(false);
  });
  it("hides the next-game button while a game runs and after the last game", () => {
    const r = room();
    expect(remoteButton(r)).toBe("start");
    eventCommand(r, "remote", { action: "start", step: stepOf(r) }, 1000, 2);
    expect(remoteButton(r)).toBeNull();
    endGame(r, 2000);
    expect(remoteButton(r)).toBe("next");
    for (let g = 1; g < gamesFor("architects").length; g++) {
      eventCommand(r, "remote", { action: "next", step: stepOf(r) }, 3000, 2);
      endGame(r, 4000);
    }
    expect(r.phase).toBe("finished");
    expect(remoteButton(r)).toBeNull();
  });
  it("stores QR visibility on the room and ignores repeats", () => {
    const r = room();
    expect(eventCommand(r, "remote", { action: "qr", show: true }, 1000, 2).applied).toBe(true);
    expect(eventCommand(r, "host", { action: "qr", show: true }, 1000, 2).applied).toBe(false);
    expect(r.qr).toBe(true);
  });
  it("fills a rehearsal lobby to 600 once, preserving real players", () => {
    const r = room();
    const step = stepOf(r);
    expect(eventCommand(r, "remote", { action: "fill", step }, 1000, 2).applied).toBe(true);
    expect(r.players).toHaveLength(600);
    expect(r.players[0]).toMatchObject({ name: "Анна", bot: null });
    expect(r.players.filter((p) => p.bot !== null)).toHaveLength(599);
    expect(eventCommand(r, "remote", { action: "fill", step }, 1001, 2).applied).toBe(false);
    eventCommand(r, "remote", { action: "start", step }, 1002, 2);
    expect(eventCommand(r, "remote", { action: "fill", step: stepOf(r) }, 1003, 2).applied).toBe(false);
    expect(r.players).toHaveLength(600);
  });
});

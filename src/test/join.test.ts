import { describe, expect, it } from "vitest";
import { createRoom, fillBots, joinRoom, playerView, startGame, startRoom, type Room } from "@/lib/game";

let n = 0;
const tok = () => `t${++n}`;
const join = (r: Room, name: string, token?: string) => joinRoom(r, name, token, tok, 1000);
const room = (theme?: "architects") => {
  const r = createRoom("ROOM1", "host", 7, 1000);
  if (theme) r.theme = theme;
  return r;
};

describe.each([["online", undefined], ["architects / Итоги 2026", "architects"]] as const)("player identity (%s)", (_label, theme) => {
  it("refuses a taken name in the lobby, ignoring case and outer spaces", () => {
    const r = room(theme);
    const first = join(r, "Ваня");
    expect(first).toMatchObject({ ok: true, reconnected: false });
    expect(join(r, "Ваня")).toEqual({ ok: false, error: "name_taken" });
    expect(join(r, "ваня ")).toEqual({ ok: false, error: "name_taken" });
    expect(join(r, " ВАНЯ")).toEqual({ ok: false, error: "name_taken" });
    expect(r.players).toHaveLength(1);
  });
  it("gives two different names two different players and tokens", () => {
    const r = room(theme);
    const a = join(r, "Юрий");
    const b = join(r, "Юрий К");
    if (!a.ok || !b.ok) throw new Error("join failed");
    expect(a.player.id).not.toBe(b.player.id);
    expect(a.player.token).not.toBe(b.player.token);
  });
  it("a reload with the saved token returns the same player, whatever name is typed", () => {
    const r = room(theme);
    const a = join(r, "Ваня");
    join(r, "Петя");
    if (!a.ok) throw new Error("join failed");
    for (const name of ["Ваня", "Петя", "Кто-то"]) {
      const back = join(r, name, a.player.token);
      expect(back).toMatchObject({ ok: true, reconnected: true });
      if (back.ok) expect([back.player.id, back.player.token]).toEqual([a.player.id, a.player.token]);
    }
    expect(r.players).toHaveLength(2);
  });
  it("after the start a name restores its registered player and nobody new gets in", () => {
    const r = room(theme);
    const a = join(r, "Ваня");
    join(r, "Петя");
    startRoom(r);
    startGame(r, 2000);
    if (!a.ok) throw new Error("join failed");
    const back = join(r, " ваня");
    expect(back).toMatchObject({ ok: true, reconnected: true });
    if (back.ok) expect(back.player.id).toBe(a.player.id);
    expect(join(r, "Новый")).toEqual({ ok: false, error: "started" });
    expect(join(r, "Новый", "чужой-токен")).toEqual({ ok: false, error: "started" });
    expect(r.players).toHaveLength(2);
  });
  it("keeps bots out of name checks and never hands out a bot", () => {
    const r = room(theme);
    fillBots(r, 5, 1000);
    const bot = r.players[0]!;
    expect(join(r, bot.name)).toMatchObject({ ok: true, reconnected: false });
    expect(r.players).toHaveLength(6);
    expect(join(r, "Аня", bot.token)).toMatchObject({ ok: true, reconnected: false });
    expect(r.players).toHaveLength(7);
  });
  it("tells the player screen who they are by id", () => {
    const r = room(theme);
    join(r, "Ваня");
    const b = join(r, "Петя");
    if (!b.ok) throw new Error("join failed");
    expect(playerView(r, b.player.id, 1000).id).toBe(b.player.id);
  });
});

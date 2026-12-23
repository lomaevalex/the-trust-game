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
  it("TG-JOIN-017: after the start a second device with the same name cannot control a registered player", () => {
    const r = room(theme);
    const yuri = join(r, "Юрий");
    join(r, "Петя");
    if (!yuri.ok) throw new Error("join failed");
    startRoom(r);
    startGame(r, 2000);
    const version = r.version;
    // another phone, no saved token, the same name in any spelling
    for (const name of ["Юрий", " юрий ", "ЮРИЙ"]) {
      const second = join(r, name);
      expect(second).toEqual({ ok: false, error: "started" });
      expect(JSON.stringify(second)).not.toContain(yuri.player.token);
    }
    // an unknown token with a registered name is refused as well
    expect(join(r, "Юрий", "чужой-токен")).toEqual({ ok: false, error: "started" });
    expect(join(r, "Новый")).toEqual({ ok: false, error: "started" });
    expect(r.players).toHaveLength(2);
    expect(r.version).toBe(version);
    expect([...r.byToken.entries()].filter(([, id]) => id === yuri.player.id).map(([t]) => t)).toEqual([yuri.player.token]);
    // Yuri's own phone still gets back with its saved token, whatever name it sends
    for (const name of ["Юрий", "", "Кто-то"]) {
      const back = join(r, name, yuri.player.token);
      expect(back).toMatchObject({ ok: true, reconnected: true });
      if (back.ok) expect([back.player.id, back.player.token]).toEqual([yuri.player.id, yuri.player.token]);
    }
  });
  it("TG-JOIN-017: the refusal holds in every phase after the lobby", () => {
    const r = room(theme);
    join(r, "Юрий");
    startRoom(r);
    expect(r.phase).toBe("brief");
    expect(join(r, "Юрий")).toEqual({ ok: false, error: "started" });
    r.phase = "finished";
    expect(join(r, "Юрий")).toEqual({ ok: false, error: "started" });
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

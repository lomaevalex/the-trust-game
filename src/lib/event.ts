// «Итоги 2026»: one permanent architects room driven by a phone remote and a control-room screen.
import { createRoom, fillBots, gamesFor, MAX_PLAYERS, startGame, startRoom, type Phase, type Room } from "./game";

export const EVENT_CODE = "ITOGI";
export type EventRole = "host" | "remote";
export type EventAction = "start" | "next" | "reset" | "qr" | "fill";

/** Current step; every command names the step it moves from, so repeats are ignored. */
export const stepOf = (r: { phase: Phase; game: number }) => `${r.phase}-${r.game}`;

export function newEventRoom(hostToken: string, seed: number, now: number): Room {
  const r = createRoom(EVENT_CODE, hostToken, seed, now);
  r.theme = "architects";
  r.event = true;
  r.qr = false;
  return r;
}

/** Which advance button the remote shows for a state (none while a game runs or after the last one). */
export function remoteButton(r: { phase: Phase; game: number }): "start" | "next" | null {
  if (r.phase === "lobby") return "start";
  if (r.phase === "brief") return "next";
  return null;
}
export const canReset = (role: EventRole, phase: Phase) => phase === "lobby" || (role === "host" && phase === "finished");

/** Applies one command; returns the room to keep (reset makes a fresh one) and whether it changed. */
export function eventCommand(
  room: Room,
  role: EventRole,
  cmd: { action: EventAction; step?: string; show?: boolean },
  now: number,
  seed: number,
): { room: Room; applied: boolean } {
  if (cmd.action === "qr") {
    if (typeof cmd.show !== "boolean" || !!room.qr === cmd.show) return { room, applied: false };
    room.qr = cmd.show;
    room.version++;
    return { room, applied: true };
  }
  if (cmd.action === "fill") {
    if (cmd.step !== stepOf(room) || room.phase !== "lobby" || room.players.length >= MAX_PLAYERS) return { room, applied: false };
    fillBots(room, MAX_PLAYERS, now);
    return { room, applied: true };
  }
  if (cmd.step !== stepOf(room)) return { room, applied: false };
  if (cmd.action === "start" && room.phase === "lobby") {
    startRoom(room);
    startGame(room, now);
    return { room, applied: true };
  }
  if (cmd.action === "next" && room.phase === "brief" && room.game < gamesFor(room.theme).length) {
    startGame(room, now);
    return { room, applied: true };
  }
  if (cmd.action === "reset" && canReset(role, room.phase)) {
    const fresh = newEventRoom(room.hostToken, seed, now);
    fresh.version = room.version + 1;
    fresh.eventId = crypto.randomUUID();
    return { room: fresh, applied: true };
  }
  return { room, applied: false };
}

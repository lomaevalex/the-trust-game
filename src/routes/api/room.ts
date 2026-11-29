import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  addPlayer,
  endGame,
  fillBots,
  finishRoom,
  hostView,
  MAX_PLAYERS,
  playerAccept,
  playerMove,
  playerView,
  setBlocks,
  startGame,
  startRoom,
} from "@/lib/game";
import { getRoom, newRoom, persistFinished, rooms } from "@/lib/rooms.server";

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store" } });

const Body = z.object({
  action: z.enum(["create", "join", "start", "next", "skip", "finish", "fill", "report", "delete", "blocks"]),
  room: z.string().max(10).optional(),
  host: z.string().max(80).optional(),
  token: z.string().max(80).optional(),
  name: z.string().trim().min(1).max(24).optional(),
  kind: z.enum(["move", "accept"]).optional(),
  move: z.enum(["C", "D"]).optional(),
  yes: z.boolean().optional(),
  theme: z.enum(["architects"]).optional(),
  count: z.number().int().min(1).max(6).optional(),
  proposalId: z.number().int().optional(),
});

export const Route = createFileRoute("/api/room")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const now = Date.now();
        const url = new URL(request.url);
        const room = getRoom(url.searchParams.get("room"), now);
        if (!room) return json({ error: "not_found" }, 404);
        if (url.searchParams.get("kind") === "full") {
          if (url.searchParams.get("host") !== room.hostToken) return json({ error: "forbidden" }, 403);
          return json(hostView(room, now));
        }
        const token = url.searchParams.get("token");
        const pid = token ? room.byToken.get(token) : undefined;
        if (pid === undefined)
          return json({ phase: room.phase, version: room.version, total: room.players.length, known: false });
        const view = playerView(room, pid, now);
        return json({ ...view, version: room.version, known: true, rank: view.final?.rankAll ?? null });
      },
      POST: async ({ request }) => {
        const now = Date.now();
        let body: z.infer<typeof Body>;
        try {
          body = Body.parse(await request.json());
        } catch {
          return json({ error: "bad_request" }, 400);
        }
        if (body.action === "create") {
          const r = newRoom(now);
          if (body.theme) r.theme = body.theme;
          return json({ room: r.code, hostToken: r.hostToken, phase: r.phase, version: r.version });
        }
        const room = getRoom(body.room ?? null, now);
        if (!room) return json({ error: "not_found" }, 404);

        if (body.action === "join") {
          if (!body.name) return json({ error: "name_required" }, 400);
          const existing = room.byName.get(body.name.toLowerCase());
          if (existing !== undefined) {
            const p = room.players[existing];
            return json({ token: p.token, phase: room.phase, version: room.version, reconnected: true });
          }
          if (room.players.length >= MAX_PLAYERS) return json({ error: "full" }, 409);
          if (room.phase !== "lobby") return json({ error: "started" }, 409);
          const p = addPlayer(room, body.name, crypto.randomUUID(), null, now);
          return json({ token: p.token, phase: room.phase, version: room.version });
        }

        if (body.action === "report") {
          const pid = body.token ? room.byToken.get(body.token) : undefined;
          if (pid === undefined) return json({ error: "unknown_player" }, 403);
          if (body.kind === "move" && body.move) playerMove(room, pid, body.move, now);
          if (body.kind === "accept" && typeof body.yes === "boolean") playerAccept(room, pid, body.yes, now, body.proposalId);
          persistFinished(room, now);
          const view = playerView(room, pid, now);
          return json({ ...view, version: room.version, known: true });
        }

        if (body.host !== room.hostToken) return json({ error: "forbidden" }, 403);
        switch (body.action) {
          case "start":
            if (room.phase === "lobby") startRoom(room);
            break;
          case "next":
            if (room.phase === "brief") startGame(room, now);
            break;
          case "skip":
            endGame(room, now);
            break;
          case "finish":
            finishRoom(room, now);
            break;
          case "blocks":
            if (room.theme === "architects") return json({ error: "forbidden" }, 403);
            if (body.count) setBlocks(room, body.count);
            break;
          case "fill":
            if (room.phase === "lobby") fillBots(room, MAX_PLAYERS, now);
            break;
          case "delete":
            rooms().delete(room.code);
            return json({ deleted: true });
        }
        persistFinished(room, now);
        return json({ phase: room.phase, version: room.version });
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { eventCommand } from "@/lib/event";
import { eventRoom, eventState, roleFor } from "@/lib/event.server";
import { rooms } from "@/lib/rooms.server";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
const Body = z.object({
  key: z.string().max(200),
  action: z.enum(["start", "next", "reset", "qr", "fill"]),
  step: z.string().max(40).optional(),
  show: z.boolean().optional(),
  as: z.enum(["host", "remote"]).optional(),
});

export const Route = createFileRoute("/api/event")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const q = new URL(request.url).searchParams;
        const role = roleFor(q.get("key"), q.get("as"));
        if (!role) return json({ error: "forbidden" }, 403);
        const now = Date.now();
        return json(eventState(eventRoom(now), role, now));
      },
      POST: async ({ request }) => {
        let body: z.infer<typeof Body>;
        try {
          body = Body.parse(await request.json());
        } catch {
          return json({ error: "bad_request" }, 400);
        }
        const role = roleFor(body.key, body.as);
        if (!role) return json({ error: "forbidden" }, 403);
        const now = Date.now();
        const res = eventCommand(eventRoom(now), role, body, now, Math.floor(Math.random() * 2 ** 31));
        if (res.applied) rooms().set(res.room.code, res.room);
        return json({ ...eventState(res.room, role, now), applied: res.applied });
      },
    },
  },
});

import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { EventRecord } from "@/lib/game";
import { readEvents, saveEvent } from "@/lib/strategies.server";

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

// Training sends its own record; only the training mode is accepted from browsers.
const Rec = z
  .object({
    eventId: z.string().min(8).max(80),
    mode: z.literal("training"),
    version: z.string().max(20),
    startedAt: z.string().max(40),
    finishedAt: z.string().max(40),
    participants: z.number().int().min(1).max(1000),
    realPlayers: z.literal(1),
    blocks: z.number().int().min(1).max(6),
    players: z.array(z.object({ pid: z.number().int(), block: z.number().int(), total: z.number(), blockTotal: z.number(), turns: z.array(z.unknown()).max(200), proposals: z.array(z.unknown()).max(2000) }).strict()).length(1),
  })
  .strict();

export const Route = createFileRoute("/api/strategies")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const text = await request.text();
        if (text.length > 400_000) return json({ error: "too_large" }, 413);
        let rec: EventRecord;
        try {
          rec = Rec.parse(JSON.parse(text)) as EventRecord;
        } catch {
          return json({ error: "bad_request" }, 400);
        }
        const saved = saveEvent(rec);
        return json({ ok: true, saved });
      },
      // Owner download: requires the DATA_EXPORT_KEY server variable as a Bearer token.
      GET: async ({ request }) => {
        const key = process.env["DATA_EXPORT_KEY"];
        if (!key) return json({ error: "not_configured" }, 503);
        if (request.headers.get("authorization") !== `Bearer ${key}`) return json({ error: "forbidden" }, 403);
        return new Response(readEvents(), {
          headers: {
            "content-type": "application/x-ndjson; charset=utf-8",
            "content-disposition": 'attachment; filename="strategies.jsonl"',
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});

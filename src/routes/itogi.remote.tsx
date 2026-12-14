import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { EventRemote } from "@/components/game/EventRemote";

export const Route = createFileRoute("/itogi/remote")({
  head: () => ({ meta: [{ title: "Итоги 2026 — пульт" }, { name: "robots", content: "noindex" }] }),
  component: ItogiRemote,
});

function ItogiRemote() {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => setKey(new URLSearchParams(window.location.search).get("key") ?? ""), []);
  if (key === null) return null;
  return <EventRemote eventKey={key} />;
}

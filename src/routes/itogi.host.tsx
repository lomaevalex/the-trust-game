import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { HostScreen } from "@/components/game/HostScreen";

export const Route = createFileRoute("/itogi/host")({
  head: () => ({ meta: [{ title: "Итоги 2026 — экран ведущего" }, { name: "robots", content: "noindex" }] }),
  component: ItogiHost,
});

function ItogiHost() {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => setKey(new URLSearchParams(window.location.search).get("key") ?? ""), []);
  if (key === null) return null;
  return <HostScreen sessionKey="trust-itogi" title="Итоги 2026" theme="architects" eventKey={key} />;
}

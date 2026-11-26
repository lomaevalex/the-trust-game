import { createFileRoute } from "@tanstack/react-router";
import { HostScreen } from "@/components/game/HostScreen";

export const Route = createFileRoute("/architects")({
  head: () => ({
    meta: [
      { title: "Игра для архитекторов — Эволюция доверия" },
      { name: "description", content: "Создайте комнату игры для архитекторов: QR-код, этапы и аналитика для группы." },
      { property: "og:title", content: "Игра для архитекторов — Эволюция доверия" },
      { property: "og:description", content: "Онлайн-игра о доверии для архитекторов с управлением ведущего." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Architects,
});

function Architects() {
  return <HostScreen sessionKey="trust-architects" title="Игра для архитекторов" theme="architects" />;
}
import { createFileRoute } from "@tanstack/react-router";
import { HostScreen } from "@/components/game/HostScreen";

export const Route = createFileRoute("/host")({
  head: () => ({
    meta: [
      { title: "Ведущий — Эволюция доверия" },
      { name: "description", content: "Создайте комнату, покажите QR-код и управляйте этапами игры." },
      { property: "og:title", content: "Ведущий — Эволюция доверия" },
      { property: "og:description", content: "Лобби, этапы и аналитика для проектора." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <HostScreen blockControl />,
});


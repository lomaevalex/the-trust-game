import { createFileRoute } from "@tanstack/react-router";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

export const Route = createFileRoute("/itogi/")({
  head: () => ({ meta: [{ title: "Итоги 2026 — Эволюция доверия" }, { name: "description", content: "Игра о доверии для мероприятия «Итоги 2026»." }] }),
  component: Itogi,
});

function Itogi() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between">
          <a href="/" className="text-xs text-muted-foreground hover:text-foreground">← На главную</a>
          <ThemeSwitcher />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Итоги 2026</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Постоянная комната мероприятия</h1>
        <p className="mt-3 text-muted-foreground">
          Экран ведущего и пульт открываются только по персональным ссылкам с ключом. Участники входят по QR-коду на большом экране.
        </p>
      </div>
    </main>
  );
}

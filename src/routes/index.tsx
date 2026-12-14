import { createFileRoute } from "@tanstack/react-router";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { APP_VERSION } from "@/lib/game";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Эволюция доверия — выберите режим" },
      { name: "description", content: "Игра о доверии: дилемма заключённого, репутация и блоки игроков. Тренировка с ботами или онлайн-игра в группе." },
      { property: "og:title", content: "Эволюция доверия" },
      { property: "og:description", content: "Сотрудничать или обмануть? Мультиплеерная игра по мотивам The Evolution of Trust." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const MODES = [
  { href: "/train", title: "Тренировка", desc: "Вы и 599 ботов в 6 блоках. Все 9 игр, мгновенно и без интернета." },
  { href: "/host", title: "Онлайн-игра", desc: "Создать комнату для группы: QR-код, управление этапами, аналитика на проекторе." },
  { href: "/architects", title: "Игра для архитекторов", desc: "Создать комнату для группы: QR-код, управление этапами, аналитика на проекторе." },
  { href: "/itogi", title: "Итоги 2026", desc: "Игра для архитекторов на большом экране: постоянная комната и пульт ведущего на телефоне." },
];

function Index() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between">
          <a href="https://productgamer.ru" className="text-xs text-muted-foreground hover:text-foreground">
            ← Product Gamer
          </a>
          <ThemeSwitcher />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Эволюция доверия</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight">Выберите режим</h1>
        <p className="mt-3 text-muted-foreground">
          Сотрудничать или обмануть? 9 игр, 4 этапа и скрытые блоки — узнайте, как рождается доверие.
        </p>
        <nav className="mt-8 flex flex-col gap-3">
          {MODES.map((m) => (
            <a key={m.href} href={m.href} className="group rounded-xl border border-input bg-card p-5 transition-colors hover:border-foreground/20 hover:bg-accent/40">
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-semibold">{m.title}</span>
                <span className="text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-foreground">→</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{m.desc}</p>
            </a>
          ))}
        </nav>
        <footer className="mt-10 text-xs text-muted-foreground">Эволюция доверия · {APP_VERSION}</footer>
      </div>
    </main>
  );
}

import { GAMES } from "@/lib/game";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { PlayerScreen, RulesDialog } from "@/components/game/PlayerScreen";
import {
  addPlayer,
  createRoom,
  endGame,
  fillBots,
  MAX_PLAYERS,
  playerAccept,
  playerMove,
  playerView,
  startGame,
  startRoom,
  tick,
  type Room,
} from "@/lib/game";

export const Route = createFileRoute("/train")({
  head: () => ({
    meta: [
      { title: "Тренировка — Эволюция доверия" },
      { name: "description", content: "Сыграйте все 9 игр против 599 ботов с разными стратегиями." },
      { property: "og:title", content: "Тренировка — Эволюция доверия" },
      { property: "og:description", content: "Вы и 599 ботов: Copycat, Grudger, Detective и другие." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Train,
});

function makeRoom(): Room {
  const now = Date.now();
  const r = createRoom("TRAIN", "", now & 0x7fffffff, now);
  addPlayer(r, "Вы", "me", null, now);
  fillBots(r, MAX_PLAYERS, now);
  startRoom(r);
  return r;
}

function Train() {
  const room = useRef<Room | null>(null);
  const [, setV] = useState(0);
  const bump = () => setV((x) => x + 1);

  useEffect(() => {
    room.current = makeRoom();
    bump();
    const id = setInterval(() => {
      if (room.current) tick(room.current, Date.now());
      bump();
    }, 250);
    return () => clearInterval(id);
  }, []);

  const r = room.current;
  const view = r ? playerView(r, 0, Date.now()) : null;
  const restart = () => {
    room.current = makeRoom();
    bump();
  };

  return (
    <PlayerScreen
      view={view}
      offset={0}
      onMove={(m) => {
        if (r) playerMove(r, 0, m, Date.now());
        bump();
      }}
      onAccept={(y) => {
        if (r) playerAccept(r, 0, y, Date.now());
        bump();
      }}
      top={
        <div className="flex items-center justify-between gap-2">
          <a href="/" className="text-xs text-muted-foreground hover:text-foreground">
            ← На главную
          </a>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={restart}>
              Начать заново
            </Button>
            <RulesDialog stage={view ? GAMES[view.game].stage : 1} />
            <ThemeSwitcher />
          </div>
        </div>
      }
      briefAction={
        <Button
          size="lg"
          className="w-full"
          onClick={() => {
            if (r) startGame(r, Date.now());
            bump();
          }}
        >
          Начать игру {r ? r.game + 1 : ""}
        </Button>
      }
      doneAction={
        <Button
          variant="outline"
          className="w-full"
          onClick={() => {
            if (r) endGame(r, Date.now());
            bump();
          }}
        >
          Пропустить ожидание
        </Button>
      }
      finalAction={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" asChild>
            <a href="/">← На главную</a>
          </Button>
          <Button onClick={restart}>Сыграть снова</Button>
        </div>
      }
    />
  );
}

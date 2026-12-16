import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PlayerScreen } from "@/components/game/PlayerScreen";
import { pointsWord, RepStrip } from "@/components/game/bits";
import { addPlayer, createRoom, gamesFor, playerMove, playerView, stagesFor, startGame, startRoom, type PlayerView } from "@/lib/game";
import { archCheat, archCoop } from "@/lib/architects";

describe("Pilot rules", () => {
  it.each([[1,"балл"],[21,"балл"],[101,"балл"],[2,"балла"],[4,"балла"],[22,"балла"],[24,"балла"],[0,"баллов"],[5,"баллов"],[20,"баллов"],[25,"баллов"],[30,"баллов"],[11,"баллов"],[12,"баллов"],[13,"баллов"],[14,"баллов"],[-1,"балл"],[-3,"балла"],[-11,"баллов"]])("declines %s as %s", (n, word) => {
    expect(pointsWord(Number(n))).toBe(word);
  });
  it("gives only architects two minutes for game one", () => {
    expect(gamesFor("architects")[0].dur).toBe(120);
    expect(gamesFor()[0].dur).toBe(60);
    for (const theme of [undefined, "architects"] as const) {
      const r = createRoom("PILOT", "h", 1, 1000);
      if (theme) r.theme = theme;
      addPlayer(r, "One", "a", null, 1000);
      startRoom(r); startGame(r, 1000);
      expect(r.endsAt).toBe(1000 + (theme ? 120000 : 60000));
    }
  });
  it("removes tie explanations only from architect rules", () => {
    expect(stagesFor("architects")[4].text.join(" ")).not.toMatch(/равен|равных|ничь/);
    expect(stagesFor()[4].text.join(" ")).toMatch(/равен/);
    expect(stagesFor("architects")[2].text.join(" ")).toContain("коллеги");
    expect(stagesFor()[2].text.join(" ")).toContain("соперника");
  });
  it("keeps fifteen visible architect marks while normal game two keeps its ten", () => {
    expect(gamesFor("architects")[1].hist).toBe(15);
    expect(gamesFor()[1].hist).toBe(10);
    expect(gamesFor("architects")[0].hist).toBe(0);
  });
  it("shows the colleague's updated reputation after a resolved move", () => {
    const r = createRoom("PILOT", "h", 1, 1000);
    r.theme = "architects";
    addPlayer(r, "One", "a", null, 1000); addPlayer(r, "Two", "b", null, 1000);
    startRoom(r); r.game = 1; startGame(r, 1000);
    playerMove(r, 0, "C", 1100); playerMove(r, 1, "D", 1100);
    expect(playerView(r, 0, 1100).match?.oppRep).toEqual([3]);
    expect(playerView(r, 0, 1100).myRep).toEqual([-1]);
  });
  it("keeps the same latest fifteen partner marks before and after acceptance", async () => {
    const { playerAccept, tick } = await import("@/lib/game");
    for (const theme of [undefined, "architects"] as const) {
      const r = createRoom("PILOT", "h", 1, 1000);
      if (theme) r.theme = theme;
      addPlayer(r, "One", "a", null, 1000); addPlayer(r, "Two", "b", null, 1000);
      r.players[1].marks = Array.from({ length: 20 }, (_, i) => ([2, 3, 0, -1, "s"] as const)[i % 5]);
      startRoom(r); r.game = 3; startGame(r, 1000); tick(r, 2000);
      const offered = playerView(r, 0, 2000).proposal?.oppRep;
      expect(offered).toEqual(r.players[1].marks.slice(-15));
      const id = playerView(r, 0, 2000).proposal?.id;
      playerAccept(r, 0, true, 2100, id); playerAccept(r, 1, true, 2100, id);
      expect(playerView(r, 0, 2100).match?.oppRep).toEqual(offered);
    }
  });
});

it("replaces choices with factual quotes and restores choices after the reveal", () => {
  vi.useFakeTimers();
  const base: PlayerView = { theme: "architects", phase: "playing", game: 5, now: 1000, endsAt: 121000, id: 0, name: "One", total: 43, gameScore: 6, block: 1, blocks: 6, status: "match", match: { turn: 4, oppName: "Two", oppRep: [2,3], waiting: false, revealUntil: 0 }, gameTurns: Array.from({length:4},()=>({g:5,o:"cc",p:2})), last: null, myRep:[2,3], proposal:null, free:0, final:null };
  const props = { offset:0, onMove:()=>{}, onAccept:()=>{}, top:null };
  const { rerender } = render(<PlayerScreen {...props} view={base} />);
  expect(screen.getByRole("button", {name:/^Сотрудничать$/})).toBeVisible();
  rerender(<PlayerScreen {...props} view={{...base, match:{...base.match!,turn:5}, last:{turn:5,me:"C",opp:"D",pm:-1,po:3},gameTurns:[...base.gameTurns,{g:5,o:"cd",p:-1}]}} />);
  expect(screen.queryByRole("button",{name:/^Сотрудничать$/})).toBeNull();
  expect(screen.getByText("Вас обманули")).toBeVisible();
  expect(screen.getByText(`«${archCoop(5,4,"One")}»`)).toBeVisible();
  expect(screen.getByText(`«${archCheat(5,4,"Two")}»`)).toBeVisible();
  act(()=>vi.advanceTimersByTime(1200));
  expect(screen.getByRole("button",{name:/^Сотрудничать$/})).toBeVisible();
  vi.useRealTimers();
});

it("animates reputation for a new mark but not for a game transition", () => {
  vi.useFakeTimers();
  const { container, rerender } = render(<RepStrip marks={[2, 3]} revision="0:Two" />);
  rerender(<RepStrip marks={[2, 3]} revision="1:Two" />);
  expect(container.querySelector(".rep-shift")).toBeNull();
  rerender(<RepStrip marks={[2, 3, 0]} revision="1:Two" />);
  expect(container.querySelector(".rep-shift")).not.toBeNull();
  rerender(<RepStrip marks={[3, 0]} revision="1:Three" />);
  expect(container.querySelector(".rep-shift")).toBeNull();
  vi.useRealTimers();
});

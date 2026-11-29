import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  addPlayer, blockRanking, blockTop3, blocksPhrase, craftiestPlayers, createRoom, denseRanks, endGame, eventRecord,
  fillBots, finishRoom, hostView, playerAccept, playerMove, playerView, startGame, startRoom, stagesFor, tick, winnerBlocks, type Room,
} from "@/lib/game";
import { ARCH_CHEAT, ARCH_COOP } from "@/lib/architects";
import { persistFinished } from "@/lib/rooms.server";
import { readEvents, saveEvent } from "@/lib/strategies.server";

function scored(blocks: number[][]): Room {
  const room = createRoom("T", "h", 1, 0);
  blocks.forEach((totals, b) => totals.forEach((t, i) => {
    const p = addPlayer(room, `B${b}P${i}`, `${b}-${i}`, null, 0);
    p.block = b;
    p.total = t;
  }));
  room.phase = "finished";
  return room;
}

describe("1. several winning blocks", () => {
  it("all blocks with the max total win, including all-zero", () => {
    expect(winnerBlocks(scored([[50, 50], [100], [90]]))).toEqual([0, 1]);
    expect(winnerBlocks(scored([[0], [0], [0]]))).toEqual([0, 1, 2]);
    const room = scored([[100], [100], [10]]);
    expect(hostView(room, 0).final?.winnerBlocks).toEqual([0, 1]);
    expect(playerView(room, 2, 0).final?.winnerBlocks).toEqual([0, 1]);
    expect(playerView(room, 1, 0).final?.inTop3).toBe(true);
  });
});

describe("2. top-3 with ties", () => {
  const prizes = (t: number[]) => blockTop3(scored([t]), 0).length;
  it("awards everyone at or above the third score", () => {
    expect(prizes([100, 90, 80, 80, 70])).toBe(4);
    expect(prizes([100, 100, 100, 100])).toBe(4);
    expect(prizes([0, 0, 0, 0, 0])).toBe(5);
  });
  it("computes top-3 per winning block and badges every prize winner", () => {
    const room = scored([[50, 50, 50, 50], [100, 100]]);
    const top = hostView(room, 0).final?.top ?? [];
    expect(top.map((g) => [g.block, g.players.length])).toEqual([[0, 4], [1, 2]]);
    expect(room.players.every((p) => playerView(room, p.id, 0).final?.inTop3)).toBe(true);
  });
});

describe("3. several craftiest players", () => {
  it("awards all absolute leaders outside every winning block", () => {
    const room = scored([[90, 90, 90], [100, 100], [100, 0]]);
    expect(winnerBlocks(room)).toEqual([0]);
    expect(craftiestPlayers(room).map((p) => p.name)).toEqual(["B1P0", "B1P1", "B2P0"]);
    expect(playerView(room, 5, 0).final?.isCraftiest).toBe(true);
  });
  it("no prize when the leaders are all in winning blocks", () => {
    expect(craftiestPlayers(scored([[100, 0], [100, 0]]))).toEqual([]);
  });
});

describe("4. dense block ranking", () => {
  it.each([
    [[100, 100, 90, 80], [1, 1, 2, 3]],
    [[100, 90, 90, 80], [1, 2, 2, 3]],
    [[100, 100, 100, 100], [1, 1, 1, 1]],
    [[-5, -10, -15], [1, 2, 3]],
    [[0, 0, -10, -20], [1, 1, 2, 3]],
  ])("%j → %j", (v, r) => expect(denseRanks(v)).toEqual(r));
  it("ignores empty blocks and matches own block by id", () => {
    const room = scored([[-5], [], [-5], [-10]]);
    expect(blockRanking(room).map((r) => [r.block, r.rank])).toEqual([[0, 1], [2, 1], [3, 2]]);
    const f = playerView(room, 1, 0).final;
    expect(f?.block).toBe(2);
    expect(f?.blockRank).toBe(1);
  });
});

describe("5. skipped turns in reputation", () => {
  it("no partner → ten green zeros; partial → remaining zeros; mutual cheat stays yellow 0", () => {
    const room = createRoom("T", "h", 1, 0);
    addPlayer(room, "A", "a", null, 0);
    addPlayer(room, "B", "b", null, 0);
    startRoom(room);
    room.game = 3; // choice game, nobody accepts
    startGame(room, 0);
    endGame(room, 200_000);
    expect(room.players[0].marks).toEqual(Array(10).fill("s"));
    startGame(room, 300_000);
    // game 5 is choice too; pair them directly by accepting
    tick(room, 301_000);
    const prop = playerView(room, 0, 301_000).proposal;
    if (!prop) throw new Error("no proposal");
    playerAccept(room, 0, true, 301_100, prop.id);
    playerAccept(room, 1, true, 301_100, prop.id);
    for (let t = 0; t < 6; t++) {
      playerMove(room, 0, "D", 302_000 + t * 3000);
      playerMove(room, 1, "D", 302_000 + t * 3000);
      tick(room, 302_000 + t * 3000 + 1500);
    }
    playerMove(room, 0, "C", 330_000); // B never answers turn 7
    endGame(room, 340_000);
    const marks = room.players[0].marks.slice(10);
    expect(marks).toEqual([0, 0, 0, 0, 0, 0, "s", "s", "s", "s"]);
    expect(room.players[1].marks.slice(10)).toEqual(marks);
    expect(room.players[0].total).toBe(0);
  });
});

describe("6. no new players after start", () => {
  it("fillBots does nothing after start", () => {
    const room = createRoom("T", "h", 1, 0);
    addPlayer(room, "A", "a", null, 0);
    startRoom(room);
    fillBots(room, 50, 0);
    expect(room.players).toHaveLength(1);
  });
});

describe("7. irrevocable partner consent", () => {
  function propRoom() {
    const room = createRoom("T", "h", 7, 0);
    addPlayer(room, "A", "a", null, 0);
    addPlayer(room, "B", "b", null, 0);
    startRoom(room);
    room.game = 3;
    startGame(room, 0);
    tick(room, 1000);
    const pr = [...room.props.values()][0];
    if (!pr) throw new Error("no proposal");
    return { room, pr };
  }
  it("first answer is final", () => {
    const { room, pr } = propRoom();
    playerAccept(room, 0, true, 1100, pr.id);
    playerAccept(room, 0, false, 1200, pr.id);
    expect(pr.accA ?? pr.accB).toBe(true);
    expect(room.props.has(pr.id)).toBe(true);
  });
  it("ignores answers for another proposal and expired proposals", () => {
    const { room, pr } = propRoom();
    playerAccept(room, 0, false, 1100, pr.id + 999);
    expect([pr.accA, pr.accB]).toEqual([null, null]);
    playerAccept(room, 0, true, 21_500, pr.id);
    expect(room.matches.size).toBe(0);
  });
});

describe("8. architect phrases", () => {
  it("contains only phrases verified at 320px", () => {
    for (const p of [...ARCH_COOP, ...ARCH_CHEAT]) expect(p).not.toBe("Сертифицируемся на Senior в одном потоке");
    expect(ARCH_COOP).not.toContain("Подхвачу задачу, если заболеешь");
    expect(ARCH_CHEAT).not.toContain("Я не против, просто не согласовано");
  });
});

describe("9. block count wording", () => {
  it("declines блок", () => {
    expect(blocksPhrase(1)).toBe("1 скрытый блок");
    expect(blocksPhrase(3)).toBe("3 скрытых блока");
    expect(blocksPhrase(5)).toBe("5 скрытых блоков");
    expect(stagesFor(undefined, 2)[4].text[0]).toContain("2 скрытых блока");
    expect(stagesFor("architects", 4)[4].text[0]).toContain("4 скрытых блока");
  });
  it("player view reports formed block count", () => {
    const room = createRoom("T", "h", 1, 0);
    for (let i = 0; i < 6; i++) addPlayer(room, `P${i}`, `${i}`, null, 0);
    startRoom(room);
    expect(playerView(room, 0, 0).blocks).toBe(3);
  });
});

describe("10. strategy data", () => {
  function finishedRoom() {
    const room = createRoom("EV", "h", 3, 0);
    room.eventId = "event-1234";
    addPlayer(room, "Аня", "a", null, 0);
    fillBots(room, 4, 0);
    startRoom(room);
    startGame(room, 0);
    playerMove(room, 0, "C", 100);
    tick(room, 5000);
    finishRoom(room, 60_000);
    return room;
  }
  it("records real players only, with bot partner actions and no names", () => {
    const rec = eventRecord(finishedRoom(), "online", 70_000);
    if (!rec) throw new Error("no record");
    expect(rec.realPlayers).toBe(1);
    expect(rec.players).toHaveLength(1);
    const turns = rec.players[0].turns;
    expect(turns).toHaveLength(10);
    expect(turns[0]).toMatchObject({ game: 0, turn: 0, partnerType: "bot", action: "C", scoreBefore: 0 });
    expect(turns[0].partnerStrategy).not.toBeNull();
    expect(turns[0].decisionMs).toBe(100);
    expect(turns.at(-1)?.action).toBe("skip");
    expect(JSON.stringify(rec)).not.toContain("Аня");
  });
  it("logs proposal decisions", () => {
    const room = createRoom("T", "h", 7, 0);
    addPlayer(room, "A", "a", null, 0);
    addPlayer(room, "B", "b", null, 0);
    startRoom(room);
    room.game = 3;
    startGame(room, 0);
    tick(room, 1000);
    const id = playerView(room, 0, 1000).proposal?.id;
    playerAccept(room, 0, false, 2000, id);
    expect(room.log.props.map((p) => [p.pid, p.decision, p.partnerDecision, p.paired, p.partnerType]).sort((x, y) => Number(x[0]) - Number(y[0]))).toEqual([
      [0, "decline", "timeout", false, "human"],
      [1, "timeout", "decline", false, "human"],
    ]);
    expect(room.log.props.find((p) => p.pid === 0)?.decisionMs).toBe(1000);
  });
  it("appends events, keeps earlier ones and skips duplicates", () => {
    const dir = mkdtempSync(join(tmpdir(), "strat-"));
    const room = finishedRoom();
    persistFinished(room, 70_000, dir);
    room.logged = false;
    persistFinished(room, 80_000, dir); // repeated finish → duplicate ignored
    const other = finishedRoom();
    other.eventId = "event-5678";
    persistFinished(other, 90_000, dir);
    const training = eventRecord(finishedRoom(), "training", 1, "train-abcdefgh");
    if (!training) throw new Error("no record");
    expect(saveEvent(training, dir)).toBe(true);
    expect(saveEvent(training, dir)).toBe(false);
    const lines = readEvents(dir).trim().split("\n").map((l) => JSON.parse(l) as { eventId: string; mode: string });
    expect(lines.map((l) => [l.eventId, l.mode])).toEqual([["event-1234", "online"], ["event-5678", "online"], ["train-abcdefgh", "training"]]);
    // a fresh process re-reads ids from the file
    globalThis.__strategySeen = undefined;
    expect(saveEvent(training, dir)).toBe(false);
    expect(readFileSync(join(dir, "strategies.jsonl"), "utf8").trim().split("\n")).toHaveLength(3);
  });
});

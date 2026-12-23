import { describe, expect, it } from "vitest";
import { addPlayer, gamesFor, botMove, cooperationPercent, craftiestPlayers, createRoom, endGame, fillBots, hostView, HOUSE, payoff, playerAccept, playerMove, playerView, startGame, startRoom, tick } from "@/lib/game";

describe("rules", () => {
  it("payoffs", () => {
    expect(payoff("C", "C")).toEqual([2, 2]);
    expect(payoff("D", "D")).toEqual([0, 0]);
    expect(payoff("C", "D")).toEqual([-1, 3]);
  });
  it("detective exploits a pushover", () => {
    const r = { seed: 1 };
    expect(botMove("detective", ["C", "D", "C", "C"], ["C", "C", "C", "C"], r)).toBe("D");
    expect(botMove("copykitten", ["C", "C"], ["D", "D"], r)).toBe("D");
  });
  it("pairs only within a block, 600-player full run finishes", () => {
    const now = 1_000_000;
    const room = createRoom("T", "h", 42, now);
    addPlayer(room, "Аня", "a", null, now);
    fillBots(room, 600, now);
    startRoom(room);
    for (let g = 0; g < 9; g++) {
      startGame(room, now);
      for (const m of room.matches.values()) if (m.b >= 0) expect(room.players[m.a].block).toBe(room.players[m.b].block);
      tick(room, now + 5000);
      endGame(room, now + 200_000);
    }
    expect(room.phase).toBe("finished");
    const v = playerView(room, 0, now);
    expect(v.final?.hist.length).toBe(90);
    expect(v.final?.totalPlayers).toBe(600);
  });
  it("red cross only for cheating a cooperator", () => {
    const now = 0;
    const room = createRoom("T", "h", 1, now);
    addPlayer(room, "A", "a", null, now);
    addPlayer(room, "B", "b", "coop", now);
    startRoom(room);
    startGame(room, now);
    const m = [...room.matches.values()][0];
    if (m.a === 0) m.ca = "D";
    else m.cb = "D";
    tick(room, now + 2000);
    expect(room.players[0].marks).toEqual([3]);
    expect(room.players[1].marks).toEqual([-1]);
  });
});

describe("bot partner choice", () => {
  it("bots decide in 5–10 s and accept about 70% of proposals", () => {
    const now = 0;
    const room = createRoom("T", "h", 7, now);
    fillBots(room, 600, now);
    startRoom(room);
    for (let g = 0; g < 3; g++) endGame(room, 0), startGame(room, 0);
    room.game = 3;
    startGame(room, now);
    tick(room, now + 1000);
    const props = [...room.props.values()];
    expect(props.length).toBeGreaterThan(100);
    for (const p of props) {
      expect(p.atA).toBeDefined();
      if (p.atA === undefined) throw new Error("Missing bot decision time");
      expect(p.atA - p.created).toBeGreaterThanOrEqual(5000);
      expect(p.atA - p.created).toBeLessThanOrEqual(10000);
    }
    tick(room, now + 4999);
    expect(room.props.size).toBe(props.length);
    const yes = props.flatMap((p) => [p.yesA, p.yesB]).filter(Boolean).length / (props.length * 2);
    expect(yes).toBeGreaterThan(0.62);
    expect(yes).toBeLessThan(0.78);
  });
});

describe("partner refusals", () => {
  it("excludes rejected partners from availability and never pairs them again in the same game", () => {
    const room = createRoom("T", "h", 7, 0);
    addPlayer(room, "A", "a", null, 0);
    addPlayer(room, "B", "b", null, 0);
    startRoom(room);
    room.game = 3;
    startGame(room, 0);
    tick(room, 1000);
    expect(room.props.size).toBe(1);
    playerAccept(room, 0, false, 1001);
    expect(playerView(room, 0, 1001).free).toBe(0);
    tick(room, 30_000);
    expect(room.props.size).toBe(0);
    expect(room.matches.size).toBe(0);
    endGame(room, 120_000);
    expect(room.players[0].gameScores[3]).toBe(0);
    expect(room.players[0].hist.every((h) => h.o === "none")).toBe(true);
    startGame(room, 121_000);
    tick(room, 122_000);
    expect(room.props.size).toBe(1);
  });

  it("does not bypass bot refusals when finishing games", () => {
    const room = createRoom("T", "h", 7, 0);
    addPlayer(room, "A", "a", "coop", 0);
    addPlayer(room, "B", "b", "coop", 0);
    startRoom(room);
    room.game = 3;
    startGame(room, 0);
    tick(room, 1000);
    playerAccept(room, 0, false, 1001);
    endGame(room, 120_000);
    expect(room.players.map((p) => p.total)).toEqual([0, 0]);
  });
});

describe("final prizes and distributions", () => {
  function resultRoom() {
    const room = createRoom("T", "h", 7, 0);
    for (let i = 0; i < 4; i++) addPlayer(room, `P${i}`, `${i}`, null, 0);
    room.players.forEach((p, i) => { p.block = i < 3 ? 0 : 1; p.total = i < 3 ? 70 : 190; });
    room.phase = "finished";
    return room;
  }

  it("awards Самый хитрый to the overall score leader from a losing block", () => {
    const room = resultRoom();
    expect(craftiestPlayers(room).map((p) => p.id)).toEqual([3]);
    expect(hostView(room, 0).final?.craftiest).toEqual([{ name: "P3", total: 190 }]);
    expect(playerView(room, 3, 0).final?.isCraftiest).toBe(true);
    expect(playerView(room, 3, 0).final?.inTop3).toBe(false);
  });

  it("does not duplicate the winning block's first place", () => {
    const room = resultRoom();
    room.players[0].total = 200;
    expect(craftiestPlayers(room)).toEqual([]);
    expect(hostView(room, 0).final?.craftiest).toEqual([]);
  });

  it("uses ten identical global bins in every block and includes global extrema", () => {
    const room = resultRoom();
    room.players[0].total = -10;
    const final = hostView(room, 0).final;
    if (!final) throw new Error("Missing final");
    const labels = final.blocks[0].hist.map((h) => h.label);
    expect(labels).toHaveLength(10);
    expect(labels[0]).toBe("-10…10");
    expect(labels[9]).toBe("170…190");
    for (const block of final.blocks) expect(block.hist.map((h) => h.label)).toEqual(labels);
    expect(final.blocks[0].hist[0].count).toBe(1);
    expect(final.blocks[1].hist[9].count).toBe(1);
    expect(final.blocks.map((b) => b.hist.reduce((sum, h) => sum + h.count, 0))).toEqual([3, 1]);
    expect(playerView(room, 3, 0).final?.histogram.map((h) => h.label)).toEqual(labels);
  });
});

describe("single-player launch and paced simulation", () => {
  it("TG-MATCH-008: the house bot keeps one masked name for the whole match, in both online modes", () => {
    for (const theme of [undefined, "architects"] as const) {
      const room = createRoom("DFE3N", "h", 12345, 0);
      if (theme) room.theme = theme;
      addPlayer(room, "Юрий", "a", null, 0);
      startRoom(room);
      startGame(room, 0);
      const match = [...room.matches.values()][0];
      expect(match.b).toBe(HOUSE);
      const name = playerView(room, 0, 0).match?.oppName;
      expect(name).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
      let now = 0;
      for (let turn = 0; turn < 5; turn++) {
        // before the move, while waiting for the bot, during the reveal and after a reload (a fresh view)
        expect(playerView(room, 0, now).match?.oppName).toBe(name);
        playerMove(room, 0, turn % 2 ? "D" : "C", now);
        expect(playerView(room, 0, now).match?.oppName).toBe(name);
        now += 2500;
        tick(room, now);
        expect(playerView(room, 0, now).match?.oppName).toBe(name);
        now += 1500;
        tick(room, now);
      }
      expect(match.turn).toBe(5);
      expect(match.b).toBe(HOUSE);
      // reading the view must not advance the room's random sequence
      const seed = room.seed;
      playerView(room, 0, now);
      expect(room.seed).toBe(seed);
    }
  });

  it("keeps an empty room in the lobby", () => {
    const room = createRoom("T", "h", 1, 0);
    startRoom(room);
    expect(room.phase).toBe("lobby");
    expect(room.version).toBe(1);
  });

  it("starts with one player paired with Copycat", () => {
    const room = createRoom("T", "h", 1, 0);
    addPlayer(room, "A", "a", null, 0);
    startRoom(room);
    expect(room.phase).toBe("brief");
    startGame(room, 0);
    const match = [...room.matches.values()][0];
    expect(match.b).toBe(HOUSE);
    expect(playerView(room, 0, 0).match?.oppName).not.toMatch(/Copycat|бот/i);
    playerMove(room, 0, "C", 0);
    expect(room.players[0].total).toBe(0);
    tick(room, 2000);
    expect(room.players[0].total).toBe(2);
    playerMove(room, 0, "D", 3000);
    tick(room, 5000);
    playerMove(room, 0, "C", 6000);
    tick(room, 8000);
    expect(room.players[0].hist.map((h) => h.o)).toEqual(["cc", "dc", "cd"]);
  });

  it("delays every bot turn by 1000–2000 ms after the reveal", () => {
    const room = createRoom("T", "h", 1, 0);
    fillBots(room, 2, 0);
    startRoom(room);
    startGame(room, 0);
    const match = [...room.matches.values()][0];
    for (let turn = 0; turn < 10; turn++) {
      const start = match.revealUntil;
      expect(match.nextBotAt - start).toBeGreaterThanOrEqual(1000);
      expect(match.nextBotAt - start).toBeLessThanOrEqual(2000);
      tick(room, match.nextBotAt - 1);
      expect(match.turn).toBe(turn);
      tick(room, match.nextBotAt);
      expect(match.turn).toBe(turn + 1);
    }
  });

  it("does not instantaneously finish unplayed bot turns at the deadline", () => {
    const room = createRoom("T", "h", 1, 0);
    fillBots(room, 2, 0);
    startRoom(room);
    startGame(room, 0);
    endGame(room, 60_000);
    expect(room.players.map((p) => p.total)).toEqual([0, 0]);
    expect(room.movesGame[0]).toBe(0);
  });

  it("uses actual decisions for cooperation and excludes timeout placeholders", () => {
    const room = createRoom("T", "h", 1, 0);
    addPlayer(room, "A", "a", null, 0);
    addPlayer(room, "B", "b", null, 0);
    startRoom(room);
    startGame(room, 0);
    expect(cooperationPercent(0, 0)).toBeNull();
    playerMove(room, 0, "C", 0);
    playerMove(room, 1, "C", 0);
    let view = hostView(room, 0);
    expect(view.movesGame[0]).toBe(2);
    expect(cooperationPercent(view.coopGame[0], view.movesGame[0])).toBe(100);
    playerMove(room, 0, "C", 1000);
    playerMove(room, 1, "D", 1000);
    endGame(room, 60_000);
    view = hostView(room, 60_000);
    expect(view.movesGame[0]).toBe(4);
    expect(cooperationPercent(view.coopGame[0], view.movesGame[0])).toBe(75);
  });
});

import { botMove as _bm, botName as _bn, FIRST_NAMES, LAST_NAMES } from "@/lib/game";
describe("sly bot and masked names", () => {
  it("sly copies then cheats on the last turn", () => {
    const r = { seed: 1 };
    expect(_bm("sly", [], [], r)).toBe("C");
    expect(_bm("sly", ["C"], ["D"], r)).toBe("D");
    const nine = Array(9).fill("C");
    expect(_bm("sly", nine, nine, r)).toBe("D");
  });
  it("40 first and last names, bot name has no strategy", () => {
    expect(FIRST_NAMES.length).toBe(40);
    expect(LAST_NAMES.length).toBe(40);
    const n = _bn({ seed: 5 });
    expect(n.split(" ").length).toBe(2);
  });
});

describe("host block count", async () => {
  const { setBlocks } = await import("@/lib/game");
  it("splits players into the host-chosen number of blocks", () => {
    const room = createRoom("T", "h", 3, 0);
    fillBots(room, 100, 0);
    setBlocks(room, 3);
    startRoom(room);
    expect(new Set(room.players.map((p) => p.block)).size).toBe(3);
  });
});


describe("architects stage four schedule", () => {
  function roomFor(theme?: "architects") {
    const room = createRoom("SCHEDULE", "h", 7, 0);
    if (theme) room.theme = theme;
    addPlayer(room, "A", "a", null, 0);
    startRoom(room);
    return room;
  }

  it("has only games six and seven in stage four", () => {
    expect(gamesFor("architects").filter((g) => g.stage === 4).map((g) => g.n)).toEqual([6, 7]);
    const room = roomFor("architects");
    for (let game = 0; game < 7; game++) {
      expect(room.game).toBe(game);
      startGame(room, game * 200_000);
      endGame(room, game * 200_000 + 120_000);
      expect(room.phase).toBe(game === 6 ? "finished" : "brief");
    }
    const final = playerView(room, 0, 2_000_000).final;
    expect(final?.gameScores).toHaveLength(7);
    expect(final?.hist).toHaveLength(70);
    expect(final?.blockGame).toHaveLength(7);
  });

  it("gives games six and seven two minutes, like games four and five", () => {
    const room = roomFor("architects");
    for (const game of [3, 4, 5, 6]) {
      room.game = game;
      startGame(room, 1_000_000);
      expect(room.endsAt - room.startedAt).toBe(120_000);
      tick(room, 1_119_999);
      expect(room.phase).toBe("playing");
      tick(room, 1_120_000);
      expect(room.phase).toBe(game === 6 ? "finished" : "brief");
    }
  });

  it("preserves nine games and one-minute stage four for online and training", () => {
    const room = roomFor();
    expect(gamesFor()).toHaveLength(9);
    expect(gamesFor().filter((g) => g.stage === 4).map((g) => [g.n, g.dur])).toEqual([[6, 60], [7, 60], [8, 60], [9, 60]]);
    for (const game of [5, 6, 7, 8]) {
      room.game = game;
      startGame(room, 0);
      expect(room.endsAt).toBe(60_000);
      endGame(room, 60_000);
      expect(room.phase).toBe(game === 8 ? "finished" : "brief");
    }
  });
});

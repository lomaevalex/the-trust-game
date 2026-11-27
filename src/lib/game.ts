// Pure game engine shared by the server (multiplayer rooms) and the client (training).
// All randomness goes through the room's seeded PRNG.

export type Move = "C" | "D";
export type Arch = "copycat" | "cheat" | "coop" | "grudger" | "detective" | "copykitten" | "random" | "sly";
export const ARCHS: Arch[] = ["copycat", "cheat", "coop", "grudger", "detective", "copykitten", "random", "sly"];
export const ARCH_LABEL: Record<Arch, string> = {
  copycat: "Copycat",
  cheat: "Always Cheat",
  coop: "Always Cooperate",
  grudger: "Grudger",
  detective: "Detective",
  copykitten: "Copykitten",
  random: "Random",
  sly: "Sly",
};

export const FIRST_NAMES = ["James","Olivia","Liam","Emma","Noah","Ava","Ethan","Sophia","Mason","Isabella","Lucas","Mia","Oliver","Amelia","Jacob","Harper","Logan","Evelyn","Henry","Abigail","Jack","Emily","Leo","Ella","Daniel","Grace","Samuel","Chloe","Owen","Lily","Ryan","Hannah","Nathan","Zoe","Caleb","Nora","Adam","Ruby","Max","Alice"];
export const LAST_NAMES = ["Smith","Johnson","Brown","Taylor","Miller","Wilson","Moore","Clark","Lewis","Walker","Hall","Allen","Young","King","Wright","Scott","Green","Baker","Adams","Nelson","Carter","Mitchell","Roberts","Turner","Phillips","Campbell","Parker","Evans","Edwards","Collins","Stewart","Morris","Murphy","Cook","Rogers","Morgan","Cooper","Reed","Bailey","Bell"];
/** Masked human-looking name so opponents cannot read a bot's strategy. */
export function botName(r: { seed: number }): string {
  return `${FIRST_NAMES[Math.floor(rnd(r) * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(rnd(r) * LAST_NAMES.length)]}`;
}

export const TURNS = 10;
export const BLOCKS = 6;
export const REP_LEN = 15;
export const MAX_PLAYERS = 600;
export const HOUSE = -1;

export function payoff(a: Move, b: Move): [number, number] {
  if (a === "C" && b === "C") return [2, 2];
  if (a === "D" && b === "D") return [0, 0];
  return a === "C" ? [-1, 3] : [3, -1];
}

export type Kind = "random" | "rep" | "choice";
export interface GameCfg {
  n: number;
  stage: 1 | 2 | 3 | 4;
  kind: Kind;
  dur: number;
  hist: number;
}
export const GAMES: GameCfg[] = [
  { n: 1, stage: 1, kind: "random", dur: 60, hist: 0 },
  { n: 2, stage: 2, kind: "rep", dur: 60, hist: 10 },
  { n: 3, stage: 2, kind: "rep", dur: 60, hist: 15 },
  { n: 4, stage: 3, kind: "choice", dur: 120, hist: 15 },
  { n: 5, stage: 3, kind: "choice", dur: 120, hist: 15 },
  { n: 6, stage: 4, kind: "choice", dur: 60, hist: 15 },
  { n: 7, stage: 4, kind: "choice", dur: 60, hist: 15 },
  { n: 8, stage: 4, kind: "choice", dur: 60, hist: 15 },
  { n: 9, stage: 4, kind: "choice", dur: 60, hist: 15 },
];

export const STAGES: Record<number, { title: string; text: string[] }> = {
  1: {
    title: "Этап 1. Введение",
    text: [
      "Каждый ход вы выбираете: «Сотрудничать» или «Обмануть».",
      "Если оба сотрудничают: +2 / +2. Оба обманывают: 0 / 0. Вы сотрудничаете, а вас обманули: −1 вам, +3 обманщику.",
      "Игра 1 длится 10 ходов, на игру даётся 1 минута: не успели сделать 10 ходов — оставшиеся ходы принесут вам 0 баллов.",
    ],
  },
  2: {
    title: "Этап 2. Репутация",
    text: [
      "Теперь вы видите репутацию соперника — сколько баллов он получил за последние ходы (справа — самые последние).",
      "+3 (красный) — обманул сотрудничавшего, +2 (зелёный) — взаимное сотрудничество, 0 (жёлтый) — взаимный обман, −1 (серый) — его обманули.",
      "Ваши ходы тоже формируют вашу репутацию.",
      "По таким правилам вы играете 2 игры. Игры 2 и 3 длятся 10 ходов, на каждую даётся 1 минута.",
    ],
  },
  3: {
    title: "Этап 3. Выбор партнёров",
    text: [
      "Теперь вы видите репутацию партнёра до того, как играть с ним. И можете отказаться от игры с ним (от игры с вами тоже могут отказаться).",
      "Отказ возвращает обоих в поиск нового партнера. Не нашли пару за 2 минуты — получаете 0 баллов.",
      "По таким правилам вы играете 2 игры. Игры 4 и 5 длятся 10 ходов, на каждую даётся 2 минуты.",
    ],
  },
  4: {
    title: "Этап 4. Блоки игроков",
    text: [
      "Раскрываем секрет: с самого начала все игроки были разделены на 6 скрытых блоков, и пары составлялись только внутри своего блока. Сумма баллов блока: равна сумме баллов всех его игроков.",
      "Условие победы: побеждают ТОП-3 игрока из блока с максимальной суммой баллов — самые мудрые из самого сотрудничающего блока.",
      "Формат раундов: Игры 6–9 проходят по правилам выбора партнёра, длительность каждой — 1 минута.",
    ],
  },
};

export type GameTheme = "architects" | undefined;

const ARCHITECT_GAMES: GameCfg[] = GAMES.slice(0, 7).map((game) =>
  game.stage === 4 ? { ...game, dur: 120 } : game,
);
const ARCHITECT_STAGES: typeof STAGES = {
  ...STAGES,
  4: {
    ...STAGES[4],
    text: STAGES[4].text.map((text, i) => i === 2
      ? "Формат раундов: Игры 6 и 7 проходят по правилам выбора партнёра, длительность каждой — 2 минуты."
      : text),
  },
};

/** Mode-specific schedule shared by the engine and all game screens. */
export function gamesFor(theme?: GameTheme): GameCfg[] {
  return theme === "architects" ? ARCHITECT_GAMES : GAMES;
}

export function stagesFor(theme?: GameTheme): typeof STAGES {
  return theme === "architects" ? ARCHITECT_STAGES : STAGES;
}

/** I-perspective outcome: "cd" = I cooperated, they cheated. */
export type Outcome = "cc" | "cd" | "dc" | "dd" | "none";
export interface Turn {
  g: number;
  o: Outcome;
  p: number;
  t?: 1; // timeout
}

export interface Player {
  id: number;
  name: string;
  token: string;
  bot: Arch | null;
  block: number;
  total: number;
  gameScores: number[];
  hist: Turn[];
  marks: number[]; // points earned per turn
  matchId: number | null;
  propId: number | null;
  done: boolean;
  poolSince: number;
}

export interface Match {
  id: number;
  a: number;
  b: number;
  turn: number;
  ca: Move | null;
  cb: Move | null;
  ma: Move[];
  mb: Move[];
  repA: number[];
  repB: number[];
  revealUntil: number;
  nextBotAt: number;
  botbot: boolean;
  over: boolean;
}

export interface Proposal {
  id: number;
  a: number;
  b: number;
  accA: boolean | null;
  accB: boolean | null;
  created: number;
  /** bot decision: time and answer (bots accept 70% after 5–10 s) */
  atA?: number;
  atB?: number;
  yesA?: boolean;
  yesB?: boolean;
}

export interface Snap {
  t: number;
  g: number;
  q: number[]; // min,p10,p25,p50,p75,p90,max
  blocks: number[];
}

export type Phase = "lobby" | "brief" | "playing" | "finished";

export interface Room {
  code: string;
  hostToken: string;
  phase: Phase;
  game: number;
  endsAt: number;
  startedAt: number;
  version: number;
  seed: number;
  players: Player[];
  byToken: Map<string, number>;
  byName: Map<string, number>;
  matches: Map<number, Match>;
  props: Map<number, Proposal>;
  declined: Set<string>;
  nextId: number;
  snaps: Snap[];
  blockGame: number[][];
  coopGame: number[];
  movesGame: number[];
  lastSnapAt: number;
  lastMatchAt: number;
  createdAt: number;
  lastActiveAt: number;
  blocks: number;
  theme?: "architects";
}

// ---------- PRNG ----------
export function rnd(r: { seed: number }): number {
  let t = (r.seed = (r.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle<T>(r: { seed: number }, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd(r) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function botMove(a: Arch, mine: Move[], theirs: Move[], r: { seed: number }): Move {
  const n = mine.length;
  const last = theirs[n - 1];
  switch (a) {
    case "copycat":
      return n === 0 ? "C" : last;
    case "cheat":
      return "D";
    case "coop":
      return "C";
    case "grudger":
      return theirs.includes("D") ? "D" : "C";
    case "detective":
      if (n < 4) return (["C", "D", "C", "C"] as Move[])[n];
      return theirs.slice(0, 4).includes("D") ? last : "D";
    case "copykitten":
      return n >= 2 && theirs[n - 1] === "D" && theirs[n - 2] === "D" ? "D" : "C";
    case "random":
      return rnd(r) < 0.5 ? "C" : "D";
    case "sly":
      if (n >= TURNS - 1) return "D";
      return n === 0 ? "C" : last;
  }
}

// ---------- room lifecycle ----------
export function createRoom(code: string, hostToken: string, seed: number, now: number): Room {
  return {
    code,
    hostToken,
    phase: "lobby",
    game: 0,
    endsAt: 0,
    startedAt: 0,
    version: 1,
    seed,
    players: [],
    byToken: new Map(),
    byName: new Map(),
    matches: new Map(),
    props: new Map(),
    declined: new Set(),
    nextId: 1,
    snaps: [],
    blockGame: [],
    coopGame: [],
    movesGame: [],
    lastSnapAt: 0,
    lastMatchAt: 0,
    createdAt: now,
    lastActiveAt: now,
    blocks: BLOCKS,
  };
}

function smallestBlock(room: Room): number {
  const c = new Array(BLOCKS).fill(0);
  for (const p of room.players) c[p.block]++;
  const nb = Math.max(1, c.filter((x) => x > 0).length);
  if (nb < BLOCKS) c.fill(Infinity, nb);
  let best = 0;
  for (let i = 1; i < BLOCKS; i++) if (c[i] < c[best]) best = i;
  return best;
}

export function addPlayer(room: Room, name: string, token: string, bot: Arch | null, now: number): Player {
  const p: Player = {
    id: room.players.length,
    name,
    token,
    bot,
    block: room.phase === "lobby" ? 0 : smallestBlock(room),
    total: 0,
    gameScores: new Array(gamesFor(room.theme).length).fill(0),
    hist: [],
    marks: [],
    matchId: null,
    propId: null,
    done: room.phase === "playing" && gamesFor(room.theme)[room.game].kind !== "choice",
    poolSince: now,
  };
  // late joiner in a fixed-pair game: record empty turns at game end via done flag
  room.players.push(p);
  room.byToken.set(token, p.id);
  if (!bot) room.byName.set(name.toLowerCase(), p.id);
  room.version++;
  return p;
}

export function fillBots(room: Room, upTo: number, now: number) {
  let i = room.players.length;
  while (room.players.length < upTo) {
    const arch = ARCHS[Math.floor(rnd(room) * ARCHS.length)];
    i++;
    addPlayer(room, botName(room), `bot-${room.code}-${i}`, arch, now);
  }
}

export function setBlocks(room: Room, n: number) {
  if (room.phase !== "lobby") return;
  room.blocks = Math.max(1, Math.min(BLOCKS, Math.round(n)));
  room.version++;
}

export function startRoom(room: Room) {
  if (room.phase !== "lobby" || room.players.length === 0) return;
  const order = shuffle(room, room.players.map((p) => p.id));
  // small rooms: use fewer blocks so people play each other, not only house bots
  const nb = Math.max(1, Math.min(room.blocks, Math.floor(order.length / 2)));
  order.forEach((id, i) => (room.players[id].block = i % nb));
  room.phase = "brief";
  room.game = 0;
  room.version++;
}

const isBot = (room: Room, id: number) => id === HOUSE || room.players[id].bot !== null;
const archOf = (room: Room, id: number): Arch => (id === HOUSE ? "copycat" : room.players[id].bot ?? "copycat");

function repOf(room: Room, id: number): number[] {
  return id === HOUSE ? [] : room.players[id].marks.slice(-REP_LEN);
}

function beginTurn(room: Room, m: Match, now: number) {
  m.ca = isBot(room, m.a) ? botMove(archOf(room, m.a), m.ma, m.mb, room) : null;
  m.cb = isBot(room, m.b) ? botMove(archOf(room, m.b), m.mb, m.ma, room) : null;
  m.nextBotAt = isBot(room, m.a) || isBot(room, m.b)
    ? Math.max(now, m.revealUntil) + 1000 + Math.floor(rnd(room) * 1001)
    : 0;
}

function createMatch(room: Room, a: number, b: number, now: number) {
  const m: Match = {
    id: room.nextId++,
    a,
    b,
    turn: 0,
    ca: null,
    cb: null,
    ma: [],
    mb: [],
    repA: repOf(room, a),
    repB: repOf(room, b),
    revealUntil: 0,
    nextBotAt: 0,
    botbot: isBot(room, a) && isBot(room, b),
    over: false,
  };
  room.matches.set(m.id, m);
  room.players[a].matchId = m.id;
  if (b !== HOUSE) room.players[b].matchId = m.id;
  beginTurn(room, m, now);
}

function record(room: Room, id: number, me: Move, opp: Move, p: number) {
  if (id === HOUSE) return;
  const pl = room.players[id];
  const o = (me === "C" ? (opp === "C" ? "cc" : "cd") : opp === "C" ? "dc" : "dd") as Outcome;
  pl.hist.push({ g: room.game, o, p });
  pl.marks.push(p);
  if (pl.marks.length > 40) pl.marks.splice(0, pl.marks.length - 40);
  pl.total += p;
  pl.gameScores[room.game] += p;
}

function finishMatch(room: Room, m: Match) {
  m.over = true;
  for (const id of [m.a, m.b]) {
    if (id === HOUSE) continue;
    const p = room.players[id];
    p.matchId = null;
    p.done = true;
  }
  room.matches.delete(m.id);
}

function resolveTurn(room: Room, m: Match, now: number) {
  const a = m.ca, b = m.cb;
  if (a === null || b === null) return;
  const [pa, pb] = payoff(a, b);
  record(room, m.a, a, b, pa);
  record(room, m.b, b, a, pb);
  room.coopGame[room.game] = (room.coopGame[room.game] ?? 0) + (m.a !== HOUSE && a === "C" ? 1 : 0) + (m.b !== HOUSE && b === "C" ? 1 : 0);
  room.movesGame[room.game] = (room.movesGame[room.game] ?? 0) + Number(m.a !== HOUSE) + Number(m.b !== HOUSE);
  m.ma.push(a);
  m.mb.push(b);
  m.turn++;
  m.revealUntil = now + 1000;
  room.version++;
  if (m.turn >= TURNS) finishMatch(room, m);
  else beginTurn(room, m, now);
}

function stepMatch(room: Room, m: Match, now: number) {
  if (m.over || m.ca === null || m.cb === null) return;
  if (now < Math.max(m.nextBotAt, m.revealUntil)) return;
  resolveTurn(room, m, now);
}

export function startGame(room: Room, now: number) {
  const cfg = gamesFor(room.theme)[room.game];
  room.matches.clear();
  room.props.clear();
  room.declined.clear();
  room.coopGame[room.game] = 0;
  room.movesGame[room.game] = 0;
  for (const p of room.players) {
    p.matchId = null;
    p.propId = null;
    p.done = false;
    p.poolSince = now;
  }
  if (cfg.kind !== "choice") {
    const byBlock: number[][] = Array.from({ length: BLOCKS }, () => []);
    for (const p of room.players) byBlock[p.block].push(p.id);
    for (const ids of byBlock) {
      shuffle(room, ids);
      for (let i = 0; i + 1 < ids.length; i += 2) createMatch(room, ids[i], ids[i + 1], now);
      if (ids.length % 2) createMatch(room, ids[ids.length - 1], HOUSE, now);
    }
  }
  room.phase = "playing";
  room.startedAt = now;
  room.endsAt = now + cfg.dur * 1000;
  room.lastSnapAt = 0;
  room.version++;
  snapshot(room, now);
}

const pairKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);

function matchmake(room: Room, now: number) {
  const pools: number[][] = Array.from({ length: BLOCKS }, () => []);
  for (const p of room.players)
    if (!p.done && p.matchId === null && p.propId === null) pools[p.block].push(p.id);
  for (const pool of pools) {
    shuffle(room, pool);
    const used = new Set<number>();
    for (let i = 0; i < pool.length; i++) {
      const a = pool[i];
      if (used.has(a)) continue;
      const pa = room.players[a];
      let partner = -2;
      for (let j = i + 1; j < pool.length; j++) {
        const b = pool[j];
        if (used.has(b)) continue;
        if (room.declined.has(pairKey(a, b))) continue;
        partner = b;
        break;
      }
      if (partner === -2) continue;
      used.add(a);
      used.add(partner);
      const pr: Proposal = { id: room.nextId++, a, b: partner, accA: null, accB: null, created: now };
      if (pa.bot) {
        pr.atA = now + 5000 + rnd(room) * 5000;
        pr.yesA = rnd(room) < BOT_ACCEPT;
      }
      if (room.players[partner].bot) {
        pr.atB = now + 5000 + rnd(room) * 5000;
        pr.yesB = rnd(room) < BOT_ACCEPT;
      }
      room.props.set(pr.id, pr);
      pa.propId = pr.id;
      if (partner !== HOUSE) room.players[partner].propId = pr.id;
    }
  }
  room.version++;
}

export const BOT_ACCEPT = 0.7;

function settleProposal(room: Room, pr: Proposal, now: number) {
  if (pr.accA === null && pr.atA !== undefined && now >= pr.atA) pr.accA = pr.yesA!;
  if (pr.accB === null && pr.atB !== undefined && now >= pr.atB) pr.accB = pr.yesB!;
  const declined = pr.accA === false || pr.accB === false || now - pr.created > 20_000;
  const accepted = pr.accA === true && pr.accB === true;
  if (!declined && !accepted) return;
  room.props.delete(pr.id);
  for (const id of [pr.a, pr.b]) {
    if (id === HOUSE) continue;
    room.players[id].propId = null;
  }
  if (accepted && !declined) createMatch(room, pr.a, pr.b, now);
  else {
    room.declined.add(pairKey(pr.a, pr.b));
    for (const id of [pr.a, pr.b]) if (id !== HOUSE) room.players[id].poolSince = now;
  }
  room.version++;
}

function quant(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(q * (sorted.length - 1)))];
}

function snapshot(room: Room, now: number) {
  room.lastSnapAt = now;
  const totals = room.players.map((p) => p.total).sort((a, b) => a - b);
  const blocks = blockTotals(room);
  room.snaps.push({
    t: room.snaps.length,
    g: room.game,
    q: [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map((q) => quant(totals, q)),
    blocks,
  });
  if (room.snaps.length > 600) room.snaps.splice(0, room.snaps.length - 600);
}

export function blockTotals(room: Room): number[] {
  const b = new Array(BLOCKS).fill(0);
  for (const p of room.players) b[p.block] += p.total;
  return b;
}

export function endGame(room: Room, now: number) {
  if (room.phase !== "playing") return;
  for (const m of [...room.matches.values()]) {
    // current turn: whoever didn't answer while the other cooperated gets a red cross
    const sides: [number, Move | null, Move | null][] = [
      [m.a, m.ca, m.cb],
      [m.b, m.cb, m.ca],
    ];
    for (const [id, mine, theirs] of sides) {
      if (id === HOUSE) continue;
      const p = room.players[id];
      if (mine === null) p.marks.push(0);
      for (let t = m.turn; t < TURNS; t++) p.hist.push({ g: room.game, o: "dd", p: 0, t: 1 });
    }
    finishMatch(room, m);
  }
  for (const p of room.players) {
    if (p.hist.filter((h) => h.g === room.game).length === 0)
      for (let t = 0; t < TURNS; t++) p.hist.push({ g: room.game, o: "none", p: 0 });
    p.done = true;
    p.propId = null;
  }
  room.props.clear();
  room.blockGame[room.game] = blockTotals(room);
  snapshot(room, now);
  if (room.game >= gamesFor(room.theme).length - 1) room.phase = "finished";
  else {
    room.phase = "brief";
    room.game++;
  }
  room.version++;
}

export function finishRoom(room: Room, now: number) {
  if (room.phase === "playing") endGame(room, now);
  room.phase = "finished";
  room.version++;
}

export function tick(room: Room, now: number) {
  if (room.phase !== "playing") return;
  for (const m of [...room.matches.values()]) stepMatch(room, m, now);
  if (gamesFor(room.theme)[room.game].kind === "choice") {
    for (const pr of [...room.props.values()]) settleProposal(room, pr, now);
    if (now - room.lastMatchAt >= 1000) {
      room.lastMatchAt = now;
      matchmake(room, now);
    }
  }
  if (now - room.lastSnapAt >= 3000) snapshot(room, now);
  if (now >= room.endsAt) endGame(room, now);
}

// ---------- player actions ----------
export function playerMove(room: Room, pid: number, move: Move, now: number) {
  tick(room, now);
  const p = room.players[pid];
  if (p.matchId === null) return;
  const m = room.matches.get(p.matchId);
  if (!m) return;
  if (m.a === pid && m.ca === null) m.ca = move;
  else if (m.b === pid && m.cb === null) m.cb = move;
  room.version++;
  tick(room, now);
}

export function playerAccept(room: Room, pid: number, yes: boolean, now: number) {
  const p = room.players[pid];
  if (p.propId === null) return;
  const pr = room.props.get(p.propId);
  if (!pr) return;
  if (pr.a === pid) pr.accA = yes;
  else pr.accB = yes;
  room.version++;
  tick(room, now);
}

// ---------- views ----------
export interface LastTurn {
  turn: number;
  me: Move;
  opp: Move;
  pm: number;
  po: number;
}
export interface PlayerView {
  theme?: "architects";
  phase: Phase;
  game: number;
  now: number;
  endsAt: number;
  name: string;
  total: number;
  gameScore: number;
  block: number | null;
  status: "idle" | "match" | "proposal" | "searching" | "done";
  match: null | {
    turn: number;
    oppName: string | null;
    oppRep: number[] | null;
    waiting: boolean; // I chose, waiting for opponent
    revealUntil: number;
  };
  last: LastTurn | null;
  gameTurns: Turn[];
  proposal: null | { id: number; oppRep: number[]; myAcc: boolean | null };
  myRep: number[];
  free: number;
  final: FinalStats | null;
}

export interface FinalStats {
  hist: Turn[];
  gameScores: number[];
  blockGame: number[];
  blockRank: number;
  blockTotals: number[];
  blockSizes: number[];
  histogram: { label: string; count: number; mine: boolean }[];
  rankInBlock: number;
  blockSize: number;
  rankAll: number;
  totalPlayers: number;
  winnerBlock: number;
  inTop3: boolean;
  isCraftiest: boolean;
  leaderboard: LeaderRow[];
  myRank: (LeaderRow & { rank: number })[];
}

export interface LeaderRow { id: number; name: string; block: number; total: number }

export function leaderboard(room: Room, n = 20): LeaderRow[] {
  return [...room.players]
    .sort((a, b) => b.total - a.total || a.id - b.id)
    .slice(0, n)
    .map((p) => ({ id: p.id, name: p.name, block: p.block, total: p.total }));
}

/** Player's place with neighbours (3 rows); empty when player is within top n. */
export function rankWindow(room: Room, pid: number, n = 20): (LeaderRow & { rank: number })[] {
  const all = [...room.players].sort((a, b) => b.total - a.total || a.id - b.id);
  const i = all.findIndex((p) => p.id === pid);
  if (i < n) return [];
  const start = Math.max(0, Math.min(i - 1, all.length - 3));
  return all.slice(start, start + 3).map((p, k) => ({ id: p.id, name: p.name, block: p.block, total: p.total, rank: start + k + 1 }));
}

export function histogram(values: number[], bins: number, mark?: number, range?: [number, number]) {
  if (!values.length && !range) return [];
  const [min, max] = range ?? [Math.min(...values), Math.max(...values)];
  const w = max > min ? (max - min) / bins : 1;
  const boundary = (i: number) => Math.round(min + i * w);
  const out = Array.from({ length: bins }, (_, i) => ({
    label: `${boundary(i)}…${boundary(i + 1)}`,
    count: 0,
    mine: false,
  }));
  const index = (v: number) => Math.max(0, Math.min(bins - 1, Math.floor((v - min) / w)));
  for (const v of values) out[index(v)].count++;
  if (mark !== undefined) out[index(mark)].mine = true;
  return out;
}

export function cooperationPercent(cooperated: number, made: number): number | null {
  return made > 0 ? Math.round((cooperated / made) * 100) : null;
}

export function craftiestPlayer(room: Room): Player | null {
  const best = [...room.players].sort((a, b) => b.total - a.total || a.id - b.id)[0];
  return best && best.block !== winnerBlock(room) ? best : null;
}

function scoreRange(room: Room): [number, number] {
  const values = room.players.map((p) => p.total);
  return values.length ? [Math.min(...values), Math.max(...values)] : [0, 0];
}

export function winnerBlock(room: Room): number {
  const t = blockTotals(room);
  const used = new Set(room.players.map((p) => p.block));
  let best = -1;
  for (let i = 0; i < BLOCKS; i++) if (used.has(i) && (best < 0 || t[i] > t[best])) best = i;
  return Math.max(0, best);
}
export function blockTop3(room: Room, block: number) {
  return room.players
    .filter((p) => p.block === block)
    .sort((a, b) => b.total - a.total)
    .slice(0, 3)
    .map((p) => ({ name: p.name, total: p.total, id: p.id }));
}

function finalFor(room: Room, p: Player): FinalStats {
  const totals = blockTotals(room);
  const sortedBlocks = [...totals].sort((a, b) => b - a);
  const mates = room.players.filter((x) => x.block === p.block);
  const wb = winnerBlock(room);
  return {
    hist: p.hist,
    gameScores: p.gameScores,
    blockGame: room.blockGame.map((b) => b[p.block]),
    blockSizes: totals.map((_, b) => room.players.filter((x) => x.block === b).length),
    blockRank: sortedBlocks.indexOf(totals[p.block]) + 1,
    blockTotals: totals,
    histogram: histogram(
      mates.map((x) => x.total),
      10,
      p.total,
      scoreRange(room),
    ),
    rankInBlock: mates.filter((x) => x.total > p.total).length + 1,
    blockSize: mates.length,
    rankAll: room.players.filter((x) => x.total > p.total).length + 1,
    totalPlayers: room.players.length,
    winnerBlock: wb,
    inTop3: blockTop3(room, wb).some((x) => x.id === p.id),
    isCraftiest: craftiestPlayer(room)?.id === p.id,
    leaderboard: leaderboard(room),
    myRank: rankWindow(room, p.id),
  };
}

export function playerView(room: Room, pid: number, now: number): PlayerView {
  const p = room.players[pid];
  const cfg = gamesFor(room.theme)[room.game];
  const lastT = (() => {
    const own = p.hist.filter((h) => h.g === room.game);
    return own;
  })();
  let match: PlayerView["match"] = null;
  let last: LastTurn | null = null;
  let proposal: PlayerView["proposal"] = null;
  let status: PlayerView["status"] = "idle";
  if (room.phase === "playing") {
    if (p.matchId !== null && room.matches.get(p.matchId)) {
      const m = room.matches.get(p.matchId)!;
      const amA = m.a === pid;
      const opp = amA ? m.b : m.a;
      const mine = amA ? m.ca : m.cb;
      status = "match";
      match = {
        turn: m.turn,
        oppName: opp === HOUSE ? botName({ seed: m.id * 7919 + room.seed }) : room.players[opp].name,
        oppRep: cfg.hist ? (amA ? m.repB : m.repA).slice(-cfg.hist) : null,
        waiting: mine !== null && !isBot(room, pid),
        revealUntil: m.revealUntil,
      };
    } else if (p.propId !== null && room.props.get(p.propId)) {
      const pr = room.props.get(p.propId)!;
      const amA = pr.a === pid;
      status = "proposal";
      proposal = { id: pr.id, oppRep: repOf(room, amA ? pr.b : pr.a).slice(-cfg.hist), myAcc: amA ? pr.accA : pr.accB };
    } else status = p.done ? "done" : "searching";
  }
  // last resolved turn of this game for the reveal animation
  if (lastT.length && room.phase === "playing") {
    const h = lastT[lastT.length - 1];
    if (h.o !== "none" && !h.t) {
      const me: Move = h.o[0] === "c" ? "C" : "D";
      const opp: Move = h.o[1] === "c" ? "C" : "D";
      last = { turn: lastT.length, me, opp, pm: h.p, po: payoff(opp, me)[0] };
    }
  }
  return {
    ...(room.theme ? { theme: room.theme } : {}),
    phase: room.phase,
    game: room.game,
    now,
    endsAt: room.endsAt,
    name: p.name,
    total: p.total,
    gameScore: p.gameScores[room.game] ?? 0,
    block: cfg.stage >= 4 || room.phase === "finished" ? p.block : null,
    status,
    match,
    last,
    gameTurns: lastT,
    proposal,
    myRep: repOf(room, pid),
    free:
      status === "searching"
        ? room.players.filter((x) => x.id !== pid && x.block === p.block && !x.done && x.matchId === null && x.propId === null && !room.declined.has(pairKey(pid, x.id))).length
        : 0,
    final: room.phase === "finished" ? finalFor(room, p) : null,
  };
}

export interface HostView {
  theme?: "architects";
  code: string;
  blocks: number;
  phase: Phase;
  game: number;
  now: number;
  endsAt: number;
  version: number;
  humans: string[];
  bots: number;
  blockSizes: number[];
  snaps: Snap[];
  blockGame: number[][];
  blockNow: number[];
  coopGame: number[];
  movesGame: number[];
  active: number;
  done: number;
  final: null | {
    winnerBlock: number;
    top3: { name: string; total: number }[];
    craftiest: { name: string; total: number } | null;
    blocks: { total: number; hist: { label: string; count: number; mine: boolean }[] }[];
    leaderboard: LeaderRow[];
  };
}

export function hostView(room: Room, now: number): HostView {
  const blockSizes = new Array(BLOCKS).fill(0);
  for (const p of room.players) blockSizes[p.block]++;
  const totals = blockTotals(room);
  let final: HostView["final"] = null;
  if (room.phase === "finished") {
    const wb = winnerBlock(room);
    final = {
      winnerBlock: wb,
      top3: blockTop3(room, wb).map(({ name, total }) => ({ name, total })),
      craftiest: (() => {
        const p = craftiestPlayer(room);
        return p ? { name: p.name, total: p.total } : null;
      })(),
      leaderboard: leaderboard(room),
      blocks: totals.map((total, b) => ({
        total,
        hist: histogram(
          room.players.filter((p) => p.block === b).map((p) => p.total),
          10,
          undefined,
          scoreRange(room),
        ),
      })),
    };
  }
  return {
    ...(room.theme ? { theme: room.theme } : {}),
    code: room.code,
    blocks: room.blocks,
    phase: room.phase,
    game: room.game,
    now,
    endsAt: room.endsAt,
    version: room.version,
    humans: room.players.filter((p) => !p.bot).map((p) => p.name),
    bots: room.players.filter((p) => p.bot).length,
    blockSizes,
    snaps: room.snaps,
    blockGame: room.blockGame,
    blockNow: totals,
    coopGame: room.coopGame,
    movesGame: room.movesGame,
    active: room.matches.size,
    done: room.players.filter((p) => p.done).length,
    final,
  };
}

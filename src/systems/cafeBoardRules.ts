// Cafe Cinnamon's table games: Four in a Row and Tic-tac-toe against a
// villager. Board logic adapted from The SHED's cafe games (grid, drop row,
// line check); the villager's play is Pet Village's own, so the game works
// solo. Pure: no Phaser, no clock; randomness comes in as a function.

export type BoardGame = 'fourInARow' | 'ticTacToe';
export type BoardDifficulty = 'easy' | 'normal' | 'hard';
/** 1 = you, 2 = the villager, 0 = empty. */
export type Mark = 0 | 1 | 2;
export type Winner = 1 | 2 | 'draw';

export const BOARD_GRIDS: Record<BoardGame, { width: number; height: number; need: number }> = {
  fourInARow: { width: 7, height: 6, need: 4 },
  ticTacToe: { width: 3, height: 3, need: 3 },
};

export const BOARD_GAME_LABELS: Record<BoardGame, string> = {
  fourInARow: 'Four in a Row',
  ticTacToe: 'Tic-tac-toe',
};

export const BOARD_DIFFICULTY_LABELS: Record<BoardDifficulty, string> = {
  easy: 'Easy',
  normal: 'Normal',
  hard: 'Hard',
};

/** Coins and happiness for a win, and the coins a draw still pays. Held to the economy band in gameEnergy.test.ts. */
export const BOARD_REWARDS: Record<BoardGame, Record<BoardDifficulty, { coins: number; happiness: number; drawCoins: number }>> = {
  fourInARow: {
    easy: { coins: 7, happiness: 5, drawCoins: 2 },
    normal: { coins: 13, happiness: 8, drawCoins: 4 },
    hard: { coins: 24, happiness: 12, drawCoins: 6 },
  },
  ticTacToe: {
    easy: { coins: 4, happiness: 3, drawCoins: 1 },
    normal: { coins: 7, happiness: 5, drawCoins: 2 },
    hard: { coins: 12, happiness: 8, drawCoins: 3 },
  },
};

export type BoardState = {
  game: BoardGame;
  cells: Mark[];
  turn: 1 | 2;
  winner: Winner | null;
  /** The winning line's cells, for highlighting. */
  line: number[] | null;
  last: number | null;
};

export function newBoard(game: BoardGame, first: 1 | 2 = 1): BoardState {
  const { width, height } = BOARD_GRIDS[game];
  return { game, cells: Array.from({ length: width * height }, () => 0 as Mark), turn: first, winner: null, line: null, last: null };
}

const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
] as const;

/** The run of `need` or more matching marks through `index`, or null. */
export function lineThrough(cells: readonly Mark[], width: number, height: number, index: number, need: number): number[] | null {
  const mark = cells[index];
  if (!mark) return null;
  const x0 = index % width;
  const y0 = Math.floor(index / width);
  for (const [dx, dy] of DIRECTIONS) {
    const run = [index];
    for (const sign of [1, -1]) {
      let x = x0 + dx * sign;
      let y = y0 + dy * sign;
      while (x >= 0 && x < width && y >= 0 && y < height && cells[y * width + x] === mark) {
        run.push(y * width + x);
        x += dx * sign;
        y += dy * sign;
      }
    }
    if (run.length >= need) return run.sort((a, b) => a - b);
  }
  return null;
}

/** The row a disc dropped into `column` lands on, or null when the column is full. */
export function dropRow(cells: readonly Mark[], column: number): number | null {
  const { width, height } = BOARD_GRIDS.fourInARow;
  if (column < 0 || column >= width) return null;
  for (let row = height - 1; row >= 0; row--) if (cells[row * width + column] === 0) return row;
  return null;
}

/**
 * Legal moves. Four in a Row moves are columns (0–6); Tic-tac-toe moves are
 * cells (0–8).
 */
export function legalMoves(state: Pick<BoardState, 'game' | 'cells' | 'winner'>): number[] {
  if (state.winner !== null) return [];
  if (state.game === 'fourInARow') {
    const out: number[] = [];
    for (let c = 0; c < BOARD_GRIDS.fourInARow.width; c++) if (dropRow(state.cells, c) !== null) out.push(c);
    return out;
  }
  return state.cells.flatMap((cell, i) => (cell === 0 ? [i] : []));
}

/** The cell a move fills, or null if it isn't legal. */
export function cellFor(state: Pick<BoardState, 'game' | 'cells'>, move: number): number | null {
  if (state.game === 'fourInARow') {
    const row = dropRow(state.cells, move);
    return row === null ? null : row * BOARD_GRIDS.fourInARow.width + move;
  }
  return Number.isInteger(move) && move >= 0 && move < state.cells.length && state.cells[move] === 0 ? move : null;
}

/** Play `move` for whoever's turn it is. Illegal moves and finished games return the state unchanged. */
export function play(state: BoardState, move: number): BoardState {
  if (state.winner !== null) return state;
  const cell = cellFor(state, move);
  if (cell === null) return state;
  const { width, height, need } = BOARD_GRIDS[state.game];
  const cells = [...state.cells];
  cells[cell] = state.turn;
  const line = lineThrough(cells, width, height, cell, need);
  const full = cells.every((c) => c !== 0);
  return {
    ...state,
    cells,
    last: cell,
    turn: state.turn === 1 ? 2 : 1,
    winner: line ? state.turn : full ? 'draw' : null,
    line,
  };
}

// ── The villager ─────────────────────────────────────────────────────────────

/**
 * How the villager plays at each difficulty: how far it looks ahead, and how
 * often it plays a random legal move instead — which is what makes Easy and
 * Normal beatable and keeps Hard from being a wall.
 */
export const VILLAGER_PLAY: Record<BoardGame, Record<BoardDifficulty, { depth: number; slip: number }>> = {
  fourInARow: {
    easy: { depth: 1, slip: 0.45 },
    normal: { depth: 3, slip: 0.15 },
    hard: { depth: 5, slip: 0.04 },
  },
  ticTacToe: {
    easy: { depth: 1, slip: 0.5 },
    normal: { depth: 2, slip: 0.25 },
    hard: { depth: 9, slip: 0.12 },
  },
};

const WIN_SCORE = 1_000_000;

/** Static score for Four in a Row from `me`'s side: centre control and open windows. */
function scoreFour(cells: readonly Mark[], me: 1 | 2): number {
  const { width, height } = BOARD_GRIDS.fourInARow;
  const them = me === 1 ? 2 : 1;
  let score = 0;
  for (let y = 0; y < height; y++) {
    const c = cells[y * width + 3];
    if (c === me) score += 3;
    else if (c === them) score -= 3;
  }
  const windowScore = (mine: number, theirs: number) => {
    if (mine > 0 && theirs > 0) return 0;
    if (mine === 3) return 6;
    if (mine === 2) return 2;
    if (theirs === 3) return -8;
    if (theirs === 2) return -2;
    return 0;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (const [dx, dy] of DIRECTIONS) {
        const ex = x + dx * 3;
        const ey = y + dy * 3;
        if (ex < 0 || ex >= width || ey < 0 || ey >= height) continue;
        let mine = 0;
        let theirs = 0;
        for (let k = 0; k < 4; k++) {
          const v = cells[(y + dy * k) * width + (x + dx * k)];
          if (v === me) mine++;
          else if (v === them) theirs++;
        }
        score += windowScore(mine, theirs);
      }
    }
  }
  return score;
}

/** Negamax with alpha-beta. Returns the score from the side to move's view. */
function negamax(state: BoardState, depth: number, alpha: number, beta: number): number {
  if (state.winner !== null) {
    if (state.winner === 'draw') return 0;
    // The side that just moved won, so the side to move lost; prefer later losses / sooner wins.
    return -(WIN_SCORE + depth);
  }
  const mover = state.turn;
  if (depth === 0) return state.game === 'fourInARow' ? scoreFour(state.cells, mover) : 0;
  let best = -Infinity;
  for (const move of orderedMoves(state)) {
    const value = -negamax(play(state, move), depth - 1, -beta, -alpha);
    if (value > best) best = value;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/** Centre-first move order: better pruning, and ties go to the centre. */
function orderedMoves(state: BoardState): number[] {
  const moves = legalMoves(state);
  if (state.game === 'fourInARow') return moves.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
  const rank = (i: number) => (i === 4 ? 0 : i % 2 === 0 ? 1 : 2);
  return moves.sort((a, b) => rank(a) - rank(b));
}

/** The move that wins on the spot for whoever is to move, if there is one. */
export function winningMove(state: BoardState): number | null {
  for (const move of legalMoves(state)) if (play(state, move).winner === state.turn) return move;
  return null;
}

/**
 * The villager's move. It always takes a win on the spot and (above Easy)
 * blocks one; otherwise it searches `depth` plies, except that with chance
 * `slip` it plays a random legal move.
 */
export function villagerMove(state: BoardState, difficulty: BoardDifficulty, random: () => number = Math.random): number {
  const moves = legalMoves(state);
  if (moves.length === 0) throw new Error('No legal moves');
  const win = winningMove(state);
  if (win !== null) return win;
  if (difficulty !== 'easy') {
    const theirs = winningMove({ ...state, turn: state.turn === 1 ? 2 : 1 });
    if (theirs !== null && moves.includes(theirs)) return theirs;
  }
  const { depth, slip } = VILLAGER_PLAY[state.game][difficulty];
  if (random() < slip) return moves[Math.min(moves.length - 1, Math.floor(random() * moves.length))]!;
  let best = -Infinity;
  let bestMoves: number[] = [];
  for (const move of orderedMoves(state)) {
    const value = -negamax(play(state, move), depth - 1, -Infinity, Infinity);
    if (value > best) {
      best = value;
      bestMoves = [move];
    } else if (value === best) {
      bestMoves.push(move);
    }
  }
  return bestMoves[Math.min(bestMoves.length - 1, Math.floor(random() * bestMoves.length))]!;
}

/** What a finished game pays you. */
export function boardReward(game: BoardGame, difficulty: BoardDifficulty, winner: Winner): { coins: number; happiness: number } {
  const r = BOARD_REWARDS[game][difficulty];
  if (winner === 1) return { coins: r.coins, happiness: r.happiness };
  if (winner === 'draw') return { coins: r.drawCoins, happiness: 1 };
  return { coins: 0, happiness: 0 };
}

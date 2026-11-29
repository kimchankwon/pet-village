import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_GRIDS,
  BOARD_REWARDS,
  boardReward,
  dropRow,
  legalMoves,
  lineThrough,
  newBoard,
  play,
  villagerMove,
  winningMove,
  type BoardDifficulty,
  type BoardGame,
  type BoardState,
  type Mark,
} from './cafeBoardRules';
import { nextRandom } from './petFlapRules';

const seeded = (seed: number) => {
  let s = seed;
  return () => {
    const r = nextRandom(s);
    s = r.seed;
    return r.value;
  };
};

const playAll = (game: BoardGame, moves: number[], first: 1 | 2 = 1) => moves.reduce(play, newBoard(game, first));

test('four in a row: discs drop to the lowest empty row', () => {
  let s = newBoard('fourInARow');
  assert.equal(dropRow(s.cells, 3), 5);
  s = play(s, 3);
  assert.equal(s.cells[5 * 7 + 3], 1);
  assert.equal(dropRow(s.cells, 3), 4);
  s = play(s, 3);
  assert.equal(s.cells[4 * 7 + 3], 2);
});

test('four in a row: a full column refuses more discs', () => {
  const s = playAll('fourInARow', [0, 0, 0, 0, 0, 0]);
  assert.equal(dropRow(s.cells, 0), null);
  assert.equal(play(s, 0), s);
  assert.ok(!legalMoves(s).includes(0));
});

test('four in a row: wins across, down and on both diagonals', () => {
  // Across: you play 0,1,2,3 on the bottom row; the villager stacks on 6.
  assert.equal(playAll('fourInARow', [0, 6, 1, 6, 2, 6, 3]).winner, 1);
  // Down.
  assert.equal(playAll('fourInARow', [2, 3, 2, 3, 2, 3, 2]).winner, 1);
  // Rising diagonal (/) for you.
  assert.equal(playAll('fourInARow', [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]).winner, 1);
  // Falling diagonal (\) for you.
  assert.equal(playAll('fourInARow', [6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3]).winner, 1);
});

test('the winning line is reported for highlighting', () => {
  const s = playAll('fourInARow', [0, 6, 1, 6, 2, 6, 3]);
  assert.deepEqual(s.line, [35, 36, 37, 38]);
});

test('a finished game takes no more moves', () => {
  const s = playAll('ticTacToe', [0, 3, 1, 4, 2]);
  assert.equal(s.winner, 1);
  assert.deepEqual(legalMoves(s), []);
  assert.equal(play(s, 8), s);
});

test('tic-tac-toe: a full board with no line is a draw', () => {
  // X O X / X O O / O X X
  const s = playAll('ticTacToe', [0, 1, 2, 4, 3, 5, 7, 6, 8]);
  assert.equal(s.winner, 'draw');
  assert.equal(s.line, null);
});

test('lineThrough ignores empty cells and short runs', () => {
  const cells: Mark[] = [1, 1, 0, 0, 0, 0, 0, 0, 0];
  assert.equal(lineThrough(cells, 3, 3, 2, 3), null);
  assert.equal(lineThrough(cells, 3, 3, 0, 3), null);
});

test('the villager always takes a win on the spot, at every difficulty', () => {
  // Villager (2) has three across the bottom of Four in a Row; column 3 wins.
  const four = playAll('fourInARow', [0, 4, 0, 5, 1, 6], 1);
  const villagerTurn: BoardState = { ...four, turn: 2 };
  assert.equal(winningMove(villagerTurn), 3);
  for (const d of ['easy', 'normal', 'hard'] as BoardDifficulty[]) {
    for (let seed = 1; seed <= 20; seed++) assert.equal(villagerMove(villagerTurn, d, seeded(seed)), 3);
  }
});

test('above Easy the villager blocks your win on the spot', () => {
  // You (1) have 0,1,2 on the bottom row; the villager must play 3.
  const s = playAll('fourInARow', [0, 0, 1, 1, 2]);
  assert.equal(s.turn, 2);
  for (const d of ['normal', 'hard'] as BoardDifficulty[]) {
    for (let seed = 1; seed <= 20; seed++) assert.equal(villagerMove(s, d, seeded(seed)), 3);
  }
  // Tic-tac-toe: you hold 0 and 1, so 2 must be blocked.
  const t = playAll('ticTacToe', [0, 4, 1]);
  for (let seed = 1; seed <= 20; seed++) assert.equal(villagerMove(t, 'hard', seeded(seed)), 2);
});

test('hard tic-tac-toe never loses when it does not slip', () => {
  const never = () => 0.999; // above every slip chance
  // Every opening and reply you could make, against perfect play.
  const explore = (s: BoardState): void => {
    if (s.winner !== null) {
      assert.notEqual(s.winner, 1, `you beat a perfect villager: ${s.cells.join('')}`);
      return;
    }
    if (s.turn === 2) explore(play(s, villagerMove(s, 'hard', never)));
    else for (const m of legalMoves(s)) explore(play(s, m));
  };
  explore(newBoard('ticTacToe', 1));
});

/** A simple player for the beatability checks: win, block, else prefer the centre. */
function simplePlayer(s: BoardState, random: () => number): number {
  const win = winningMove(s);
  if (win !== null) return win;
  const block = winningMove({ ...s, turn: 2 });
  if (block !== null && legalMoves(s).includes(block)) return block;
  const moves = legalMoves(s);
  if (s.game === 'fourInARow') {
    moves.sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3) + (random() - 0.5) * 2.5);
    return moves[0]!;
  }
  if (moves.includes(4)) return 4;
  return moves[Math.floor(random() * moves.length)]!;
}

function winRate(game: BoardGame, difficulty: BoardDifficulty, games = 60): number {
  let wins = 0;
  for (let seed = 1; seed <= games; seed++) {
    const random = seeded(seed * 7919);
    let s = newBoard(game, seed % 2 === 0 ? 1 : 2);
    while (s.winner === null) s = play(s, s.turn === 1 ? simplePlayer(s, random) : villagerMove(s, difficulty, random));
    if (s.winner === 1) wins++;
  }
  return wins / games;
}

test('a simple player beats Easy often, Normal sometimes, and Hard less than Normal', () => {
  for (const game of ['fourInARow', 'ticTacToe'] as BoardGame[]) {
    const easy = winRate(game, 'easy');
    const normal = winRate(game, 'normal');
    const hard = winRate(game, 'hard');
    assert.ok(easy >= 0.5, `${game} easy win rate ${easy}`);
    assert.ok(normal > 0.1, `${game} normal win rate ${normal}`);
    assert.ok(hard > 0, `${game} hard should still be beatable (${hard})`);
    assert.ok(easy > normal && normal >= hard, `${game}: ${easy} / ${normal} / ${hard}`);
  }
});

test('a win pays the table, a draw pays a little, a loss pays nothing', () => {
  for (const game of Object.keys(BOARD_GRIDS) as BoardGame[]) {
    for (const d of ['easy', 'normal', 'hard'] as BoardDifficulty[]) {
      const r = BOARD_REWARDS[game][d];
      assert.equal(boardReward(game, d, 1).coins, r.coins);
      assert.equal(boardReward(game, d, 'draw').coins, r.drawCoins);
      assert.ok(r.drawCoins < r.coins);
      assert.equal(boardReward(game, d, 2).coins, 0);
    }
  }
});

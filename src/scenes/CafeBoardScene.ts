import Phaser from 'phaser';
import { addMiniGameHeader, cardButton, panelScale, uiPx } from '../systems/miniGameHeader';
import { sceneUiScale } from '../systems/hudLayout';
import { layBackdrop, prepareArt } from '../sprites';
import { State } from '../systems/GameState';
import {
  BOARD_DIFFICULTY_LABELS,
  BOARD_GAME_LABELS,
  BOARD_GRIDS,
  BOARD_REWARDS,
  cellFor,
  newBoard,
  play,
  villagerMove,
  type BoardDifficulty,
  type BoardGame,
  type BoardState,
} from '../systems/cafeBoardRules';
import { BOARD_GAME_ENERGY_COST, GAME_MIN_ENERGY, tooTiredMessage } from '../systems/gameEnergy';
import { petTextureKey } from '../systems/pets';
import { Menu, toast } from '../systems/UI';
import { isUiBlocked } from '../systems/nav';
import { markAsUi } from '../systems/cameraZoom';
import { hapticFeedback } from '../embed/nativeBridge';
import { BODY_FONT, hue, TINT } from '../ui/theme';

const FONT = { fontFamily: BODY_FONT, fontStyle: 'bold', fontSize: '14px', color: TINT.ink };
const YOU = 0xffd05a;
const CINNA = 0xff9fb9;
const BOARD_BG = 0x92a8d1;
const BOARD_EDGE = 0x6f7fb3;
const HOLE = 0xfdf6e3;
/** Whoever didn't start last game starts the next one. */
const NEXT_FIRST_KEY = 'cafeBoardNextFirst';
const VILLAGER_THINK_MS = 520;

type Mode = 'pick' | 'yourTurn' | 'theirTurn' | 'over';

/**
 * Cafe Cinnamon's table: Four in a Row or Tic-tac-toe against Cinna. The rules
 * and Cinna's play live in cafeBoardRules; this scene draws the board, takes
 * taps and pays out through GameState.
 */
export class CafeBoardScene extends Phaser.Scene {
  private mode: Mode = 'pick';
  private menuOpen = false;
  private reopeningPicker = false;
  private ignoreClicksUntil = 0;
  private boardGame: BoardGame = 'fourInARow';
  private difficulty: BoardDifficulty = 'easy';
  private board!: BoardState;
  private k = 1;

  private boardX = 0;
  private boardY = 0;
  private cell = 64;
  private layer!: Phaser.GameObjects.Container;
  private statusText!: Phaser.GameObjects.Text;
  private modeText!: Phaser.GameObjects.Text;
  private backBtn!: Phaser.GameObjects.Text;
  private headerBottom = 0;

  constructor() {
    super('CafeBoard');
  }

  create() {
    prepareArt(this);
    this.mode = 'pick';
    this.menuOpen = false;
    this.ignoreClicksUntil = 0;
    const viewW = this.cameras.main.width;
    const k = sceneUiScale(this.scale);
    this.k = k;
    layBackdrop(this, 'cafe', { floor: this.cameras.main.height * 0.72 });

    const header = addMiniGameHeader(this, {
      title: 'CAFE TABLE',
      onBack: () => {
        this.ignoreClicksUntil = this.time.now + 150;
        this.requestLeave();
      },
      isBlocked: () => this.menuOpen,
    });
    this.backBtn = header.back;
    this.headerBottom = header.bottom;

    this.statusText = this.add
      .text(viewW / 2, header.bottom + 16 * k, '', { ...FONT, fontSize: uiPx(18, k), color: TINT.ink, align: 'center' })
      .setOrigin(0.5, 0)
      .setScrollFactor(0);
    this.modeText = this.add
      .text(k > 1 ? header.right : viewW - 52, k > 1 ? header.back.y + header.back.height / 2 : 16, '', {
        ...FONT,
        fontSize: uiPx(14, k),
        color: TINT.ink,
      })
      .setOrigin(1, k > 1 ? 0.5 : 0)
      .setScrollFactor(0);
    this.layer = this.add.container(0, 0);
    markAsUi(this, header.title, this.backBtn, this.statusText, this.modeText);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.onTap(pointer.x, pointer.y));
    this.time.addEvent({ delay: 60_000, loop: true, callback: () => State.tickDecay() });
    this.openGameMenu();
  }

  // ── Picking ────────────────────────────────────────────────────────────────

  private openGameMenu() {
    this.mode = 'pick';
    this.menuOpen = true;
    this.reopeningPicker = false;
    const rested = State.hasEnergy(GAME_MIN_ENERGY.CafeBoard);
    const pickGame = (game: BoardGame) => ({
      label: `${BOARD_GAME_LABELS[game]} · from ${BOARD_GAME_ENERGY_COST[game].easy} energy`,
      disabled: !State.hasEnergy(BOARD_GAME_ENERGY_COST[game].easy),
      onSelect: () => {
        this.boardGame = game;
        this.reopeningPicker = true;
        this.time.delayedCall(0, () => this.openDifficultyMenu());
      },
    });
    const menu = new Menu(this, 'Play Cinna', [pickGame('fourInARow'), pickGame('ticTacToe')], {
      subtitle: rested
        ? 'Win for coins · a draw still pays a little'
        : `Too tired to play. ${GAME_MIN_ENERGY.CafeBoard} energy needed. Tuck ${State.data.petName || 'your pet'} into bed!`,
    });
    menu.onClose = () => this.afterPickerClosed();
  }

  private openDifficultyMenu() {
    this.mode = 'pick';
    this.menuOpen = true;
    this.reopeningPicker = false;
    const option = (difficulty: BoardDifficulty) => {
      const cost = BOARD_GAME_ENERGY_COST[this.boardGame][difficulty];
      const tired = !State.hasEnergy(cost);
      const win = BOARD_REWARDS[this.boardGame][difficulty].coins;
      return {
        label: `${BOARD_DIFFICULTY_LABELS[difficulty]} · ${cost} energy · win ${win} coins${tired ? ' (too tired)' : ''}`,
        disabled: tired,
        onSelect: () => this.begin(difficulty),
      };
    };
    const menu = new Menu(this, BOARD_GAME_LABELS[this.boardGame], [option('easy'), option('normal'), option('hard')], {
      subtitle: this.boardGame === 'fourInARow' ? 'Drop discs · four in a line wins' : 'Three in a line wins',
    });
    menu.onClose = () => this.afterPickerClosed();
  }

  private afterPickerClosed() {
    this.menuOpen = false;
    this.ignoreClicksUntil = this.time.now + 250;
    // Picking a game closes this menu and opens the next one; only a real
    // dismissal (no menu up again, nothing reopening) walks back out.
    this.time.delayedCall(0, () => {
      if (this.mode === 'pick' && !this.reopeningPicker && !this.menuOpen) this.leave();
    });
  }

  private begin(difficulty: BoardDifficulty) {
    const cost = BOARD_GAME_ENERGY_COST[this.boardGame][difficulty];
    if (!State.hasEnergy(cost)) {
      this.menuOpen = false;
      this.reopeningPicker = true;
      this.time.delayedCall(0, () => this.openDifficultyMenu());
      return;
    }
    State.spendEnergy(cost);
    this.difficulty = difficulty;
    this.menuOpen = false;
    const first = (this.registry.get(NEXT_FIRST_KEY) as 1 | 2 | undefined) ?? 1;
    this.registry.set(NEXT_FIRST_KEY, first === 1 ? 2 : 1);
    this.board = newBoard(this.boardGame, first);
    this.modeText.setText(BOARD_DIFFICULTY_LABELS[difficulty]);
    this.layoutBoard();
    this.drawBoard();
    toast(this, this.cameras.main.width / 2, this.boardY - 24 * this.k, `-${cost} energy`, TINT.ink);
    this.nextTurn();
  }

  // ── Board ─────────────────────────────────────────────────────────────────

  private sideBySide() {
    const { width, height } = this.cameras.main;
    return width > height * 1.2;
  }

  private layoutBoard() {
    const viewW = this.cameras.main.width;
    const viewH = this.cameras.main.height;
    const { width, height } = BOARD_GRIDS[this.boardGame];
    const pad = 16 * this.k;
    if (this.sideBySide()) {
      const tall = viewH - 52 * this.k;
      this.cell = Math.floor(Math.min((this.boardGame === 'fourInARow' ? 84 : 150) * this.k, tall / height, (viewW * 0.5) / width));
      this.boardX = Math.round(viewW * 0.58 - (this.cell * width) / 2);
      this.boardY = Math.round((viewH - this.cell * height) / 2);
      this.statusText.setOrigin(0.5, 0).setX(this.boardX / 2 + 18 * this.k);
      return;
    }
    const top = this.headerBottom + 84 * this.k;
    const maxCell = this.boardGame === 'fourInARow' ? 84 : 150;
    // Cinna and her name sit under the board, so keep ~120 UI px for them.
    const fitW = (viewW - pad * 2) / width;
    const fitH = (viewH - top - 150 * this.k) / height;
    this.cell = Math.floor(Math.min(maxCell * this.k, fitW, fitH));
    const boardW = this.cell * width;
    const boardH = this.cell * height;
    this.boardX = Math.round((viewW - boardW) / 2);
    this.boardY = Math.round(top + Math.max(0, (viewH - top - 150 * this.k - boardH) / 3));
  }

  private drawBoard() {
    this.layer.removeAll(true);
    const { width, height } = BOARD_GRIDS[this.boardGame];
    const c = this.cell;
    const g = this.add.graphics();
    this.layer.add(g);
    const x0 = this.boardX;
    const y0 = this.boardY;
    if (this.boardGame === 'fourInARow') {
      g.fillStyle(BOARD_EDGE).fillRoundedRect(x0 - 10, y0 - 10, c * width + 20, c * height + 20, 14);
      g.fillStyle(BOARD_BG).fillRoundedRect(x0 - 6, y0 - 6, c * width + 12, c * height + 12, 12);
      for (let i = 0; i < width * height; i++) {
        const cx = x0 + (i % width) * c + c / 2;
        const cy = y0 + Math.floor(i / width) * c + c / 2;
        const mark = this.board.cells[i];
        g.fillStyle(mark === 1 ? YOU : mark === 2 ? CINNA : HOLE).fillCircle(cx, cy, c * 0.4);
        if (mark) g.lineStyle(3, BOARD_EDGE).strokeCircle(cx, cy, c * 0.4);
      }
    } else {
      g.fillStyle(0xfdf6e3).fillRoundedRect(x0 - 8, y0 - 8, c * 3 + 16, c * 3 + 16, 12);
      g.lineStyle(Math.max(4, c * 0.06), 0xe0b6a4);
      for (let i = 1; i < 3; i++) {
        g.lineBetween(x0 + i * c, y0 + 8, x0 + i * c, y0 + c * 3 - 8);
        g.lineBetween(x0 + 8, y0 + i * c, x0 + c * 3 - 8, y0 + i * c);
      }
      for (let i = 0; i < 9; i++) {
        const cx = x0 + (i % 3) * c + c / 2;
        const cy = y0 + Math.floor(i / 3) * c + c / 2;
        const r = c * 0.28;
        const mark = this.board.cells[i];
        if (mark === 1) {
          g.lineStyle(Math.max(6, c * 0.1), 0xf0b93c);
          g.lineBetween(cx - r, cy - r, cx + r, cy + r);
          g.lineBetween(cx + r, cy - r, cx - r, cy + r);
        } else if (mark === 2) {
          g.lineStyle(Math.max(6, c * 0.1), 0xf07f9d).strokeCircle(cx, cy, r);
        }
      }
    }
    if (this.board.line) {
      const pts = this.board.line.map((i) => ({ x: x0 + (i % width) * c + c / 2, y: y0 + Math.floor(i / width) * c + c / 2 }));
      g.lineStyle(Math.max(6, c * 0.12), 0xffffff, 0.9).lineBetween(pts[0]!.x, pts[0]!.y, pts.at(-1)!.x, pts.at(-1)!.y);
    }

    // Who's playing: your pet cheers you on, Cinna sits across the table.
    const s = this.k;
    const beside = this.sideBySide();
    const right = x0 + c * width;
    const baseY = beside ? this.cameras.main.height - 176 * s : y0 + c * height + 30 * s;
    const size = beside ? 84 * s : 52 * s;
    const youX = beside ? x0 / 2 + 18 * s : x0 + 30 * s;
    const cinnaX = beside ? (right + this.cameras.main.width) / 2 - 14 * s : right - 30 * s;
    const middle = baseY + 40 * s;
    const labelY = beside ? middle + size / 2 + 6 * s : baseY + 76 * s;
    const you = this.add.image(youX, middle, petTextureKey(State.data.petSpecies, 'idle1'));
    you.setScale(size / Math.max(1, you.height));
    const cinna = this.add.image(cinnaX, middle, 'cinna-idle');
    cinna.setScale(size / Math.max(1, cinna.height));
    const youLabel = this.add.text(you.x, labelY, 'You', { ...FONT, fontSize: uiPx(14, s), color: TINT.ink }).setOrigin(0.5, 0);
    const cinnaLabel = this.add.text(cinna.x, labelY, 'Cinna', { ...FONT, fontSize: uiPx(14, s), color: TINT.ink }).setOrigin(0.5, 0);
    const reach = beside ? 0 : 34 * s;
    const chipY = beside ? middle - size / 2 - 18 * s : middle;
    const youChip = this.add.circle(you.x + reach, chipY, 10 * s, YOU).setStrokeStyle(2, BOARD_EDGE);
    const cinnaChip = this.add.circle(cinna.x - reach, chipY, 10 * s, CINNA).setStrokeStyle(2, BOARD_EDGE);
    this.layer.add([you, cinna, youLabel, cinnaLabel, youChip, cinnaChip]);
  }

  private nextTurn() {
    if (this.board.winner !== null) {
      this.finish();
      return;
    }
    if (this.board.turn === 1) {
      this.mode = 'yourTurn';
      this.statusText.setText(`${BOARD_GAME_LABELS[this.boardGame]}\nYour turn: tap a ${this.boardGame === 'fourInARow' ? 'column' : 'square'}`);
      return;
    }
    this.mode = 'theirTurn';
    this.statusText.setText(`${BOARD_GAME_LABELS[this.boardGame]}\nCinna is thinking…`);
    this.time.delayedCall(VILLAGER_THINK_MS, () => {
      if (this.mode !== 'theirTurn') return;
      this.board = play(this.board, villagerMove(this.board, this.difficulty));
      this.drawBoard();
      this.nextTurn();
    });
  }

  /** Board move under a tap, or null when the tap misses the board. */
  private moveAt(x: number, y: number): number | null {
    const { width, height } = BOARD_GRIDS[this.boardGame];
    const col = Math.floor((x - this.boardX) / this.cell);
    const row = Math.floor((y - this.boardY) / this.cell);
    if (col < 0 || col >= width) return null;
    // Four in a Row takes the whole column, a little above and below the board too.
    if (this.boardGame === 'fourInARow') return row >= -1 && row <= height ? col : null;
    if (row < 0 || row >= height) return null;
    return row * width + col;
  }

  private onTap(x: number, y: number) {
    if (this.mode !== 'yourTurn' || this.menuOpen || isUiBlocked() || this.time.now < this.ignoreClicksUntil) return;
    if (y < this.headerBottom + 8 * this.k) return;
    const move = this.moveAt(x, y);
    if (move === null) return;
    if (cellFor(this.board, move) === null) {
      toast(this, x, y - 30 * this.k, this.boardGame === 'fourInARow' ? 'That column is full' : 'Taken!', TINT.ink);
      return;
    }
    hapticFeedback('light');
    this.board = play(this.board, move);
    this.drawBoard();
    this.nextTurn();
  }

  private finish() {
    this.mode = 'over';
    const winner = this.board.winner!;
    const reward = State.rewardBoardGame(this.boardGame, this.difficulty, winner);
    if (winner === 1) {
      hapticFeedback('success');
      this.statusText.setText('You win!');
      this.showEndPanel('You beat Cinna!', `+${reward.coins} coins · +${reward.happiness} happiness`, TINT.deep);
    } else if (winner === 'draw') {
      this.statusText.setText('A draw');
      this.showEndPanel("It's a draw", `+${reward.coins} coin${reward.coins === 1 ? '' : 's'} for a close game`, TINT.ink);
    } else {
      hapticFeedback('warning');
      this.statusText.setText('Cinna wins');
      this.showEndPanel('Cinna wins this one', 'Want a rematch?', TINT.deep);
    }
  }

  private showEndPanel(title: string, summary: string, color: string) {
    this.backBtn.setVisible(false);
    const cx = this.cameras.main.width / 2;
    const cy = this.cameras.main.height - 150 * this.k;
    const s = panelScale(this.k, 470, this.cameras.main.width);
    const panel = this.add.rectangle(cx, cy, 470 * s, 180 * s, hue(TINT.paper), 0.98).setRounded(26).setStrokeStyle(4, hue(TINT.rose)).setDepth(1600).setInteractive();
    const heading = this.add.text(cx, cy - 52 * s, title, { ...FONT, fontSize: uiPx(22, s), color }).setOrigin(0.5).setDepth(1601);
    const detail = this.add.text(cx, cy - 14 * s, summary, { ...FONT, fontSize: uiPx(16, s) }).setOrigin(0.5).setDepth(1601);
    const again = this.add
      .text(cx - 118 * s, cy + 46 * s, 'Rematch', { ...FONT, fontSize: uiPx(18, s), color: TINT.leaf, padding: { x: 8 * s, y: 8 * s } })
      .setOrigin(0.5)
      .setDepth(1601);
    cardButton(again, this.k, 'go');
    again.on('pointerdown', () => {
      if (!State.hasEnergy(GAME_MIN_ENERGY.CafeBoard)) {
        toast(this, cx, cy - 110 * s, tooTiredMessage(State.data.petName, GAME_MIN_ENERGY.CafeBoard), TINT.deep);
        return;
      }
      this.scene.restart();
    });
    const leave = this.add
      .text(cx + 128 * s, cy + 46 * s, 'Back to cafe', { ...FONT, fontSize: uiPx(18, s), color: TINT.deep, padding: { x: 8 * s, y: 8 * s } })
      .setOrigin(0.5)
      .setDepth(1601);
    cardButton(leave, this.k, 'leave');
    leave.on('pointerdown', () => this.leave());
    markAsUi(this, panel, heading, detail, again, leave);
  }

  private leave() {
    this.scene.start('ClothesShop');
  }

  private requestLeave() {
    if (this.mode === 'pick' || this.mode === 'over') {
      this.leave();
      return;
    }
    this.menuOpen = true;
    const menu = new Menu(
      this,
      'Leave the table?',
      [
        { label: 'Keep playing', onSelect: () => {} },
        { label: 'Back to cafe', onSelect: () => this.leave() },
      ],
      'This game ends with no prize',
    );
    menu.onClose = () => {
      this.menuOpen = false;
      this.ignoreClicksUntil = this.time.now + 250;
    };
  }
}

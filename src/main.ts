import { type Direction, SnakeGame, type Status } from "./game.js";

const CELL = 24;
const HIGH_KEY = "snake.high";

const STATUS_TEXT: Record<Status, string> = {
  running: "进行中",
  paused: "已暂停",
  gameover: "结束",
  won: "胜利",
};

const TURN_KEYS: Record<string, Direction> = {
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
};

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`missing #${id}`);
  return element as T;
}

function isDirection(value: string | undefined): value is Direction {
  return value === "up" || value === "down" || value === "left" || value === "right";
}

const canvasNode = document.querySelector<HTMLCanvasElement>("#game");
if (canvasNode === null) throw new Error("missing #game canvas");
const contextNode = canvasNode.getContext("2d");
if (contextNode === null) throw new Error("canvas 2d context unavailable");

const canvas: HTMLCanvasElement = canvasNode;
const context: CanvasRenderingContext2D = contextNode;

const scoreElement = byId<HTMLElement>("score");
const highElement = byId<HTMLElement>("high");
const statusElement = byId<HTMLElement>("status");
const pauseButton = byId<HTMLButtonElement>("pause");
const resetButton = byId<HTMLButtonElement>("reset");

const game = new SnakeGame();
// 首屏停在暂停态，等玩家按键再开始，避免一打开就撞墙。
game.togglePause();
let started = false;
let timer: number | undefined;
let high = readHigh();

canvas.width = game.cols * CELL;
canvas.height = game.rows * CELL;

function readHigh(): number {
  try {
    const raw = localStorage.getItem(HIGH_KEY);
    const value = raw === null ? 0 : Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

function writeHigh(value: number): void {
  try {
    localStorage.setItem(HIGH_KEY, String(value));
  } catch {
    // Private mode may reject storage; the score still works for this session.
  }
}

function stop(): void {
  if (timer !== undefined) {
    window.clearTimeout(timer);
    timer = undefined;
  }
}

function speed(): number {
  return Math.max(70, 140 - game.score * 4);
}

function schedule(): void {
  stop();
  if (game.status !== "running") return;

  timer = window.setTimeout(() => {
    game.step();
    render();
    if (game.status === "running") schedule();
    else finish();
  }, speed());
}

function finish(): void {
  if ((game.status === "gameover" || game.status === "won") && game.score > high) {
    high = game.score;
    writeHigh(high);
  }
  render();
}

function drawGrid(): void {
  context.strokeStyle = "rgba(120, 150, 220, 0.12)";
  context.lineWidth = 1;
  for (let x = 1; x < game.cols; x += 1) {
    context.beginPath();
    context.moveTo(x * CELL, 0);
    context.lineTo(x * CELL, canvas.height);
    context.stroke();
  }
  for (let y = 1; y < game.rows; y += 1) {
    context.beginPath();
    context.moveTo(0, y * CELL);
    context.lineTo(canvas.width, y * CELL);
    context.stroke();
  }
}

function drawFood(): void {
  if (game.food === null) return;
  const x = game.food.x * CELL + CELL / 2;
  const y = game.food.y * CELL + CELL / 2;
  context.save();
  context.shadowColor = "#ff5f7e";
  context.shadowBlur = 14;
  context.fillStyle = "#ff5f7e";
  context.beginPath();
  context.arc(x, y, CELL * 0.3, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawEyes(headX: number, headY: number): void {
  const centerX = headX * CELL + CELL / 2;
  const centerY = headY * CELL + CELL / 2;
  const positions: Record<Direction, readonly [number, number][]> = {
    up: [
      [-4, -3],
      [4, -3],
    ],
    down: [
      [-4, 3],
      [4, 3],
    ],
    left: [
      [-3, -4],
      [-3, 4],
    ],
    right: [
      [3, -4],
      [3, 4],
    ],
  };

  context.fillStyle = "#062012";
  for (const [dx, dy] of positions[game.direction]) {
    context.fillRect(centerX + dx - 1.5, centerY + dy - 1.5, 3, 3);
  }
}

function drawSnake(): void {
  for (let index = game.snake.length - 1; index >= 0; index -= 1) {
    const point = game.snake[index];
    if (point === undefined) continue;
    const isHead = index === 0;
    context.fillStyle = isHead ? "#8ef7b0" : "#36d17a";
    context.fillRect(point.x * CELL + 2, point.y * CELL + 2, CELL - 4, CELL - 4);
  }

  const head = game.snake[0];
  if (head !== undefined) drawEyes(head.x, head.y);
}

function statusLabel(): string {
  if (game.status === "paused" && !started) return "准备开始";
  return STATUS_TEXT[game.status];
}

function drawOverlay(): void {
  if (game.status === "running") return;

  if (game.status === "paused" && !started) {
    context.fillStyle = "rgba(5, 8, 16, 0.55)";
    context.fillRect(0, 0, canvas.width, 44);
    context.fillStyle = "#e8f0ff";
    context.font = "bold 14px ui-sans-serif, system-ui, sans-serif";
    context.textAlign = "center";
    context.fillText("准备开始 · 按方向键或空格", canvas.width / 2, 27);
    context.textAlign = "start";
    return;
  }

  const titles: Record<Exclude<Status, "running">, string> = {
    paused: "已暂停",
    gameover: "游戏结束",
    won: "你赢了",
  };
  const hints: Record<Exclude<Status, "running">, string> = {
    paused: game.score === 0 ? "按方向键或空格开始" : "按空格继续",
    gameover: "按 Enter 或点“重开”",
    won: "按 Enter 或点“重开”",
  };

  context.fillStyle = "rgba(5, 8, 16, 0.72)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textAlign = "center";
  context.fillStyle = "#e8f0ff";
  context.font = "bold 28px ui-sans-serif, system-ui, sans-serif";
  const title = game.status === "paused" ? statusLabel() : titles[game.status];
  context.fillText(title, canvas.width / 2, canvas.height / 2 - 4);
  context.fillStyle = "#9fb0d0";
  context.font = "14px ui-sans-serif, system-ui, sans-serif";
  context.fillText(hints[game.status], canvas.width / 2, canvas.height / 2 + 26);
  context.textAlign = "start";
}

function render(): void {
  context.fillStyle = "#0b1020";
  context.fillRect(0, 0, canvas.width, canvas.height);

  drawGrid();
  drawFood();
  drawSnake();
  drawOverlay();

  scoreElement.textContent = String(game.score);
  highElement.textContent = String(high);
  statusElement.textContent = statusLabel();
  pauseButton.textContent = game.status === "paused" ? (started ? "继续" : "开始") : "暂停";
}

function restart(): void {
  game.reset();
  game.togglePause();
  started = false;
  render();
  stop();
}

function togglePause(): void {
  if (game.status === "paused") started = true;
  game.togglePause();
  render();
  if (game.status === "running") schedule();
  else stop();
}

window.addEventListener("keydown", (event) => {
  const turn = TURN_KEYS[event.key.toLowerCase()];
  if (turn !== undefined) {
    event.preventDefault();
    if (game.status === "paused") {
      started = true;
      game.togglePause();
      schedule();
    }
    game.turn(turn);
    return;
  }

  if (event.code === "Space") {
    event.preventDefault();
    togglePause();
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    if (game.status === "gameover" || game.status === "won") restart();
  }
});

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-dir]")) {
  button.addEventListener("click", () => {
    if (!isDirection(button.dataset.dir)) return;
    game.turn(button.dataset.dir);
  });
}

pauseButton.addEventListener("click", togglePause);
resetButton.addEventListener("click", restart);

render();

export interface Point {
  x: number;
  y: number;
}

export type Direction = "up" | "down" | "left" | "right";
export type Status = "running" | "paused" | "gameover" | "won";

export interface GameOptions {
  cols?: number;
  rows?: number;
  /** Injectable for deterministic food placement in tests. */
  rng?: () => number;
  /** Test/replay hook; production uses the centered default. */
  initialSnake?: readonly Point[];
  /** Test/replay hook; null means the board starts full. */
  food?: Point | null;
}

const DELTAS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function same(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function opposite(a: Direction, b: Direction): boolean {
  return (
    (a === "up" && b === "down") ||
    (a === "down" && b === "up") ||
    (a === "left" && b === "right") ||
    (a === "right" && b === "left")
  );
}

function key(point: Point): string {
  return `${point.x},${point.y}`;
}

/**
 * The whole game as a small state machine.
 *
 * Rendering lives in `main.ts`; this file has no DOM dependency, so every rule
 * can be tested in Node.
 */
export class SnakeGame {
  readonly cols: number;
  readonly rows: number;
  snake: Point[];
  direction: Direction;
  pendingDirection: Direction;
  food: Point | null;
  score: number;
  status: Status;

  private readonly rng: () => number;
  private readonly initialSnake: Point[];
  private readonly initialFood: Point | null | undefined;
  private hasTurned = false;

  constructor(options: GameOptions = {}) {
    this.cols = options.cols ?? 20;
    this.rows = options.rows ?? 20;
    if (this.cols < 3 || this.rows < 3) {
      throw new Error("board must be at least 3x3");
    }

    this.rng = options.rng ?? Math.random;
    const defaultSnake = this.defaultSnake();
    this.initialSnake = (options.initialSnake ?? defaultSnake).map((point) => ({ ...point }));
    if (this.initialSnake.length === 0) {
      throw new Error("snake must have at least one segment");
    }
    this.initialFood = options.food;

    this.snake = [];
    this.direction = "right";
    this.pendingDirection = "right";
    this.food = null;
    this.score = 0;
    this.status = "running";
    this.reset();
  }

  /** Restart with the same board, initial snake, and initial food. */
  reset(): void {
    this.snake = this.initialSnake.map((point) => ({ ...point }));
    this.direction = "right";
    this.pendingDirection = "right";
    this.score = 0;
    this.status = "running";
    this.hasTurned = false;

    if (this.initialFood === undefined) {
      this.food = null;
      this.spawnFood();
      return;
    }
    if (this.initialFood === null) {
      this.food = null;
      this.status = "won";
      return;
    }
    this.food = { ...this.initialFood };
  }

  /** Request a direction; the change applies on the next `step()`. */
  turn(direction: Direction): void {
    if (this.status !== "running" || this.hasTurned) return;
    if (opposite(this.direction, direction)) return;
    this.pendingDirection = direction;
    this.hasTurned = true;
  }

  togglePause(): void {
    if (this.status === "running") this.status = "paused";
    else if (this.status === "paused") this.status = "running";
  }

  /** Advance one tick. A no-op unless the game is running. */
  step(): void {
    if (this.status !== "running") return;

    this.direction = this.pendingDirection;
    const head = this.nextHead();

    if (this.isOutside(head)) {
      this.status = "gameover";
      return;
    }

    const willEat = this.food !== null && same(head, this.food);
    // Moving into the tail cell is legal when the tail moves away this tick.
    const body = willEat ? this.snake : this.snake.slice(0, -1);
    if (body.some((point) => same(point, head))) {
      this.status = "gameover";
      return;
    }

    this.snake.unshift(head);
    if (!willEat) {
      this.snake.pop();
    } else {
      this.score += 1;
      this.food = null;
      this.spawnFood();
    }
    this.hasTurned = false;
  }

  private defaultSnake(): Point[] {
    const centerX = Math.floor(this.cols / 2);
    const centerY = Math.floor(this.rows / 2);
    return [
      { x: centerX, y: centerY },
      { x: Math.max(0, centerX - 1), y: centerY },
      { x: Math.max(0, centerX - 2), y: centerY },
    ];
  }

  private nextHead(): Point {
    const head = this.snake[0];
    if (head === undefined) throw new Error("snake has no head");
    const delta = DELTAS[this.direction];
    return { x: head.x + delta.x, y: head.y + delta.y };
  }

  private isOutside(point: Point): boolean {
    return point.x < 0 || point.y < 0 || point.x >= this.cols || point.y >= this.rows;
  }

  private spawnFood(): void {
    const occupied = new Set(this.snake.map(key));
    const empty: Point[] = [];
    for (let y = 0; y < this.rows; y += 1) {
      for (let x = 0; x < this.cols; x += 1) {
        if (!occupied.has(`${x},${y}`)) empty.push({ x, y });
      }
    }

    if (empty.length === 0) {
      this.food = null;
      this.status = "won";
      return;
    }

    const index = Math.min(Math.floor(this.rng() * empty.length), empty.length - 1);
    this.food = empty[index] ?? null;
  }
}

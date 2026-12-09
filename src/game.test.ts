import { describe, expect, it } from "vitest";
import { type Point, SnakeGame } from "./game.js";

const noFood = (cols = 10, rows = 10) => new SnakeGame({ cols, rows, food: { x: 0, y: 0 } });

function head(game: SnakeGame): Point {
  const point = game.snake[0];
  if (point === undefined) throw new Error("snake has no head");
  return point;
}

describe("SnakeGame", () => {
  it("SNAKE-01 初始状态", () => {
    const game = new SnakeGame({ cols: 10, rows: 10, food: { x: 0, y: 0 } });

    expect(game.snake).toHaveLength(3);
    expect(head(game)).toEqual({ x: 5, y: 5 });
    expect(game.direction).toBe("right");
    expect(game.food).toEqual({ x: 0, y: 0 });
    expect(game.score).toBe(0);
    expect(game.status).toBe("running");
  });

  it("SNAKE-02 前进一步", () => {
    const game = noFood();
    const before = head(game);

    game.step();

    expect(head(game)).toEqual({ x: before.x + 1, y: before.y });
    expect(game.snake).toHaveLength(3);
  });

  it("SNAKE-03 吃食物", () => {
    const game = new SnakeGame({
      cols: 5,
      rows: 5,
      initialSnake: [
        { x: 1, y: 2 },
        { x: 0, y: 2 },
      ],
      food: { x: 2, y: 2 },
    });

    game.step();

    expect(game.score).toBe(1);
    expect(game.snake).toHaveLength(3);
    expect(game.food).not.toEqual({ x: 2, y: 2 });
    expect(game.status).toBe("running");
  });

  it("SNAKE-04 撞墙", () => {
    const game = new SnakeGame({
      cols: 5,
      rows: 5,
      initialSnake: [
        { x: 4, y: 2 },
        { x: 3, y: 2 },
        { x: 2, y: 2 },
      ],
      food: { x: 0, y: 0 },
    });

    game.step();

    expect(game.status).toBe("gameover");
  });

  it("SNAKE-05 撞自己", () => {
    const game = new SnakeGame({
      cols: 5,
      rows: 5,
      initialSnake: [
        { x: 2, y: 2 },
        { x: 3, y: 2 },
        { x: 3, y: 1 },
        { x: 2, y: 1 },
        { x: 1, y: 1 },
      ],
      food: { x: 0, y: 0 },
    });

    game.step();

    expect(game.status).toBe("gameover");
  });

  it("SNAKE-06 禁止 180° 掉头", () => {
    const game = noFood();
    const before = head(game);

    game.turn("left");
    game.step();
    expect(head(game)).toEqual({ x: before.x + 1, y: before.y });

    game.turn("up");
    game.turn("down");
    game.step();
    expect(head(game)).toEqual({ x: before.x + 1, y: before.y - 1 });
  });

  it("SNAKE-07 暂停/继续", () => {
    const game = noFood();
    const before = head(game);

    game.togglePause();
    game.step();
    expect(head(game)).toEqual(before);

    game.togglePause();
    game.step();
    expect(head(game)).toEqual({ x: before.x + 1, y: before.y });
  });

  it("SNAKE-08 填满棋盘", () => {
    const game = new SnakeGame({
      cols: 3,
      rows: 3,
      initialSnake: [
        { x: 1, y: 1 },
        { x: 0, y: 1 },
        { x: 0, y: 0 },
        { x: 0, y: 2 },
        { x: 1, y: 0 },
        { x: 1, y: 2 },
        { x: 2, y: 0 },
        { x: 2, y: 2 },
      ],
      food: { x: 2, y: 1 },
    });

    game.step();

    expect(game.score).toBe(1);
    expect(game.food).toBeNull();
    expect(game.status).toBe("won");
  });

  it("SNAKE-09 重开", () => {
    const game = new SnakeGame({ cols: 5, rows: 5, food: { x: 0, y: 0 } });
    game.turn("up");
    game.step();
    game.status = "gameover";

    game.reset();

    expect(game.snake).toHaveLength(3);
    expect(game.score).toBe(0);
    expect(game.status).toBe("running");
    expect(game.food).toEqual({ x: 0, y: 0 });
  });

  it("SNAKE-10 食物可复现", () => {
    const rng = () => 0.5;
    const first = new SnakeGame({ cols: 10, rows: 10, rng });
    const second = new SnakeGame({ cols: 10, rows: 10, rng });

    expect(first.food).toEqual(second.food);
    expect(first.food).not.toBeNull();
    expect(first.snake.some((p) => p.x === first.food?.x && p.y === first.food?.y)).toBe(false);
  });
});

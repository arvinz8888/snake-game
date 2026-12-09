# Snake

一个在浏览器里玩的贪吃蛇：方向键 / WASD 控制，吃食物加分，撞墙或撞自己结束。  
**零运行时依赖**：TypeScript + Canvas + 原生 DOM。

## 运行

```sh
npm install
npm run dev
# → http://127.0.0.1:4173
```

`npm run dev` 会先 `tsc` 编译到 `dist/`，再起一个零依赖静态服务器。

## 操作

| 输入 | 动作 |
|---|---|
| 方向键 / WASD | 转向 |
| 空格 | 暂停 / 继续 |
| Enter | 结束后重开 |
| 屏幕按钮 | 手机 / 触屏 |

## 结构

```
src/game.ts       纯逻辑：棋盘、蛇、食物、分数、胜负
src/main.ts       Canvas 渲染 + 键盘/触屏 + 最高分
src/game.test.ts  10 个规则测试（Given/When/Then 对应 docs/specs/010-game.md）
index.html        页面骨架
styles.css        暗色单页样式
scripts/serve.mjs 零依赖静态服务器
```

**逻辑和渲染分开**：`src/game.ts` 不碰 DOM，所有规则都能在 Node 里测。

## 验证

```sh
npm run verify   # lint + typecheck + test + build
```

## 规则

见 [docs/specs/010-game.md](docs/specs/010-game.md)：

- 初始蛇长 3，位于中心，向右；
- 吃食物 +1 分、+1 节；
- 撞墙 / 撞自己结束；
- 禁止 180° 掉头；
- 暂停 / 重开；
- 填满棋盘算胜利；
- 食物用注入的随机函数生成，可复现。

## 流程

这个仓库是从 [agent-repo-template](https://github.com/arvinz8888/agent-repo-template) 起的，
按 `AGENTS.md` 的流程走：spec → 失败测试 → 实现 → `npm run verify` → PR → CI → 合并。

# Agent-Ready Repo Template

> 一个**已经能跑 `npm run verify`** 的 Node/TypeScript 仓库模板，外加 Agent 工作流契约。

## 快速开始

```sh
# 1) 从模板建仓库
gh repo create my-project --template arvinz8888/agent-repo-template --public --clone
cd my-project

# 2) 安装并跑通基线
npm install
npm run verify

# 3) 配置 labels / ruleset / CODEOWNERS
./scripts/bootstrap.sh --owner arvinz8888 --repo my-project --handle arvinz8888

# 4) 改成你的项目
#    AGENTS.md、package.json、src/、docs/specs
```

## 包含什么

| 文件 | 作用 |
|---|---|
| `AGENTS.md` | 项目宪法：命令、硬约束、Review Rules、DoD |
| `.github/ISSUE_TEMPLATE/` | 结构化 Bug / 功能请求 |
| `.github/pull_request_template.md` | PR 证据、风险、回滚 |
| `.github/CODEOWNERS` | 敏感路径人审（占位，bootstrap 会替换） |
| `.github/dependabot.yml` | npm + Actions 依赖告警 |
| `.github/workflows/ci.yml` | verify 矩阵 + secret-scan + dependency-review |
| `scripts/bootstrap.sh` | 一条命令建 labels / ruleset / CODEOWNERS / Dependabot |
| `scripts/ruleset.mjs` | 生成 GitHub Ruleset JSON |
| `docs/specs/TEMPLATE.md` | Given/When/Then 规格模板 |
| `docs/adr/TEMPLATE.md` | ADR 模板 |
| `src/` | 最小可运行 TS 骨架 + 1 个测试 |

## bootstrap.sh 做什么

- 建 13 个标签（type / agent / risk / automerge / needs-human）；
- 把 `.github/CODEOWNERS` 的 `@your-github-handle` 替换成你的 handle；
- 建或更新 `main-protection` Ruleset：
  - 禁直推、required checks、linear history、禁 force push；
  - Code Owner review；
  - 当前用户进 bypass（单维护者自用；**不要**把 bot 加进去）。
- 开启 Dependabot alerts / security updates。

默认 required check 是 `verify (ubuntu-latest, node 22)`；用 `--check` 可以重复追加：

```sh
./scripts/bootstrap.sh \
  --owner arvinz8888 --repo my-project --handle arvinz8888 \
  --check "verify (ubuntu-latest, node 22)" \
  --check "e2e (chromium)"
```

## 注意

- 模板假设 **Node ≥ 22 + TypeScript + Vitest + Biome**；换栈就替换 `package.json` / `ci.yml`。
- 私有仓库在 **GitHub Free** 不支持 Ruleset；要么转公开，要么升级 Pro。
- 依赖版本是起点；新项目先跑 `npm audit`，该升就升。
- 模板默认 public；如果要私有，`gh repo create ... --private`。

## 这是起点，不是成品

真正让 Agent 跑起来的不是这些文件，而是：

1. 一条**唯一验收命令**（`npm run verify`）；
2. 一套**硬门禁**（CI + Ruleset + CODEOWNERS）；
3. 一个**隔离环境**（VM / devbox / worktree）；
4. 一份**可执行的 spec**。

模板只负责前三样的“骨架”；第四样必须每个项目自己写。

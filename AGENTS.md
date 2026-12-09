# AGENTS.md — 项目宪法

> 本文件是给 AI agent（以及未来的自己）的唯一入口。
> **任何约定变更必须改这里；口头约定不算数。**

## 一句话

<!-- TODO: 用一句话说清楚这个产品是什么、给谁用。 -->

## 命令

| 命令 | 作用 |
|---|---|
| `npm run verify` | **唯一验收命令**（lint + typecheck + test + build） |
| `npm run lint` | Biome 检查 |
| `npm run lint:fix` | 自动修复 |
| `npm run typecheck` | tsc --noEmit |
| `npm test` | Vitest |
| `npm run build` | 编译到 dist/ |

## 硬约束（违反即失败，不接受“下次修”）

<!-- TODO: 换成你的 3–7 条硬约束。示例： -->

1. **不提交密钥。** 任何 token / 私钥 / 真实用户数据不得进入仓库、Issue、测试。
2. **默认安全。** 落盘数据必须加密；明文只允许出现在用户显式导出。
3. **可回滚。** 数据格式变更必须有迁移 + 迁移测试。
4. **可删除。** 删除必须级联，并留下墓碑记录。
5. **不做产品禁止的事。** <!-- TODO: 例如“不评价用户”“不接第三方遥测” -->。

## 目录

```
src/            业务代码
src/index.ts    包入口
docs/adr/       架构决策（只增不改）
docs/specs/     功能规格（Given/When/Then）
docs/           产品与流程文档
```

## 编码约定

- TypeScript strict + `noUncheckedIndexedAccess` + `verbatimModuleSyntax`
- ESM only（`.js` 后缀导入）
- 不引入运行时依赖，除非在 ADR 中论证
- 纯函数优先；副作用集中在明确的边界
- 错误处理：不抛裸字符串；用 `Result` 风格或 typed error

## Code Review Rules（Agent 与人都适用）

- **P0（阻断，必须修）**：提交密钥/真实用户数据；破坏安全边界；数据格式变更无迁移；
  删除或弱化安全断言。
- **P1（必须修）**：测试被删除/跳过/改成恒真；错误被吞掉；新增运行时依赖无 ADR；
  改动超出 Issue 范围。
- **P2（建议）**：命名、重复、注释、可读性。
- **敏感路径（必须人审）**：`src/` 的核心模块、`docs/adr/**`、`.github/**`、`package.json`。
- 测试改动必须在 PR 里说明“为什么旧断言不再成立”；禁止为了让 CI 变绿而删断言。
- 测试数据必须是合成数据；禁止真实用户数据进入 Issue、测试、截图。

## Definition of Done

- [ ] 对应的 `docs/specs/*.md` 已存在
- [ ] 先写失败的测试，再写实现
- [ ] `npm run verify` 全绿
- [ ] 无新增 lint / 类型告警
- [ ] 数据格式变更 → 迁移 + 迁移测试
- [ ] 架构决策 → 新增 ADR
- [ ] 用户可见 → CHANGELOG 条目

## 给 agent 的上下文规则

- 一次只做一个切片；不要一次改多个模块
- 只读 AGENTS.md + 当前 spec + 相关文件，不要全仓库扫描
- 不确定的需求先列问题，不要猜
- 不改测试来让代码通过
- 不要为了让 CI 绿而删除断言

## 数据格式版本

`SCHEMA_VERSION` 与 `VERSION` 解耦。
**App 可以换，数据不能碎。** 任何 schema 变更必须提供迁移函数与迁移测试。

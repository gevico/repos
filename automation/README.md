# 仓库管理程序

此目录保存 `gevico/repos` 的校验脚本、Bot 执行脚本、Schema、测试与文档。实际仓库声明保存在根目录的 `repositories/`。

| 路径 | 职责 |
| --- | --- |
| `scripts/config.mjs` | 解析 YAML、读取 `policy.yml`、校验声明并创建 GitHub 客户端 |
| `scripts/repos.mjs` | 本地 `validate` 与 `request` 命令 |
| `scripts/apply.mjs` | 根据 `repositories/` 变更调用 GitHub API 创建仓库、赋予管理员或删除仓库，并记录结果 |
| `schema/repository.schema.json` | 声明文件 JSON Schema |
| `policy.yml` | 组织名与保留仓库名 |
| `test/config.test.mjs` | 校验与变更识别测试 |
| `docs/` | 申请说明、管理员配置与文档规范 |

在项目根目录运行：

```bash
npm --prefix automation ci
npm --prefix automation run check
```

# 管理员配置

自动化只需要一个组织级 GitHub App，无需外部数据库或状态仓库。

## 1. 配置 GitHub App

在 `gevico` 下注册并安装一个 GitHub App（关闭 Webhook，安装范围覆盖组织内全部仓库），授予以下权限：

- Repository permissions：`Administration: Read and write`、`Contents: Read and write`、`Metadata: Read-only`

在 `gevico/repos` 中保存以下配置：

| 名称 | 类型与位置 | 说明 |
| --- | --- | --- |
| `AUTOMATION_ENABLED` | Repository variable | 设为 `true` 启用 `Apply` 工作流 |
| `WRITE_APP_CLIENT_ID` | Repository variable | GitHub App 的 Client ID |
| `WRITE_APP_PRIVATE_KEY` | `production` Environment secret | GitHub App 的 PEM 私钥 |

`production` 环境的部署分支限制为 `main`。

## 2. 配置分支规则

建议为 `gevico/repos` 的 `main` 分支配置分支规则：

- 要求通过 PR 合并，并开启 `CODEOWNERS` 审核（`.github/CODEOWNERS`）。
- 要求必需状态检查 `Validate` 通过（对应 `.github/workflows/check.yml`）。

## 3. 手动同步

需要按当前 `repositories/` 补齐缺失仓库或补授管理员权限时，可在 Actions 中手动触发 `Apply`（`workflow_dispatch`）。

# 创建与删除仓库

## 配置字段

每个仓库对应根目录 `repositories/<name>.yaml` 中的一份声明：

- `name`：仓库名称，须与文件名 `<name>.yaml` 一致，不区分大小写排重，不能以 `.git` 结尾，也不能使用 `automation/policy.yml` 中的保留名称。
- `description`：仓库用途说明，作为留痕记录并写入 GitHub 仓库描述。
- `visibility`：`public` 或 `private`，默认使用 `public`。
- `admins`：GitHub 用户名列表（至少 1 人）。Bot 创建仓库后赋予这些用户 `admin` 权限，后续的协作者、团队、分支保护和仓库设置由他们直接在 GitHub 上管理。

## 创建仓库

1. 新增 `repositories/<name>.yaml`（可手工编写，也可运行 `npm --prefix automation run request` 或使用 `$repo-request`）。
2. 运行 `npm --prefix automation run validate`（配置了 GitHub 令牌或已登录 `gh` 时，可附加 `-- --online` 检查用户名是否存在）。
3. 提交 PR 并等待审核合并。合并后 `Apply` 工作流调用 Bot 创建仓库、赋予 `admins` 管理员权限，并在 PR 下评论记录结果。

## 追加管理员

修改对应 `repositories/<name>.yaml` 中的 `admins` 并提交 PR。合并后 Bot 会为列表中的用户赋予 `admin` 权限，不会改动仓库里由管理员自行配置的其他协作者或设置。

## 删除仓库

1. 在 PR 中删除对应的 `repositories/<name>.yaml` 并说明删除原因。
2. 管理员审核合并后，`Apply` 工作流调用 Bot 删除对应仓库，并在 PR 下评论记录结果。所有创建与删除记录保留在 Git 历史和 PR 中。

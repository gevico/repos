<div align="center">

# gevico / repos

**通过 PR 留痕，由 Bot 自动创建与删除组织仓库。**

[快速开始](#申请与删除仓库) · [配置说明](automation/docs/requesting.md) · [管理员配置](automation/docs/setup.md)

</div>

---

## 申请与删除仓库

```mermaid
flowchart LR
    A["新增或删除 repositories/name.yaml"] --> B[提交 PR]
    B --> C[Check 校验配置]
    C --> D[管理员审核合并]
    D --> E[Bot 自动创建或删除仓库]
    E --> F[评论回写执行结果]
```

- **创建仓库**：新增 `repositories/<name>.yaml`，合并 PR 后 Bot 在 `gevico` 下创建仓库，并将 `admins` 中的 GitHub 用户设为仓库管理员。
- **删除仓库**：移除 `repositories/<name>.yaml`，合并 PR 后 Bot 自动删除对应仓库。
- **仓库权限管理**：仓库创建后，协作者、团队、分支保护等所有仓库内部设置由指定的 `admins` 用户在 GitHub 上自行管理，本仓库仅负责留痕与 Bot 自动化创建、删除。

## 配置示例

`repositories/qemu-plugins.yaml`：

```yaml
name: qemu-plugins
description: QEMU 插件研究与实验
visibility: public
admins:
  - zevorn
```

完整字段说明见 [配置说明](automation/docs/requesting.md)。

## 使用自然语言生成配置

克隆仓库并在支持仓库 skill 的编码助手中打开项目：

```bash
git clone https://github.com/gevico/repos.git
cd repos
npm --prefix automation ci
```

调用 `$repo-request` 并描述需求，例如：

> 在 gevico 下创建 qemu-plugins，用来研究 QEMU 插件，公开仓库，管理员为 zevorn。

助手会生成并校验 `repositories/qemu-plugins.yaml`。需要提交时指示助手创建 PR。

## 本地命令

```bash
npm --prefix automation run request -- \
  --name qemu-plugins \
  --description "QEMU 插件研究与实验" \
  --admin zevorn

npm --prefix automation run validate
npm --prefix automation run validate -- --online
npm --prefix automation run check
```

## 目录结构

| 路径 | 内容 |
| --- | --- |
| `repositories/` | 仓库声明文件 `<name>.yaml` |
| [`automation/`](automation/) | 校验脚本、Bot 执行脚本、Schema、测试与文档 |
| `.github/workflows/` | `check.yml`（PR 校验）与 `apply.yml`（合并后由 Bot 执行） |
| `.agents/skills/repo-request/` | 自然语言生成与校验配置的仓库 skill |

## 文档

- [配置说明：创建与删除仓库](automation/docs/requesting.md)
- [管理员配置：GitHub App 与分支规则](automation/docs/setup.md)
- [贡献流程](.github/CONTRIBUTING.md)

[MIT License](LICENSE)

# 文档编写规范

## 文档职责

- 根目录 `README.md` 面向申请人，说明流程、配置示例、常用命令与文档导航。
- `automation/docs/requesting.md` 说明字段格式以及创建、更新和删除仓库的方法。
- `automation/docs/setup.md` 说明 GitHub App、变量、密钥和分支规则配置。
- `repositories/` 只保存实际仓库声明 `<name>.yaml`。

## 编写要求

- 使用日常中文与完整表达，英文代码标识符、命令、路径和字段名保持原名。
- 字段定义以 `automation/schema/repository.schema.json` 和 `automation/policy.yml` 为准。
- 只描述当前有效行为与配置，示意图使用 Mermaid，文档内链接使用相对路径。
- 变更字段、CLI 参数或工作流时同步更新对应文档，并运行 `npm --prefix automation run check`。

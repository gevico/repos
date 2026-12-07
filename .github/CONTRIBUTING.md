# 贡献流程

在克隆后的项目根目录运行 `npm --prefix automation ci`。

创建仓库时新增 `repositories/<name>.yaml`，删除仓库时移除对应的 `repositories/<name>.yaml`，提交 PR 经审核合并后由 Actions bot 自动执行。仓库内部协作者、团队和分支规则由指定的 `admins` 用户在 GitHub 上自行管理。

提交前运行 `npm --prefix automation run check`。使用当前 Git 配置中的作者信息，通过 `git commit -s` 添加 `Signed-off-by`。

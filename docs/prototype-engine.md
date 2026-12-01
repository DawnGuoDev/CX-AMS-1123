# 原型工程说明

原型工程位于独立目录 `prototype-preview/`，与业务前端同源，用于快速验证页面与交互，不承载真实后端。

| 项 | 值 |
| --- | --- |
| 仓库 / 关联远端 | `DawnGuoDev/CX-AMS-1123` / `https://github.com/DawnGuoDev/CX-AMS-1123.git` |
| 原型分支 | `codex/prototype-preview` |
| 当前原型提交 | `a5323094783864cbaf5c4d05ffbd62ebba16e39b` |
| 工程目录 | `prototype-preview/`（相对仓库根） |
| 业务来源基线 | `release @ 28cef45e4967b167b6053c576c1e7624d75ca8ef`（2026-12-01，不是 main） |
| 构建入口 | `cd prototype-preview && npm ci && npm test && npm run build` |
| 预览入口 | `cd prototype-preview && npm run dev`（5173）或 `cd prototype-preview/dist && python3 -m http.server 4173` |
| 迁移记录 | `prototype-preview/prototype-map.json` |
| 验收记录 | `prototype-preview/docs/design-notes.md`（截图在 `prototype-preview/docs/evidence/`） |
| 研发接续 | `prototype-preview/docs/integration-guide.md` |

## 复用方式

原型任务开工前按上表分支与目录检出工程，对比业务基线 `release` 只迁入本次需求缺失或变化的页面。工程内 `README.md` 说明已支持能力与宿主适配，`prototype-map.json` 记录逐文件来源；工程中的 `design-notes.md` 记录了初始化阶段的验收结论。

## 当前已确认需求

“使用者列表支持复制新增”已通过原型验收，评审路由为 `#/page/SBRM_USER`：

- “复制新增”位于每一行的“操作”列，直接使用当前行作为来源；顶部批量/选中态工具条不显示该入口，也不依赖勾选。
- 复制时只带入部门、班别、职称、是否公司员工与性别；人员代码、密码、姓名、联系方式及服务端身份/审计字段不沿用。
- “储存并继续新增下一位”成功后保留共用字段并清空个人字段；失败时保留当前输入。
- 普通新增、修改及其他主档路径维持原行为。业务回填顺序、真实接口和 Mock 替换点见 `prototype-preview/docs/integration-guide.md`。

该确认只覆盖原型与研发接续说明；业务代码尚未在本登记 PR 中实现或合并。

## 已知限制

- 未迁入报表查询、设备模拟、其余主档、导入导出、真实登录/SMTP/Java 后端。
- 主档预览仅覆盖使用者/厂别/机台三类；数据只存在页面内存，刷新即恢复初态。
- `package-lock.json` 的 `resolved` 已指向公共 npm registry（公共环境安装需要），依赖版本保持不变。
- 指定产品规则条目 `kb-yf0n3cjsow3lqa5ly237` 当前读取返回 HTTP 500；本次按已确认的 `metadata.json`、`Masters.validate`、`Auth` 与 `Json.clean` 落实，条目恢复后仍需补核。

## 当前平台制品

- 原型：`原型-使用者列表支持复制新增`，制品 ID `workflow-node-artifact-yf0onyu1a8nig3eg9hv8`（版本 2）。
- 源码包：`原型-使用者列表支持复制新增（源码包）`，制品 ID `workflow-node-artifact-yf0onznj7knig3eg4kqz`（版本 2）。
- 研发集成指引：`原型-使用者列表支持复制新增（研发集成指引）`，制品 ID `workflow-node-artifact-yf0oo0bev4nig3eg51zh`（版本 2）。
- 对应远端源码：`codex/prototype-preview @ a5323094783864cbaf5c4d05ffbd62ebba16e39b`；单元测试 3/3、独立浏览器场景 8/8，1440×900 与 1024×768 下均无控制台错误或失败请求。

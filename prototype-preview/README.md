# 原型-使用者列表支持复制新增（源码）

这是 `DawnGuoDev/CX-AMS-1123` 的独立 Vue 原型工程，基于仓库长期原型分支 `codex/prototype-preview` 迭代，与业务 `release @ 28cef45e4967b167b6053c576c1e7624d75ca8ef` 的页面、组件、主题和字段契约对齐。

本原型重点演示 `#/page/SBRM_USER` 的“复制新增”：从每一行“操作”列直接发起，复用该行的部门、班别、职称、是否公司员工、性别，清空身份、密码及个人联系方式，并支持“储存并继续新增下一位”。顶部批量/选中态工具条不放“复制新增”；普通新增、修改与其他已迁入页面维持既有预览行为。

## 运行与验证

要求 Node.js >= 20.19，浏览器验收脚本默认使用 `/usr/local/bin/chromium`。

```bash
npm ci
npm test
npm run build
npm run preview -- --port 4173

# 另一个终端运行
npm run test:browser
npm run capture:evidence
```

- 开发入口：`npm run dev`
- 生产构建：`dist/`
- 评审路由：`http://127.0.0.1:4173/#/page/SBRM_USER`
- 单元测试：复制白名单、连续重置、必填/唯一/邮箱校验。
- 浏览器验收：工具条不出现复制新增、每行均有行级入口、复制预填、失败保留、连续保存、普通新增、停用来源、响应式与资源/控制台检查。

## 技术栈与目录

- Vue 3.5.46、Vue Router 4.5.1、Ant Design Vue 4.2.6、`@ant-design/icons-vue` 7.0.1、Vite 6.4.6。
- `src/pages/MasterPage.vue`：列表、复制新增模式、连续保存、普通新增/修改回归入口。
- `src/user-copy.js`：SBRM_USER 复制白名单、清空字段与代表性前端校验。
- `src/mock/data.js`：与最新 metadata 对齐的 SBRM_USER 字段、options 与演示数据。
- `src/mock/api.js`：前端内存 Mock，模拟新增、唯一冲突、启用/停用；不替代真实后端保证。
- `docs/design-notes.md`：来源、实现与验收证据。
- `docs/integration-guide.md`：研发迁回业务仓库的文件/契约/测试映射。
- `prototype-map.json`：业务基线、原型分支和逐文件来源。

## Mock 边界

- 原型数据只保存在当前页面内存，刷新恢复固定初态。
- 不运行 Java/H2/Auth/SMTP；不生成真实 USER_KEY、密码哈希或 AddNew 审计。
- 真实接入继续复用 `POST /api/master/SBRM_USER` 与 `Masters.validate`；密码哈希、唯一性、引用有效性、状态和审计由后端保证。
- 指定产品规则条目 `kb-yf0n3cjsow3lqa5ly237` 当前读取仍返回 HTTP 500；本次已按上游确认使用 `metadata.json + Masters.validate/Auth/Json.clean` 为事实来源，待条目恢复后补核。

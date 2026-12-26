# Apollo User Web 项目指令

## 执行规则

- 运行时系统、安全约束和用户当前指令优先于本文件；本文件只补充项目事实和实现约束。
- 信息和权限足够时直接检查、修改、验证并交付，不为常规项目内操作重复确认。只有缺少会实质改变结果的信息、权限或不可逆外部操作时才提问。
- 以当前目录最近的 `AGENTS.md` 为项目规则，以 README 和普通文档为使用说明；文档冲突时采用风险最低且符合用户目标的解释。
- 验证强度与改动风险匹配：文档改动检查链接、命令和差异；代码或构建改动运行受影响模块的检查，并区分静态、单元和真实环境证据。

## 项目事实

- 技术栈：Vue 3、TypeScript、Vite 5、antdv-next（Ant Design Vue 4.x 底座，非 Arco）、Pinia、Vue Router 4、Less、vue-i18n、ECharts；UI 组件一律用组件库 `Sp*` 封装。
- 仓库边界：当前 checkout 是独立 Git 仓库中的单应用，不是 pnpm workspace，也不包含 `packages/` 目录。
- 共享包：默认消费发布版 `@sparkzxl/ui-components` 和 `@sparkzxl/shared-types`；源码位于相邻的 `../sparkzxl-component-library/` 仓库。源码联调使用 `VITE_LINK_COMPONENTS` 或 `pnpm dev:link`，不要在本仓库新增同名 workspace 包。
- 共享包版本切换：用 `bash scripts/switch-sparkzxl.sh <版本>` 统一切三件套（含快照版本），`--check` 仅校验 registry；三个包保持精确版本号，禁止改范围版本（`--frozen-lockfile` 依赖 integrity 一致）。
- 代码入口：`src/main.ts` 注册 UI、Pinia、i18n、Router、全局组件和指令；命令以 `package.json` 为准。
- 目录职责：`router/modules/` 管路由，`views/` 管页面，`layout/` 管后台壳，`api/` 管领域请求，`store/` 管 Pinia，`pageconfig/` 管配置驱动 CRUD，`components/` 管应用专用组件和请求初始化。
- 普通开发用法见 [docs/spark-user-web/guides/DEVELOPMENT_GUIDE.md](../../docs/spark-user-web/guides/DEVELOPMENT_GUIDE.md)（仓库 docs 已外迁工作区文档库），仓库结构和可执行命令见 [README.md](README.md)。

## 本地联调环境

- 功能开发与联调一律以本地环境契约启动：前端 `pnpm dev:link`（`3000`，link 模式消费组件库源码）↔ 配套后端 `spark-iam-server`（`8701`，local profile）；`/bff/**`、Cookie、CSRF 契约保持不变。端口 `3000` 与 DGW / AUW 前端互斥。
- 启动命令、密钥目录、沙箱内 `java -jar` 变体与健康检查见 [LOCAL_DEV_ENVIRONMENT.md](LOCAL_DEV_ENVIRONMENT.md)（随仓库演进，命令以该文件为准）。

## API、会话与授权边界

- 业务 API 在 `src/api/*.ts` 中使用 `/admin/**` 路径；统一请求层在发送前改写为 `/bff/admin/**`。新增接口不要在页面中直接拼接 URL。
- 管理后台使用 BFF 会话 Cookie，不在前端保存 OAuth Access Token；`/bff/session` 初始化用户资料和 CSRF Token，`/bff/context-tenant` 提供服务端工作租户。
- 非幂等请求由 `src/components/http-client.ts` 统一注入 `X-CSRF-Token`；页面不要自行传 `tenantId` Header，也不要重复实现 401/403 处理。
- `/bff/login`、`/bff/logout-oidc`、`/bff/logout-callback`、`/bff/change-tenant` 属于 BFF 会话边界；`/oauth/interactions/**` 属于 OAuth/OIDC 交互协议。标准 OAuth 错误和业务信封错误必须保持可区分。
- `/bff/session` 的 OIDC 蛇形字段和个人资料驼峰字段必须通过 `toPersonalInfo` 归一化；邮箱、手机号等脱敏值不得由前端自行还原或改写。
- 路由 `meta.roles` 和 `usePermission` 只负责菜单与页面体验，最终授权必须由后端 BFF/管理 API 完成；新增角色或权限不能只改前端路由。
- 当前 `spark-iam-server` 同时承载授权服务器、`user-web-bff` 和管理 API。若未来拆分，必须保持 `/bff/**`、Cookie、CSRF、租户切换及 OAuth/OIDC 回调契约。
- 受保护路由恢复认证使用 `/bff/login?return_path=...`；重复失败必须停止重定向并进入授权失败页面。

## 页面与 Card 层级

- 内容区页面壳由组件库 `SpPageCard` 承接：`src/layout` 只剩 `global-layout.vue`（壳装配）与 `page-layout.vue`（`route.meta` → props 胶水），`detail-layout` / `base-layout` 已并入——应用详情走 `meta.autoHeight`，无卡片页面走 `meta.layout: 'baseLayout'`（plain 形态）。页面根节点不要再嵌套带边框、圆角或 `surface-container` 背景的第二个 Card；同类分区、侧栏和表单区只能用分隔线、间距或轻量分区样式表达，否则会出现 Card 覆盖 Card 和宽度失控。卡片外观与高度契约由组件库令牌与 `--sp-page-card-*` CSS 变量统一供给，宿主不手写阴影/圆角。
- `SpPageCard` 的 card 形态 Card body 是纵向 flex。页面根节点若使用 `margin: 0 auto`，必须显式声明 `width: 100%; min-width: 0;`；否则 flex 子项会收缩为内容宽度。表格页面同理：查询表单、工具栏和表格容器必须共享同一个 `min-width: 0` 约束，横向滚动只能出现在 AntDV Table 的 `scroll.x` 容器内，不能让页面外层出现横向溢出。plain 形态是无卡片透明容器（`position: relative` + `min-height: 100%` + `overflow: hidden`），自绘壳页面直接撑满它。

## AntDV 主按钮与全局样式

- 当前 `SpAConfigProvider` 传入 `wireframe: true`，`type="primary"` 的按钮文字在 wireframe 语义下可能落到暗色文字 token。页面需要实底主按钮时必须显式写 `color="primary" variant="solid"`，不能只写 `type="primary"`；文字与图标应继承 `--sp-color-on-primary`。
- `src/assets/style/*.less` 是全局样式，`:deep()` 只在 scoped 样式中编译，全局 Less 里写 `:deep(...)` 会被浏览器丢弃。全局覆写使用标准后代选择器；需要穿透组件根时放到 scoped 样式。

## 列表页高度契约与布局样式基线（2026-12-20 全站排查沉淀）

- **高度契约**：列表页高度一律走 flex 链——页面根 `display: flex; flex: 1 1 0; flex-direction: column; min-width: 0; min-height: 0` 填满 Card body，查询表单/alert 等固定区 `flex: 0 0 auto`，表格宿主 `flex: 1 1 0; min-height: 0`，`SpTable` 用 `auto-height="container"` 实测宿主高度内滚。**禁止 `calc(100vh - ...)` 视口公式**：navbar 是 fixed 不占流内空间，公式算不进 tabBar/footer/Card 头/内容区 padding，矮视口必溢出。范式样板见 `iam-observability-event`（baseLayout，SpPageCard plain 无卡片形态自绘壳）与 `oauth-scope-list`（pageLayout Card 壳）。
- **全局工具类说明**：组件库 `.page-fill / .page-fixed / .page-table-host` 契约工具类随组件库 utilities 段（dist/utilities.css / 聚合 dist/style.css）发布，当前安装的 2.4.1 已包含；但 `.page-table-host` 只声明 `flex: 1 1 0; min-height: 0`，缺少 `min-width: 0` 与 `overflow: auto`（矮视口下容器量测回退窗口公式时的兜底），与上面的高度契约不等价。列表页仍按上述范式手写 scoped 样式，不单独依赖工具类；迁移需组件库先补齐。
- **Spin/包装中间层**：页面根与内容之间存在 `SpASpin`（`.ant-spin` / `.ant-spin-container`）等非 flex 中间层时，必须以「限定直接子代」的规则透传 flex 契约（见 `flow-list.less` 的 `.pf-console > .ant-spin`），否则中间层以自然高度撑破页面根。**禁止**用裸后代选择器命中通用组件类（如 `.ant-card-body > *`）——会波及页面内嵌套 Card 并把内容塌缩成 0 高。
- **scoped 禁裸元素选择器**：页面 scoped 样式的排版选择器禁止裸元素（`span` / `i` / `em`）——header/工具区内必然存在按钮图标等组件内部 span，`display: block + 继承行高` 会让图标下沉约 2px，带 `color:` 声明时把实心按钮白色图标染成灰色。需要命中时限定直接子代（`.xxx__head > div > span`）或给目标元素加专门类。
- **QueryForm 折叠偏好（随组件库版本）**：当前安装的 2.4.1 中 `persistCollapsed` 默认 `false`，不按 localStorage 记忆展开偏好；个别页面确需记忆时显式传 `true`，`storage-key` 不传时按 `sp-query-form:collapsed:<pathname>` 生成。旧版 2.1.2 的默认值为 `true`。
- **SpNavBar 菜单居中（随组件库版本）**：当前安装的 2.4.1 的样式已包含居中规则（`.sp-navbar__center > * { margin-inline: auto }`），但未在浏览器里复测是否完全居中；旧版 2.1.2 实测视口 1480 时偏右约 108px。宿主侧禁止用不对称列宽或绝对定位自行实现居中；侧栏折叠不改变 navbar 布局（fixed 全宽），已验证不漂移。
- **排查自查命令**：`grep -rn "window.innerHeight" src/views --include="*.vue"`、`grep -rniE "height\s*:\s*[^;]*100vh" src/views --include="*.vue"`（只匹配样式声明，不会命中注释里的「禁止 calc(100vh - ...)」）、`grep -rn "sp-table\|sp-query-form" src --include="*.vue"`、`grep -rn "__head span\|head span\|toolbar span\|toolbar i {" src/views --include="*.vue"`、`grep -rn "ant-card-body > \*" src/assets`（`src/layout` 已无样式文件）。命中项逐条浏览器验证定性：抽屉内表格（`SpATable` 无容器量测能力）、Modal/Drawer 覆盖层内部滚动、已验证正常的特殊布局页（baseLayout/autoHeight/卡片网格 70vh 容器）不属于问题残留。

## EditModal / EditForm 回填规则

`@sparkzxl/ui-components` 的 `EditModal` 依赖 `data` 引用变化初始化表单。编辑数据必须浅拷贝，避免第二次打开时沿用上一次表单状态：

```ts
// 正确
editParam.value = { ...row };

// 错误
editParam.value = row;
```

## 文档与图表

- README 只记录当前 checkout 存在的目录、依赖和命令；脚本或边界变化时同步更新 README。
- 涉及架构图、流程图、时序图、对比图、泳道图或将设计说明可视化的任务，必须使用 `archify` 技能产出交互式 HTML 作为图表权威源；2026-12-13 起 `.drawio` 源文件已废弃（历史版本见 git）。
- 图表统一放在工作区文档库 `docs/spark-user-web/diagrams/process/<功能域>/<英文目录名>/` 下（仓库 docs 已于 2026-12-15 外迁），交付时导出同名 SVG（auto 双主题）供 markdown 引用；图表语言与用户请求一致，标明系统边界、模块职责与关键数据/控制流，设计稿入图标注来源文档与实现状态。

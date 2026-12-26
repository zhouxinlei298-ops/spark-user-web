# spark-user-web

> Spark统一认证管理平台前端：Vue 3 单应用管理后台 + OAuth/OIDC 认证交互页

`spark-user-web` 是Spark统一认证管理平台的浏览器端应用，与 [`spark-iam-server`](../spark-iam-server) 配套使用。它同时提供 IAM 管理控制台和租户认证交互页，后端通过 BFF 会话承接 Cookie、CSRF、租户切换和管理 API 边界。本项目基于 [arco-design-pro-vue](https://github.com/arco-design/arco-design-pro) / vue-admin-arco 二次开发。

当前仓库是一个独立 Git 仓库中的单应用，不是 pnpm workspace；共享组件源码维护在相邻的 [`sparkzxl-component-library`](../sparkzxl-component-library) 仓库。

## 技术栈

- **框架**：Vue 3（Composition API）+ TypeScript
- **构建**：Vite 5
- **UI**：antdv-next（Ant Design Vue 底座）+ 组件库 `@sparkzxl/ui-components`
- **状态管理**：Pinia
- **路由**：Vue Router 4
- **样式**：Less + CSS Modules
- **国际化**：vue-i18n
- **图表**：ECharts / vue-echarts
- **包管理**：pnpm（当前应用消费已发布的 `@sparkzxl/*` 包）

## 仓库结构

```
spark-user-web/
├── src/                       # 主应用源码
│   ├── api/                   # 按 IAM 领域组织的 API 模块
│   ├── components/            # 应用级组件和 HTTP 初始化
│   ├── layout/                # 后台壳、菜单、Navbar、TabBar
│   ├── pageconfig/            # 配置驱动 CRUD 页面定义
│   ├── router/                # 路由、守卫、导航投影
│   ├── store/                 # Pinia：app、user、tabBar
│   ├── views/                 # 认证页和管理领域页面
│   ├── hooks/、utils/、types/ # 横切逻辑、协议工具和类型
│   └── locale/、assets/       # 国际化和静态资源
├── config/                    # Vite 构建配置（dev / prod / landing）
├── landing/                   # 落地页入口页（站点访问 /landing/），源码在 src/views/landing/
├── public/                    # 静态资源（assets/、landing/ 供落地页使用）
├── scripts/                   # 本地开发脚本
└── Dockerfile / Jenkinsfile   # 容器化构建与 CI
```

默认依赖来自 `package.json` 中的已发布版本：

```json
"@sparkzxl/ui-components": "2.4.1",
"@sparkzxl/shared-types": "2.4.1",
"@sparkzxl/design-tokens": "2.4.1"
```

需要组件库源码热更新时，执行 `pnpm dev:link`，或设置 `VITE_LINK_COMPONENTS` 指向 `../sparkzxl-component-library`；该模式是跨仓库联调，不会改变本仓库的依赖边界。

## 环境要求

| 工具    | 版本                     |
| ------- | ------------------------ |
| Node.js | `>= 20.14.0`             |
| pnpm    | `>= 9.0.0 且 <= 10.31.0` |

公共依赖走公共镜像（`registry.npmmirror.com`）；`@sparkzxl` 发布包走 Nexus
（地址在项目 `.npmrc` 的 `@sparkzxl:registry` 中配置，示例为 `https://npm.example.com/repository/local-npm/`，请替换为你自己的包仓库）。

项目已入库的 `.npmrc` 只包含仓库地址，直接执行 `pnpm install` 即可；后续
`@sparkzxl/*` 发布包统一从你配置的包仓库安装。认证信息禁止写入项目 `.npmrc`。
如果环境要求认证，在用户级 `~/.npmrc` 添加以下配置（参见 `.npmrc.example`），
并通过环境变量注入凭据：

```ini
//npm.example.com/repository/local-npm/:_auth=${NPM_AUTH}
```

```bash
export NPM_AUTH=<Base64 编码的 Nexus username:password>
```

首次安装需能访问 @sparkzxl 包仓库。

## Docker 镜像构建

Dockerfile 使用入库的 `.npmrc.docker` 配置仓库地址，不需要在 CI 检出后生成 `.npmrc`。
若包仓库允许匿名读取发布包，默认构建命令为：

```bash
DOCKER_BUILDKIT=1 docker build -t spark-user-web:local .
```

如果环境要求 Nexus 认证，将完整 npm 认证配置保存在构建上下文之外，使用 BuildKit secret 注入：

```bash
DOCKER_BUILDKIT=1 docker build --secret id=npmrc,src=/path/to/private.npmrc -t spark-user-web:local .
```

Secret 文件只在安装依赖时挂载，不写入镜像层。本地 `.npmrc` 已由 `.dockerignore` 排除。
依赖安装使用 `--frozen-lockfile`，必须同步提交 `package.json` 与 `pnpm-lock.yaml`。

## 快速开始

```bash
pnpm install            # 安装依赖
pnpm dev                # 启动开发服务器（严格使用 3000 端口，代理 /api 到后端）
pnpm dev:full           # 通过 scripts/dev.sh 启动完整开发环境
pnpm build              # 生产构建（先 vue-tsc 类型检查，再 vite build 管理后台与落地页）
pnpm build:landing       # 只构建落地页到 dist/landing/（需先有一次管理后台构建提供公共文件）
pnpm type-check         # 仅类型检查
pnpm lint:check         # 全量门禁：组件契约脚本 + ESLint（不自动修改）
pnpm exec vitest run    # 运行单元测试
```

`pnpm lint:eslint` 会执行 ESLint 并自动修复（含 Prettier 格式问题）；仓库不配置提交钩子，提交前手动执行 `pnpm lint:check`（约 13 秒）即可。当前仓库没有 `build:components`、`build:all` 或 `build-and-publish` 这些 workspace 构建命令。

## 目录结构（src/）

| 目录                                        | 说明                                                                                                           |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `api/`                                      | 按业务领域组织的接口服务                                                                                       |
| `views/`                                    | 页面组件                                                                                                       |
| `components/`                               | 应用级组件；跨项目通用组件维护在 `../sparkzxl-component-library`                                               |
| `layout/`                                   | 布局组件                                                                                                       |
| `router/modules/`                           | 按功能拆分的路由                                                                                               |
| `store/modules/`                            | Pinia 状态（app、user、tabBar）                                                                                |
| `hooks/`                                    | 应用组合式函数（如 `useNavigation`、`usePermission`、`useRequest`）；`useEventHandle` 等通用能力来自共享组件库 |
| `pageconfig/`                               | 页面 JSON 配置（查询表单 / 表格 / 编辑表单）                                                                   |
| `directive/`                                | 自定义指令                                                                                                     |
| `locale/`                                   | 国际化文案                                                                                                     |
| `mock/`                                     | 接口模拟                                                                                                       |
| `utils/` / `types/` / `assets/` / `config/` | 工具、类型、资源、运行时配置                                                                                   |

标准 CRUD 页面通常由 `pageconfig/*.json`、页面 `index.vue`、领域 API 和 `data-handlers.ts` 组成；复杂页面（应用详情、Flow 模拟器、认证页编辑器、安全设置）可以脱离配置驱动模式手写组件。

## 认证和 API 边界

管理后台采用 BFF 会话模式，不在前端保存 OAuth Access Token：

```text
/bff/session       → 初始化用户资料和 CSRF Token
/bff/context-tenant → 读取服务端当前工作租户
/bff/change-tenant → 切换工作租户
/bff/logout-oidc   → 注销 BFF 会话并返回标准 OIDC 退出地址（服务端携带 id_token_hint）
/bff/logout-callback → OIDC 退出回调（匿名，state + 浏览器绑定原子消费）
/oauth/interactions/** → 登录、授权、MFA、Passkey 等交互协议
```

业务 API 文件仍使用 `/admin/**` 路径，例如 `/admin/user/page`；统一请求 hook 会在发送前改写为 `/bff/admin/**`，并在写请求中加入 `X-CSRF-Token`。前端不应自行传递 `tenantId` Header，也不应在页面内重新实现 401、403 或 OAuth 协议错误处理。

路由 `meta.roles` 和 `usePermission` 只负责前端菜单和页面体验，最终权限必须由后端 BFF/管理 API 校验。

## 环境变量

通过 Vite 环境文件配置，开发与生产分离：

- `.env.development` —— 开发环境：应用端口、`/api` 代理前缀、后端代理地址（`VITE_APP_BASE_URL`）
- `.env.production` —— 生产环境：`VITE_APP_BASE_API=/api`，由 Nginx/Ingress 统一代理

> 开发时前端把 `/api` 代理到后端 `spark-iam-server` 的 HTTP 服务（后端默认端口 8701；具体代理地址以 `.env.development` 为准）。

开发代理的目标由 `VITE_APP_BASE_URL` 指定，当前默认值为 `http://localhost:8701`；生产环境由 Nginx/Ingress 将 `/api` 和 `/public/auth-assets` 转发到同源后端。Vite 开发端口由 `VITE_APP_PORT` 控制，并且 `strictPort` 开启，不能依赖自动递增端口。

授权交互结果仅接受 HTTP/HTTPS，并拒绝 `javascript:` 等非浏览导航协议。HTTP 回跳不再由前端环境变量限制主机名，以支持内网部署；后端授权服务器仍按 `sys_application_client` 精确匹配 redirect URI。

OAuth/OIDC 本地交互页默认也使用 `http://localhost:3000`。若需改用其他前端地址，必须在启动
`oauth-server` 时同步设置 `OAUTH_SERVER_LOGIN_PAGE`、`OAUTH_SERVER_CONSENT_PAGE`、
`OAUTH_SERVER_MFA_PAGE` 和 `OAUTH_SERVER_LOGOUT_REDIRECT`；前端端口不可由 Vite 自动递增，否则交互页
外部 URL 会与实际前端 origin 脱节。

开发端口由 `.env.development` 的 `VITE_APP_PORT` 控制，Vite 会严格占用该端口。`VITE_SPARK_IAM_*`
中的 redirect URI 必须与本地 `sys_application_client.redirect_uri` 精确一致。

## 构建与部署

- **Docker**：多阶段构建（Node + pnpm 构建产物 → Nginx 提供静态服务），代理地址可通过 `PROXY_PASS_URL` 配置，见 `Dockerfile`、`default.conf.template`、`docker-compose.yaml`。
- **镜像推送**：`build.sh` 构建并推送至阿里云容器镜像服务个人仓库（`registry.cn-hangzhou.aliyuncs.com/sparkzxl/spark-user-web`）。
- **CI**：`Jenkinsfile` 定义流水线。

生产构建是 `vue-tsc --noEmit --skipLibCheck` 加 `vite build`；Docker 使用 Node 构建阶段和 Nginx 运行阶段。组件库的构建和发布属于相邻的 `sparkzxl-component-library` 仓库，不在本仓库执行。

落地页 `/landing/` 是同仓的独立入口：入口页 `landing/index.html`，源码 `src/views/landing/`，由 `config/vite.config.landing.mts` 单独构建到 `dist/landing/`。它不并入管理后台的入口和 vendor 块，管理后台的产物不变；`pnpm build` 依次产出两者，现有 Nginx 规则（`try_files $uri $uri/ /index.html`）即可访问 `/landing/`。开发时访问 `http://localhost:3000/landing/index.html`。

## 文档

- 文档库：仓库 `docs/` 已于 2026-12-15 整体外迁工作区文档库 `../../docs/spark-user-web/`（不在本仓库管理），索引入口 [../../docs/spark-user-web/README.md](../../docs/spark-user-web/README.md)
- 用法指南：[USAGE_GUIDE](../../docs/spark-user-web/guides/USAGE_GUIDE.md)；分片上传：[CHUNK_UPLOAD_GUIDE](../../docs/spark-user-web/guides/CHUNK_UPLOAD_GUIDE.md)、[CHUNK_UPLOAD_FLOWCHART](../../docs/spark-user-web/guides/CHUNK_UPLOAD_FLOWCHART.md)
- 图表（archify 交互版 + SVG）：[diagrams](../../docs/spark-user-web/diagrams/README.md)；设计稿与架构图：[design](../../docs/spark-user-web/design/)
- 给 AI 助手的开发指南：[AGENTS.md](AGENTS.md)；详细用法见 [前端开发指南](../../docs/spark-user-web/guides/DEVELOPMENT_GUIDE.md)

## 关联项目

- 后端：[`spark-iam-server`](../spark-iam-server) —— 当前同时承载 OAuth2/OIDC 授权服务器、`user-web-bff` 和用户/角色/企业管理 API；前端通过同源 BFF 边界访问。

## pageconfig 契约校验（@sparkzxl/shared-types/validate）

- `pnpm check:pageconfig-schema` 已改为调用共享校验器 `@sparkzxl/shared-types/validate`：扫描 `src/pageconfig/**/*.json`、`**/data-config.json`、`**/data-config*.json`、`**/*-data-config.json`，按根形态自动区分页面配置与编辑表单配置。
- 宿主扩展字段类型：`userSelect`、`organizationSelect`（在 `scripts/check-pageconfig-schema.mjs` 的 `EXTRA_FIELD_TYPES` 追加）。
  共享内置类型来自 `FORM_FIELD_TYPES`（21 项 + `upload` / `chunkUpload`），表格列类型独立使用 `TABLE_FIELD_TYPES`。
- 默认排除 `src/pageconfig/field-mapping.json`（`requestTableConfig` / `responseTableConfig` 变体文件，不是页面配置实例）；这是共享校验器的 `DEFAULT_CONFIG_EXCLUDES`。
- 共享校验器对所有对象 `additionalProperties: false`；确实需要宿主扩展属性时使用 `x-` 前缀（任一嵌套对象均放行）。`method` 小写只提示“建议统一大写”，不阻断构建。
- 宿主特有规则仍保留在本仓脚本：`button.type` 为 `secondary` / `outline` 判失败；旧 `type`、未登记的自定义 `eventType` 记警告。
- `pnpm run build` 现在先执行 `pnpm check:pageconfig-schema` 再执行 `vue-tsc` 与 `vite build`；新配置 key 拼写错误会带 JSON Pointer 路径报错并阻断构建。
- 接入方式示例、`extraFieldTypes` / `extraTableFieldTypes` / `collectConfigFiles` 说明见组件库 `spark/sparkzxl-component-library/packages/shared-types/README.md`。

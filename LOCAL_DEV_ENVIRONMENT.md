# 本地联调环境（spark-user-web）

> 定位：本项目本地启动与联调的权威速查。跨项目全局记录见 `~/IdeaProjects/LOCAL_DEV_ENVIRONMENT.md`（不入库）；本文件随仓库演进，命令以本文件为准。
>
> 最后核对：2026-12-20（SUW 3000 link 模式 + IAM 8701 本轮实测）

## 拓扑与端口

| 组件 | 入口 | 说明 |
| --- | --- | --- |
| SUW 前端（本项目） | `http://localhost:3000/` | Vite dev server，代理 `/api` → `VITE_APP_BASE_URL`（当前 `http://localhost:8701`） |
| 配套后端 spark-iam-server | `http://localhost:8701/` | BFF `/bff/**` + 管理面 `/admin/**`，health `/actuator/health` |
| 本地 Nacos | `127.0.0.1:8848` | namespace `998b79c4-8597-47ac-851b-b459f2428ad6` |
| 本地 MySQL | `127.0.0.1:3306` | 库 `apollo_local_iam` |

- 前端严格使用 `3000`，与 DGW / AUW 前端互斥，同一时间只跑一个宿主前端。
- 登录走 `/bff/login`（BFF 会话 Cookie + CSRF，`X-CSRF-Token` 由 `src/components/http-client.ts` 注入），前端不保存 OAuth Access Token。

## 前端启动

```bash
cd spark/spark-user-web
pnpm dev:link
```

- `dev:link` = `VITE_LINK_COMPONENTS=../sparkzxl-component-library pnpm dev`，link 模式消费组件库源码；依赖尚未发版的组件库能力（如 `SpPageCard`、表单 `valueType`）时必须用它，安装的发布版可能不含。
- 修改组件库源码后硬刷新即可生效；改 Vite 配置需重启 dev server。

## 配套后端启动（spark-iam-server）

常规环境：

```bash
cd spark/spark-iam-server
export JAVA_HOME="$(/usr/libexec/java_home -v 1.8)"
export APOLLO_SECURITY_KEY_DIR="$PWD/security"
cd authorization-server
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

DSH 等受限写沙箱内（`mvn spring-boot:run` 会因写 Maven 本地仓库 tracking 文件失败，2026-12-20 实测）改用离线打包 + `java -jar`：

```bash
cd spark/spark-iam-server
export APOLLO_SECURITY_KEY_DIR="$PWD/security"
JAVA_HOME="$(/usr/libexec/java_home -v 1.8)" mvn -o -pl authorization-server -am package -DskipTests
mkdir -p /private/tmp/spark-iam-home
cd authorization-server/target
APOLLO_SECURITY_KEY_DIR="$(cd ../.. && pwd)/security" \
  "$JAVA_HOME/bin/java" -Duser.home=/private/tmp/spark-iam-home \
  -jar spark-iam-server.jar --spring.profiles.active=local
```

- `security/` 密钥物料缺失会启动失败；该目录不入库。
- `-Duser.home` 整体重定向是沙箱内必带项：缺失时 Dubbo/Nacos 写 `~/.dubbo`、`~/nacos`、`~/logs` 周期失败并刷 WARN 全堆栈。
- 启动后 60 秒两次采样日志增量，超过约 1MB/min 立即停服排查。

## 健康检查与端口

```bash
curl -sS http://localhost:8701/actuator/health   # {"status":"UP"}
lsof -nP -iTCP:3000 -sTCP:LISTEN
lsof -nP -iTCP:8701 -sTCP:LISTEN
```

## 联调约定

- 服务启动后保持运行、交由用户验收；只有确认归属自己的进程才能停止或重启。
- 浏览器验收保持只读：不点击保存、删除、提交等写库操作；凭据只在登录页输入。

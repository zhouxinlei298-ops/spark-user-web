FROM cngongbao-registry.cn-hangzhou.cr.aliyuncs.com/base/node:20.14.0-alpine3.20 AS build-stage

WORKDIR /app

# 干净检出使用入库的无凭据配置，不依赖开发者本地 .npmrc。
COPY .npmrc.docker ./.npmrc
COPY package.json pnpm-lock.yaml ./

RUN npm install -g pnpm@10.31.0

# 安装依赖（@sparkzxl/* 已切为具体版本号，从私有 registry 安装发布版）
# 如仓库要求认证，通过 --secret id=npmrc,src=<认证配置文件> 注入用户级配置。
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile

# 验证必需的包是否可用
RUN echo "Verifying @sparkzxl packages..." && \
    pnpm list @sparkzxl/ui-components @sparkzxl/shared-types || \
    (echo "ERROR: Required @sparkzxl packages are not available in the registry" && exit 1)

# 复制源代码
COPY . /app

# 构建主项目
RUN pnpm run build

FROM cngongbao-registry.cn-hangzhou.cr.aliyuncs.com/base/nginx:1.30.1stable AS production-stage
COPY --from=build-stage /app/dist /usr/share/nginx/html
COPY default.conf.template /etc/nginx/templates/

# 设置环境变量，这将在构建时被替换到 nginx.conf 文件中
ENV PROXY_PASS_URL=your_pass_url
# 暴露端口
EXPOSE 80

# 启动Nginx
CMD ["nginx", "-g", "daemon off;"]

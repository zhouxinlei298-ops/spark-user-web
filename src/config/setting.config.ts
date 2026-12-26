/** 应用静态配置。后续可配置项统一维护在这里；本文件不引入资源文件，避免 Vite 配置加载失败。 */
const appSettings: GlobalConfig = {
  // 开发以及部署时的URL
  publicPath: '/',
  // 生产环境构建文件的目录名
  outputDir: 'dist',
  // 标题 （包括初次加载雪花屏的标题 页面的标题 浏览器的标题）
  title: 'Spark统一认证管理平台',
  // 简写
  abbreviation: 'Spark',
  // 开发环境端口号
  devPort: 3000,
  // 缓存路由的最大数量
  keepAliveMaxNum: 99,
  // 路由模式，可选值为 history 或 hash
  routerMode: 'history',
  // 不经过token校验的路由
  routesWhiteList: ['OAuthLogin', 'OAuthAuthorize', 'OAuthMfa', 'OAuthTotpEnrollment', 'register', '404', '401'],
  // 加载时显示文字
  loadingText: '正在加载中...',
  // token名称
  tokenHeader: 'Authorization',
  // token失效回退到登录页时是否记录本次的路由
  recordRoute: true,
  // 是否显示logo，不显示时设置false，显示时请填写remixIcon图标名称，暂时只支持设置remixIcon
  logo: 'logo',
  // 是否开启登录拦截
  loginInterception: true,
  // 全局图标字体脚本地址
  // A-17（2026-11-05）：iconfont 自托管（public/iconfont/font_946821_medngzd061b.js，同源），
  // 不再加载第三方 at.alicdn.com 脚本；iconfont.cn 项目更新后需重新导出并覆盖该文件
  iconFontSrc: '/iconfont/font_946821_medngzd061b.js',
  // 分片上传接口配置
  chunkUpload: {
    checkFileByMd5Url: '/admin/file_chunk/multipart/check',
    initMultiPartFileUrl: '/admin/file_chunk/multipart/init',
    mergeFileByMd5Url: '/admin/file_chunk/multipart/merge',
    abortFileByMd5Url: '/admin/file_chunk/multipart/abort',
  },
  // 登录页视觉与文案配置
  login: {
    eyebrow: 'Spark IAM · 统一身份认证',
    headline: '统一身份，安全访问每个应用',
    benefits: [
      { label: '统一身份管理', detail: '一个账号访问所有业务应用', icon: 'safe' },
      { label: '精细权限控制', detail: '按组织与角色灵活授权', icon: 'user-group' },
      { label: '开放协议接入', detail: 'OAuth 2.0 · OIDC · SAML', icon: 'code' },
    ],
  },
  // HTTP 请求静态配置； baseUrl 跟随 VITE_APP_BASE_API 环境变量
  http: {
    tokenType: 'Bearer',
    logoutUrl: '/login',
    timeout: 15000,
    globalHeaders: {},
  },
  // 首页快捷操作配置
  workspace: {
    // 管理资源每个分类最多展示的资源数量
    resourceCategoryLimit: 6,
    // 日常管理资源展示顺序
    workspaceResourceRouteNames: [
      'UserManagement',
      'OrganizationList',
      'EnterpriseList',
      'RoleManagement',
      'MenuManagement',
      'StationList',
    ],
    // 管理资源模块右上角主操作
    resourceAction: {
      label: '应用接入',
      icon: 'icon-application-management',
      routeName: 'ApplicationManagement',
    },
  },
};

export default appSettings;

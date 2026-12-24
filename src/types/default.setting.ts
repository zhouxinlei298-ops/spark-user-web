declare global {
  interface GlobalConfig {
    // 开发以及部署时的URL
    publicPath: string;
    // 生产环境构建文件的目录名
    outputDir: string;
    // 标题 （包括初次加载雪花屏的标题 页面的标题 浏览器的标题）
    title: string;
    // 简写
    abbreviation: string;
    // 开发环境端口号
    devPort: number;
    // 缓存路由的最大数量
    keepAliveMaxNum: number;
    // 路由模式，可选值为 history 或 hash
    routerMode: string;
    // 不经过token校验的路由
    routesWhiteList: Array<string>;
    // 加载时显示文字
    loadingText: string;
    // token名称
    tokenHeader: string;
    // token失效回退到登录页时是否记录本次的路由
    recordRoute: boolean;
    // 是否显示logo，不显示时设置false，显示时请填写remixIcon图标名称，暂时只支持设置remixIcon
    logo: string;
    // 是否开启登录拦截
    loginInterception: boolean;
    // 全局图标字体脚本地址
    iconFontSrc: string;
    // 分片上传接口配置
    chunkUpload: {
      checkFileByMd5Url: string;
      initMultiPartFileUrl: string;
      mergeFileByMd5Url: string;
      abortFileByMd5Url: string;
    };
    // 登录页视觉与文案配置
    login: {
      eyebrow: string;
      headline: string;
      benefits: Array<{
        label: string;
        detail: string;
        icon: string;
      }>;
    };
    // HTTP 请求静态配置
    http: {
      tokenType: string;
      logoutUrl: string;
      timeout: number;
      globalHeaders: Record<string, string>;
    };
    // 授权结果允许使用 HTTP 跳转的精确主机名
    // 首页工作台配置
    workspace: {
      resourceCategoryLimit: number;
      workspaceResourceRouteNames: string[];
      resourceAction: {
        label: string;
        icon: string;
        routeName: string;
      };
    };
  }
}
export {};

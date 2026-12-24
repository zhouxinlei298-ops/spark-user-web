import appSettings from '@/config/setting.config';

export const appName = import.meta.env.VITE_APP_NAME || appSettings.title;

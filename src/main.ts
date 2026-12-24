import globalComponents from '@/components';
import Antd from 'antdv-next';
import { createApp } from 'vue';
import App from './App.vue';
import directive from './directive';
import i18n from './locale';
import router from './router';
import store from './store';
// 自定义样式
import '@/assets/style/index.less';
import 'antdv-next/dist/reset.css';
// 组件库样式（已排除 ArcoDesign 样式）
import '@sparkzxl/ui-components/dist/style.css';
import '@sparkzxl/design-tokens/tokens.css';
import 'virtual:svg-icons-register';

const app = createApp(App);

app.use(Antd);

app.use(store);
app.use(i18n);
app.use(globalComponents, { router });
app.use(router);
app.use(directive);

app.mount('#app');

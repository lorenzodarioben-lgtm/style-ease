import { createApp } from 'vue';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/archivo/latin-800.css';
import '@fontsource/syne/latin-500.css';
import '@fontsource/syne/latin-700.css';
import App from './js/app.js';
import router from './js/router.js';
import './style.css';

createApp(App).use(router).mount('#app');

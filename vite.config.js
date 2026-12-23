import { defineConfig } from 'vite';
import { compileTemplates } from './scripts/compile-templates.js';

// The production build is served from the GitHub Pages project subpath
// (https://lorenzodarioben-lgtm.github.io/style-ease/), while local development
// runs at the root. Keying the base on the production mode keeps a single source
// of truth for the deployment path and makes `vite preview` serve the built app
// under the same subpath used in production.
export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/style-ease/' : '/',
  // Unit tests read the template strings directly, so only they need Vue's full build.
  plugins: mode === 'test' ? [] : [compileTemplates()],
  resolve: {
    alias: mode === 'test' ? { vue: 'vue/dist/vue.esm-bundler.js' } : {}
  },
  define: {
    __VUE_OPTIONS_API__: true,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.js']
  }
}));

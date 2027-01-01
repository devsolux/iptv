import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { type CSSOptions, defineConfig } from 'vite';

type AcceptedPlugin = NonNullable<
  Exclude<CSSOptions['postcss'], string | undefined>['plugins']
>[number];

/**
 * Chromium 84 and 85 do not know `:focus-visible` and drop every rule that names it, so a remote
 * would move an invisible focus. They get the same rule with `:focus`.
 */
const visibleFocus: AcceptedPlugin = {
  postcssPlugin: 'visible-focus',
  Rule(rule, { AtRule }) {
    if (!rule.selector.includes(':focus-visible') || rule.parent?.type !== 'root') return;
    const fallback = rule.clone({ selector: rule.selector.replaceAll(':focus-visible', ':focus') });
    const supports = new AtRule({ name: 'supports', params: 'not selector(:focus-visible)' });
    rule.after(supports.append(fallback));
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  css: { postcss: { plugins: [visibleFocus] } },
  server: {
    host: process.env.TAURI_DEV_HOST ?? '127.0.0.1',
    port: 1420,
    strictPort: true,
    watch: { ignored: ['**/src-tauri/**'] },
  },
  envPrefix: ['VITE_'],
  // Syntax is lowered for older Fire OS WebViews; CSS floors are documented in COMPATIBILITY.md.
  build: { target: ['chrome84', 'safari14'], sourcemap: false },
});

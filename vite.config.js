import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'dev-html-entry',
      apply: 'serve',
      transformIndexHtml(html) {
        return html
          .replace(/<link\s+rel="stylesheet"\s+href="\.\/dist\/app\.css"\s*\/?>/i, '')
          .replace(
            /<script\s+defer\s+src="\.\/dist\/app\.js"\s*><\/script>/i,
            '<script type="module" src="/src/main.jsx"></script>'
          );
      },
    },
  ],
});

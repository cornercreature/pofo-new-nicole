import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import published from './content/published.json';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'portfolio-page-entries',
      apply: 'build',
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const home = bundle['index.html'];
          if (home?.type !== 'asset') this.error('Missing built portfolio entry page');

          const routes = ['play', ...published.projects.filter(project => project.visible)
            .map(project => `${project.collection}/${project.slug}`)];
          for (const route of routes) {
            this.emitFile({ type: 'asset', fileName: `${route}/index.html`, source: home.source });
          }
        },
      },
    },
  ],
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.cms/**'] } },
});

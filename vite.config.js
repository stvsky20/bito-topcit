import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  plugins: [tailwindcss()],
  worker: { format: 'es' },
  optimizeDeps: { include: ['java-slang/dist/compiler/index.js', 'skulpt', 'sql.js'] },
  define: { __BITO_VERSION__: JSON.stringify(version) },
});

import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// The version shown in the app is the one in package.json: bump it there and every build displays it.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  clearScreen: false,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  server: { host: '0.0.0.0', port: 1420, strictPort: true },
});

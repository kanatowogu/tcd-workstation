import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function basePublicPhotoPaths(): Plugin {
  let base: string;
  return {
    name: 'tcd-base-public-photo-paths',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    renderChunk(code) {
      // The shared photo data keeps its authored paths. Consumers also resolve them in dev.
      const resolved = code.replace(/(["'])\/(textures\/photos\/[\w.-]+\.png)\1/g,
        (_, quote, path) => quote + base + path + quote);
      return resolved === code ? null : { code: resolved, map: null };
    },
  };
}

export default defineConfig({
  base: '/tcd-workstation/',
  plugins: [react(), basePublicPhotoPaths()],
});

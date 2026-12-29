import { readdirSync } from 'node:fs';
import { join } from 'node:path';

// public/assets içindeki gerçek dosyaların listesi; olmayan dosya hiç istenmez.
const walk = (dir, base) => {
  try { return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name), `${base}/${e.name}`) : [`${base}/${e.name}`])); }
  catch { return []; }
};
const assets = {
  name: 'asset-list',
  resolveId: (id) => (id === 'virtual:assets' ? '\0assets' : null),
  load: (id) => (id === '\0assets' ? `export default ${JSON.stringify(walk('public/assets', 'assets'))};` : null),
  configureServer(server) {
    const refresh = (file) => {
      if (!file.replaceAll('\\', '/').includes('/public/assets/')) return;
      const mod = server.moduleGraph.getModuleById('\0assets');
      if (mod) server.moduleGraph.invalidateModule(mod);
      server.ws.send({ type: 'full-reload' });
    };
    server.watcher.on('add', refresh).on('unlink', refresh);
  },
};
export default { base: './', esbuild: { jsx: 'automatic' }, plugins: [assets] };

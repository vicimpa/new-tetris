import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const publicFiles = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const sourcePath = new URL('../src/service-worker.js', import.meta.url);

export function offline() {
  return {
    name: 'new-tetris-offline',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const frozen = Object.keys(bundle).filter(name => !name.endsWith('.map')).sort();
        const worker = readFileSync(sourcePath, 'utf8');
        const version = createHash('sha256').update(worker);
        for (const path of frozen) {
          const file = bundle[path];
          version.update(path).update(file.type === 'asset' ? file.source : file.code);
        }
        for (const path of publicFiles) {
          version.update(readFileSync(new URL('../public/' + path, import.meta.url)));
        }
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: worker
            .replace('__BUILD_VERSION__', version.digest('hex').slice(0, 16))
            .replace('__BUILD_FILES__', JSON.stringify([...frozen, ...publicFiles])),
        });
      },
    },
  };
}

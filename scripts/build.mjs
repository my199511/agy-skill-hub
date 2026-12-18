import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const require = createRequire('/tmp/agy-skill-hub-build/package.json');
const esbuild = require('esbuild');

async function build() {
  const result = await esbuild.build({
    entryPoints: [join(ROOT, 'src', 'app.js')],
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    write: false,
    nodePaths: ['/tmp/agy-skill-hub-build/node_modules'],
  });

  const jsCode = result.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
  const cssCode = readFileSync(join(ROOT, 'src', 'styles.css'), 'utf-8').replace(/<\/style>/gi, '<\\/style>');
  const template = readFileSync(join(ROOT, 'src', 'template.html'), 'utf-8');

  const html = template
    .replace('/*__INLINE_CSS__*/', () => cssCode)
    .replace('/*__INLINE_JS__*/', () => jsCode);

  mkdirSync(join(ROOT, 'ui'), { recursive: true });
  const outPath = join(ROOT, 'ui', 'app.html');
  writeFileSync(outPath, html, 'utf-8');
  console.log(`Built ${outPath} (${Buffer.byteLength(html, 'utf-8')} bytes)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});

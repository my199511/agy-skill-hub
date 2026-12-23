import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

function resolveBuildPaths() {
  const localModules = join(ROOT, 'node_modules');
  const localPkg = join(ROOT, 'package.json');
  if (existsSync(join(localModules, 'esbuild'))) {
    return { pkgPath: localPkg, nodeModulesPath: localModules };
  }
  const fallbackRoot = '/tmp/agy-skill-hub-build';
  const fallbackModules = join(fallbackRoot, 'node_modules');
  if (existsSync(join(fallbackModules, 'esbuild'))) {
    return { pkgPath: join(fallbackRoot, 'package.json'), nodeModulesPath: fallbackModules };
  }
  throw new Error(
    'Build dependencies not found. Run `npm install` in the repository root first.'
  );
}

async function build() {
  const { pkgPath, nodeModulesPath } = resolveBuildPaths();
  const require = createRequire(pkgPath);
  const esbuild = require('esbuild');

  const result = await esbuild.build({
    entryPoints: [join(ROOT, 'src', 'app.js')],
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    write: false,
    nodePaths: [nodeModulesPath],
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

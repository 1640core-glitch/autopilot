import * as esbuild from 'esbuild';
import * as fs from 'fs';

// Build code.ts (plugin sandbox)
await esbuild.build({
  entryPoints: ['src/code.ts'],
  bundle: true,
  outfile: 'dist/code.js',
  format: 'iife',
  target: 'es2017',
  platform: 'browser',
  minify: true,
  sourcemap: true,
});

// Build ui.ts and inject into ui.html
const uiResult = await esbuild.build({
  entryPoints: ['src/ui.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2017',
  platform: 'browser',
  minify: true,
  sourcemap: 'inline',
});

const uiJs = uiResult.outputFiles[0].text;
const uiHtml = fs.readFileSync('src/ui.html', 'utf8');
const finalHtml = uiHtml.replace(
  '</body>',
  `<script>${uiJs}</script>\n</body>`
);
fs.writeFileSync('dist/ui.html', finalHtml);

console.log('Build complete: dist/code.js, dist/ui.html');

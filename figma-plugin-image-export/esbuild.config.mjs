import * as esbuild from 'esbuild';
import * as fs from 'fs';

const isProd = process.env.NODE_ENV === 'production';
const isWatch = process.argv.includes('--watch');
const PLACEHOLDER = '<!-- BUNDLE_INJECTION_POINT -->';

const commonDefine = {
  'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development'),
};

const codeOptions = {
  entryPoints: ['src/code.ts'],
  bundle: true,
  outfile: 'dist/code.js',
  format: 'iife',
  target: 'es2017',
  platform: 'browser',
  minify: true,
  sourcemap: isProd ? false : 'inline',
  define: commonDefine,
};

const uiOptions = {
  entryPoints: ['src/ui.ts'],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2017',
  platform: 'browser',
  minify: true,
  sourcemap: isProd ? false : 'inline',
  define: commonDefine,
};

function buildUiHtml(uiResult) {
  const uiJs = uiResult.outputFiles[0].text;
  const uiHtml = fs.readFileSync('src/ui.html', 'utf8');
  if (!uiHtml.includes(PLACEHOLDER)) {
    throw new Error(`ui.html missing placeholder: ${PLACEHOLDER}`);
  }
  const finalHtml = uiHtml.replace(PLACEHOLDER, `<script>${uiJs}</script>`);
  fs.writeFileSync('dist/ui.html', finalHtml);
}

if (isWatch) {
  const codeCtx = await esbuild.context(codeOptions);
  const uiHtmlPlugin = {
    name: 'ui-html-emit',
    setup(build) {
      build.onEnd((result) => {
        if (result.errors.length === 0 && result.outputFiles) {
          buildUiHtml(result);
        }
      });
    },
  };
  const uiCtx = await esbuild.context({ ...uiOptions, plugins: [uiHtmlPlugin] });
  await codeCtx.watch();
  await uiCtx.watch();
  console.log('Watching: src/code.ts, src/ui.ts');
} else {
  await esbuild.build(codeOptions);
  const uiResult = await esbuild.build(uiOptions);
  buildUiHtml(uiResult);
  console.log('Build complete: dist/code.js, dist/ui.html');
}

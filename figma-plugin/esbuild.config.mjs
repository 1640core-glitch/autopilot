import * as esbuild from "esbuild";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "dist");

if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

await esbuild.build({
  entryPoints: ["src/code.ts"],
  bundle: true,
  outfile: "dist/code.js",
  platform: "browser",
  target: "es2020",
  format: "iife",
});

const uiResult = await esbuild.build({
  entryPoints: ["src/ui.ts"],
  bundle: true,
  write: false,
  platform: "browser",
  target: "es2020",
  format: "iife",
});

const uiJs = uiResult.outputFiles[0].text;
const htmlTemplate = fs.readFileSync("src/ui.html", "utf8");
const uiHtml = htmlTemplate.replace("</body>", `<script>${uiJs}</script>\n</body>`);
fs.writeFileSync("dist/ui.html", uiHtml);

console.log("Build complete: dist/code.js, dist/ui.html");

import { build } from "esbuild";
import fs from "node:fs";
const js = (
  await build({
    entryPoints: ["app.jsx"],
    bundle: true,
    minify: true,
    write: false,
  })
).outputFiles[0].text;
fs.mkdirSync("build", { recursive: true });
fs.writeFileSync(
  "build/index.html",
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Flux · Assembly Visualizer</title><style>' +
    fs.readFileSync("style.css") +
    '</style><div id="root"></div><script>' +
    js +
    "</script>",
);

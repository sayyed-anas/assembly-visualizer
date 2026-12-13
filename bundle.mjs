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

// CPU Favicon
const favicon = `
<svg xmlns="http://www.w3.org/2000/svg"
  width="24"
  height="24"
  viewBox="0 0 24 24"
  fill="none"
  stroke="#b49aff"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round">

  <path d="M12 20v2"/>
  <path d="M12 2v2"/>
  <path d="M17 20v2"/>
  <path d="M17 2v2"/>
  <path d="M2 12h2"/>
  <path d="M2 17h2"/>
  <path d="M2 7h2"/>
  <path d="M20 12h2"/>
  <path d="M20 17h2"/>
  <path d="M20 7h2"/>
  <path d="M7 20v2"/>
  <path d="M7 2v2"/>

  <rect x="4" y="4" width="16" height="16" rx="2"/>
  <rect x="8" y="8" width="8" height="8" rx="1"/>

</svg>
`;

fs.mkdirSync("build", { recursive: true });

fs.writeFileSync(
  "build/index.html",
  `<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />

      <title>Flux · Assembly Visualizer</title>

      <link
        rel="icon"
        type="image/svg+xml"
        href="data:image/svg+xml,${encodeURIComponent(favicon)}"
      />

      <style>
        ${fs.readFileSync("style.css", "utf-8")}
      </style>
    </head>

    <body>
      <div id="root"></div>

      <script>
        ${js}
      </script>
    </body>
  </html>`,
);

import fs from "node:fs";
import path from "node:path";
const read = (f) => fs.readFileSync(path.join("dist", f), "utf8");
const uri = (file, type) =>
  "data:" +
  type +
  ";base64," +
  fs.readFileSync(path.join("dist", file)).toString("base64");
let html = read("index.html");
const js = read(html.match(/src="([^"]+.js)"/)[1]);
const css = read(html.match(/href="([^"]+.css)"/)[1]).replace(
  /url\(([^)]+.woff2)\)/g,
  (_, file) => "url(" + uri("assets/" + file, "font/woff2") + ")",
);
html = html
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>")
  .replace(/<script type="module"[^>]*><\/script>/, "")
  .replace(
    "</body>",
    () =>
      '<script type="module">' +
      js
        .replaceAll("</script", "<\\/script")
        .replace(/\.\/media\/[a-z]+\.svg/g, (f) => uri(f, "image/svg+xml")) +
      "</script></body>",
  );
fs.writeFileSync("dist/Mars-Biodome.html", html);

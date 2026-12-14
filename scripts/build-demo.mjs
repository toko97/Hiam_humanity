// בונה את דף ההדגמה: עמוד אחד שמכיל את הממשק, העיצוב ושכבת הדגמה במקום השרת.
// שימוש: npm run build:demo -- [נתיב פלט]   (ברירת מחדל: dist/demo.html)
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FONTS, IMAGE_STYLES, DEFAULT_STYLE } from "../server/ai.js";
import { emptyDb } from "../server/store.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(process.argv[2] || path.join(root, "dist", "demo.html"));
const read = (p) => fs.readFile(path.join(root, p), "utf8");

const [html, css, app, mock] = await Promise.all([
  read("public/index.html"), read("public/styles.css"), read("public/app.js"), read("demo/mock.js"),
]);

const fontsLink = html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]+>/)[0];
const body = html.slice(html.indexOf("<body>") + 6, html.indexOf('<script type="module"')).trim();

// הרקעים: בדף ההדגמה משתמשים בתמונות הקטנות בלבד, מוטמעות בדף
const backgrounds = JSON.parse(await read("public/backgrounds/backgrounds.json").catch(() => "[]"));
const backgroundImages = {};
for (const b of backgrounds) {
  const data = await fs.readFile(path.join(root, "public", b.thumb));
  const url = `data:image/jpeg;base64,${data.toString("base64")}`;
  backgroundImages[b.file] = url;
  backgroundImages[b.thumb] = url;
}

const config = {
  backgrounds,
  backgroundImages,
  status: {
    imageProvider: "demo",
    defaultStyle: DEFAULT_STYLE,
    fonts: FONTS,
    styles: Object.fromEntries(
      Object.entries(IMAGE_STYLES).map(([k, v]) => [k, { label: v.label, hint: v.hint, swatch: v.swatch }]),
    ),
  },
  emptyDb: emptyDb(),
};

// סקריפט שמוטמע בתוך <script> לא יכול להכיל את הרצף "</script"
const safe = (s) => s.replace(/<\/script/gi, "<\\/script");

const page = `<title>המילים שלי</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${fontsLink}
<style>
${css}
</style>
${body}
<script>window.DEMO_CONFIG = ${safe(JSON.stringify(config))};</script>
<script>
${safe(mock)}
</script>
<script type="module">
${safe(app)}
</script>
`;

await fs.mkdir(path.dirname(out), { recursive: true });
await fs.writeFile(out, page, "utf8");
console.log(`demo page: ${out} (${(page.length / 1024).toFixed(0)} KB)`);

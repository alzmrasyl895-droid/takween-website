import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
// Only the four homepage category clips ship; older clips stay out of the build.
const keep = new Set([
  "cat-food.mp4", "cat-food.jpg", "cat-fashion.mp4", "cat-fashion.jpg",
  "cat-grocery.mp4", "cat-grocery.jpg", "cat-flowers.mp4", "cat-flowers.jpg",
  "oat-intro.mp4", "oat-intro-mobile.mp4", "aseel-flow.mp4", "aseel-flow.webm",
]);
mkdirSync("public/videos", { recursive: true });
for (const name of readdirSync("assets-src/videos")) {
  if (!name.endsWith(".b64") || !keep.has(name.slice(0, -4))) continue;
  const data = Buffer.from(readFileSync(`assets-src/videos/${name}`, "utf8"), "base64");
  writeFileSync(`public/videos/${name.slice(0, -4)}`, data);
}

// Desktop entrance film ships in three base64 parts (push size limit).
{
  const parts = [1, 2, 3].map((i) => readFileSync(`assets-src/videos/oat-intro.mp4.${i}.b64`, "utf8").trim());
  writeFileSync("public/videos/oat-intro.mp4", Buffer.from(parts.join(""), "base64"));
}

mkdirSync("public", { recursive: true });
for (const name of readdirSync("assets-src/images")) {
  if (!name.endsWith(".b64")) continue;
  const data = Buffer.from(readFileSync(`assets-src/images/${name}`, "utf8"), "base64");
  writeFileSync(`public/${name.slice(0, -4)}`, data);
}

// Assistant preview photos ship as base64 text (snapshot push is UTF-8 only);
// decoded at build time, loaded by the page only when a preview is drawn.
for (const cat of readdirSync("assets-src/preview")) {
  mkdirSync(`public/images/preview/${cat}`, { recursive: true });
  for (const name of readdirSync(`assets-src/preview/${cat}`)) {
    if (!name.endsWith(".b64")) continue;
    const data = Buffer.from(readFileSync(`assets-src/preview/${cat}/${name}`, "utf8"), "base64");
    writeFileSync(`public/images/preview/${cat}/${name.slice(0, -4)}`, data);
  }
}

// Assistant recorded voice clips ship as base64 text; decoded at build time,
// loaded by the page only when the customer taps play.
mkdirSync("public/audio/assistant", { recursive: true });
for (const name of readdirSync("assets-src/audio")) {
  if (!name.endsWith(".b64")) continue;
  const data = Buffer.from(readFileSync(`assets-src/audio/${name}`, "utf8"), "base64");
  writeFileSync(`public/audio/assistant/${name.slice(0, -4)}`, data);
}

// Assistant face images ship as base64 text; decoded at build time.
mkdirSync("public/assistant-face", { recursive: true });
for (const name of readdirSync("assets-src/face")) {
  if (!name.endsWith(".b64")) continue;
  const data = Buffer.from(readFileSync(`assets-src/face/${name}`, "utf8"), "base64");
  writeFileSync(`public/assistant-face/${name.slice(0, -4)}`, data);
}

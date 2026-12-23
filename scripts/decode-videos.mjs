import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
// Only the four homepage category clips ship; older clips stay out of the build.
const keep = new Set([
  "cat-food.mp4", "cat-food.jpg", "cat-fashion.mp4", "cat-fashion.jpg",
  "cat-grocery.mp4", "cat-grocery.jpg", "cat-flowers.mp4", "cat-flowers.jpg",
  "oat-intro.mp4", "oat-intro-mobile.mp4",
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

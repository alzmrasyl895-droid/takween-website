import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
mkdirSync("public/videos", { recursive: true });
for (const name of readdirSync("assets-src/videos")) {
  if (!name.endsWith(".b64")) continue;
  const data = Buffer.from(readFileSync(`assets-src/videos/${name}`, "utf8"), "base64");
  writeFileSync(`public/videos/${name.slice(0, -4)}`, data);
}

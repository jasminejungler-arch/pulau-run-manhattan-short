// Bundle once, render out/cast.png and every storyboard beat still cleanly.
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const storyPath = path.resolve("public/story.json");
const story = JSON.parse(fs.readFileSync(storyPath, "utf8"));
const fps = story.fps ?? 30;

fs.mkdirSync(path.resolve("out/storyboard"), { recursive: true });

console.log("Bundling Remotion project once...");
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});

// 1. CastSheet
const castComp = await selectComposition({ serveUrl, id: "CastSheet" });
await renderStill({
  composition: castComp,
  serveUrl,
  frame: 0,
  output: path.resolve("out/cast.png"),
  imageFormat: "png",
  timeoutInMilliseconds: 120000,
});
console.log("Rendered out/cast.png");

// 2. Storyboard stills (1 per beat)
const mapComp = await selectComposition({ serveUrl, id: "MapShort" });
const beats = story.beats ?? [];
for (let i = 0; i < beats.length; i++) {
  const b = beats[i];
  const dur = b.end - b.start;
  const t = b.start + Math.min(Math.max(0.15, dur - 0.12), Math.max(1.2, dur * 0.6));
  const frame = Math.max(0, Math.min(mapComp.durationInFrames - 1, Math.round(t * fps)));
  const outPath = path.resolve(`out/storyboard/beat_${String(i + 1).padStart(2, "0")}.png`);
  await renderStill({
    composition: mapComp,
    serveUrl,
    frame,
    output: outPath,
    imageFormat: "png",
    scale: 0.5,
    timeoutInMilliseconds: 120000,
  });
  console.log(`Beat ${i + 1}/${beats.length} (t=${t.toFixed(2)}s, frame=${frame}) -> ${path.basename(outPath)}`);
}

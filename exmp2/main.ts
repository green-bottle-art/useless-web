import "@pixi/sound";
import { Application, Assets } from "pixi.js";

import { assets } from "./assets.ts";
import { createPlatformer } from "./platformer.ts";

const app = new Application();

await app.init({
  background: "#82d8f5",
  resizeTo: window,
  resolution: Math.min(window.devicePixelRatio, 2),
  autoDensity: true,
  antialias: true,
});

document.getElementById("pixi-container")!.appendChild(app.canvas);

await Assets.load(assets);
app.stage.addChild(createPlatformer(app));

import { sound } from "@pixi/sound";
import { Container, Graphics, Sprite, Text } from "pixi.js";
import type { Application } from "pixi.js";

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;
const WORLD_WIDTH = 2600;
const PLAYER_WIDTH = 39;
const PLAYER_HEIGHT = 55;
const MOVE_SPEED = 280;
const JUMP_SPEED = 520;
const GRAVITY = 1450;

type Platform = { x: number; y: number; width: number; height: number };

const platforms: Platform[] = [
  { x: 0, y: 470, width: 580, height: 70 },
  { x: 650, y: 410, width: 230, height: 34 },
  { x: 970, y: 350, width: 220, height: 34 },
  { x: 1270, y: 415, width: 250, height: 34 },
  { x: 1590, y: 340, width: 220, height: 34 },
  { x: 1890, y: 410, width: 250, height: 34 },
  { x: 2220, y: 470, width: 380, height: 70 },
];

export function createPlatformer(app: Application) {
  const viewport = new Container();
  const world = new Container();
  const ui = new Container();
  const level = new Graphics();
  const player = Sprite.from("bunny");
  const jumpButton = Sprite.from("button");
  const keys = new Set<string>();

  const state = {
    x: 80,
    y: 415,
    velocityX: 0,
    velocityY: 0,
    grounded: false,
  };

  player.anchor.set(0.5, 1);
  player.scale.set(1.5);

  for (const platform of platforms) {
    level
      .roundRect(platform.x, platform.y, platform.width, platform.height, 8)
      .fill({ color: 0x68452e });
    level
      .roundRect(platform.x, platform.y, platform.width, 12, 6)
      .fill({ color: 0x62bd54 });
  }

  world.addChild(level, player);

  const instructions = new Text({
    text: "Move: A/D or \u2190/\u2192    Jump: Space / \u2191",
    style: {
      fill: 0xffffff,
      fontFamily: "Arial",
      fontSize: 20,
      fontWeight: "bold",
      stroke: { color: 0x263238, width: 4 },
    },
  });
  instructions.position.set(24, 20);

  jumpButton.anchor.set(0.5);
  jumpButton.scale.set(0.55);
  jumpButton.position.set(850, 460);
  jumpButton.eventMode = "static";
  jumpButton.cursor = "pointer";
  jumpButton.on("pointerdown", jump);

  const jumpLabel = new Text({
    text: "JUMP",
    style: {
      fill: 0x4a4a4a,
      fontFamily: "Arial",
      fontSize: 25,
      fontWeight: "bold",
    },
  });
  jumpLabel.anchor.set(0.5);
  jumpLabel.position.copyFrom(jumpButton.position);

  ui.addChild(instructions, jumpButton, jumpLabel);
  viewport.addChild(world, ui);
  app.stage.addChild(viewport);

  const fit = (width: number, height: number) => {
    const scale = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
    viewport.scale.set(scale);
    viewport.position.set(
      (width - VIEW_WIDTH * scale) / 2,
      (height - VIEW_HEIGHT * scale) / 2,
    );
  };

  fit(app.screen.width, app.screen.height);
  app.renderer.on("resize", fit);

  function jump() {
    if (!state.grounded) return;

    state.velocityY = -JUMP_SPEED;
    state.grounded = false;
    sound.play("sfx-press");
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (
      ["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)
    ) {
      event.preventDefault();
    }

    keys.add(event.code);
    if (
      !event.repeat &&
      ["Space", "ArrowUp", "KeyW"].includes(event.code)
    ) {
      jump();
    }
  };
  const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code);
  const clearKeys = () => keys.clear();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", clearKeys);

  app.ticker.add((ticker) => {
    const delta = Math.min(ticker.deltaMS / 1000, 1 / 30);
    const direction =
      Number(keys.has("ArrowRight") || keys.has("KeyD")) -
      Number(keys.has("ArrowLeft") || keys.has("KeyA"));

    state.velocityX = direction * MOVE_SPEED;
    const previousX = state.x;
    state.x = Math.max(
      0,
      Math.min(WORLD_WIDTH - PLAYER_WIDTH, state.x + state.velocityX * delta),
    );

    for (const platform of platforms) {
      const overlapsY =
        state.y < platform.y + platform.height &&
        state.y + PLAYER_HEIGHT > platform.y;
      if (!overlapsY) continue;

      if (
        state.velocityX > 0 &&
        previousX + PLAYER_WIDTH <= platform.x &&
        state.x + PLAYER_WIDTH > platform.x
      ) {
        state.x = platform.x - PLAYER_WIDTH;
      } else if (
        state.velocityX < 0 &&
        previousX >= platform.x + platform.width &&
        state.x < platform.x + platform.width
      ) {
        state.x = platform.x + platform.width;
      }
    }

    const previousY = state.y;
    state.velocityY += GRAVITY * delta;
    state.y += state.velocityY * delta;
    state.grounded = false;

    for (const platform of platforms) {
      const overlapsX =
        state.x + PLAYER_WIDTH > platform.x &&
        state.x < platform.x + platform.width;

      if (
        overlapsX &&
        state.velocityY >= 0 &&
        previousY + PLAYER_HEIGHT <= platform.y &&
        state.y + PLAYER_HEIGHT >= platform.y
      ) {
        state.y = platform.y - PLAYER_HEIGHT;
        state.velocityY = 0;
        state.grounded = true;
      } else if (
        overlapsX &&
        state.velocityY < 0 &&
        previousY >= platform.y + platform.height &&
        state.y <= platform.y + platform.height
      ) {
        state.y = platform.y + platform.height;
        state.velocityY = 0;
      }
    }

    if (state.y > VIEW_HEIGHT + 250) {
      state.x = 80;
      state.y = 415;
      state.velocityY = 0;
    }

    player.position.set(state.x + PLAYER_WIDTH / 2, state.y + PLAYER_HEIGHT);
    world.x = -Math.max(
      0,
      Math.min(WORLD_WIDTH - VIEW_WIDTH, state.x - VIEW_WIDTH * 0.35),
    );
  });

  return viewport;
}

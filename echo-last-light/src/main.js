import Phaser from "phaser";
import { MenuScene } from "./scenes/MenuScene.js";
import { WorldScene } from "./scenes/WorldScene.js";
import { DungeonScene } from "./scenes/DungeonScene.js";
import "./style.css";

const config = {
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#101712",
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH, width: 960, height: 540 },
  render: { antialias: true, pixelArt: false, powerPreference: "high-performance" },
  physics: { default: "arcade", arcade: { debug: false } },
  input: { activePointers: 4 },
  scene: [MenuScene, WorldScene, DungeonScene]
};

const game = new Phaser.Game(config);

// Mobile lifecycle safety: pause while another app or screen is active.
document.addEventListener("visibilitychange", () => {
  const activeScenes = game.scene.getScenes(true);
  if (document.hidden) {
    activeScenes.forEach((scene) => scene.autosave?.());
    activeScenes.forEach((scene) => scene.scene.pause());
  } else {
    activeScenes.forEach((scene) => scene.scene.resume());
  }
});

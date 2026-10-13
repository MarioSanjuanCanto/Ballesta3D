import { Game } from "./Game.js";

const container = document.querySelector("#app");
const game = new Game(container);

game.start();

window.addEventListener("pagehide", () => game.dispose(), { once: true });

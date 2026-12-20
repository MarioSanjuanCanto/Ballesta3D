export class HUD {
  constructor(container, gameState, options = {}) {
    const quickStartRound = options.quickStartRound ?? 7;
    this.gameState = gameState;
    this.onStart = options.onStart ?? (() => {});
    this.root = document.createElement("section");
    this.root.className = "hud";
    this.root.setAttribute("aria-label", "Información de la partida");
    this.root.innerHTML = `
      <div class="hud__score">PUNTOS <strong>0</strong></div>
      <div class="hud__round">RONDA <strong>0 / 10</strong></div>
      <div class="hud__crosshair" aria-hidden="true">+</div>
      <div class="hud__overlay">
        <div class="hud__panel">
          <h1 class="hud__title">Ballesta3D</h1>
          <p class="hud__message">Supera 10 rondas y consigue la mayor puntuación.</p>
          <ul class="hud__instructions">
            <li><strong>WASD</strong> para moverte por la cabina.</li>
            <li><strong>Ratón</strong> para apuntar.</li>
            <li><strong>Clic izquierdo</strong> para cargar y disparar.</li>
            <li><strong>Clic derecho</strong> para acercar la vista.</li>
          </ul>
          <div class="hud__actions">
            <button class="hud__button" type="button">INICIAR PARTIDA</button>
            <button class="hud__button hud__button--quick" type="button">Ir a la ronda ${quickStartRound}</button>
          </div>
        </div>
      </div>
    `;
    container.append(this.root);

    this.scoreElement = this.root.querySelector(".hud__score strong");
    this.roundElement = this.root.querySelector(".hud__round strong");
    this.overlayElement = this.root.querySelector(".hud__overlay");
    this.titleElement = this.root.querySelector(".hud__title");
    this.messageElement = this.root.querySelector(".hud__message");
    this.instructionsElement = this.root.querySelector(".hud__instructions");
    this.buttonElement = this.root.querySelector(".hud__button");
    this.quickButton = this.root.querySelector(".hud__button--quick");
    this.handleStart = () => this.onStart();
    this.handleQuickStart = () => this.onStart(quickStartRound);
    this.quickButton.addEventListener("click", this.handleQuickStart);
    this.buttonElement.addEventListener("click", this.handleStart);
    this.unsubscribe = gameState.onScoreChange((score) => {
      this.scoreElement.textContent = String(score);
    });
    this.unsubscribeRound = gameState.onRoundChange((round) => {
      this.roundElement.textContent = `${round} / 10`;
    });
    this.unsubscribeStatus = gameState.onStatusChange((status) => {
      this.updateScreen(status);
    });
  }

  updateScreen(status) {
    this.overlayElement.classList.toggle(
      "hud__overlay--hidden",
      status === "playing",
    );

    if (status === "finished") {
      this.titleElement.textContent = "¡Partida terminada!";
      this.messageElement.textContent = `Puntuación final: ${this.gameState.score}`;
      this.instructionsElement.hidden = true;
      this.buttonElement.textContent = "JUGAR DE NUEVO";
      this.buttonElement.focus();
      return;
    }

    if (status === "ready") {
      this.titleElement.textContent = "Ballesta3D";
      this.messageElement.textContent =
        "Supera 10 rondas y consigue la mayor puntuación.";
      this.instructionsElement.hidden = false;
      this.buttonElement.textContent = "INICIAR PARTIDA";
    }
  }

  dispose() {
    this.unsubscribe?.();
    this.unsubscribeRound?.();
    this.unsubscribeStatus?.();
    this.buttonElement.removeEventListener("click", this.handleStart);
    this.quickButton.removeEventListener("click", this.handleQuickStart);
    this.root.remove();
  }
}

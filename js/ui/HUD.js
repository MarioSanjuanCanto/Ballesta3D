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
      <button class="hud__menu" type="button" aria-keyshortcuts="M">Menú <kbd>M</kbd></button>
      <div class="hud__hint" hidden>
        <span>Muévete con <kbd>A</kbd> y <kbd>D</kbd> y espera a que se abra el paso.</span>
        <span hidden></span>
      </div>
      <div class="hud__crosshair" aria-hidden="true">+</div>
      <div class="hud__overlay">
        <div class="hud__panel">
          <h1 class="hud__title">Ballesta3D</h1>
          <p class="hud__message"></p>
          <ul class="hud__instructions">
            <li><strong>WASD</strong> para moverte por la cabina.</li>
            <li><strong>Ratón</strong> para apuntar.</li>
            <li><strong>Clic izquierdo</strong> para cargar y disparar.</li>
            <li><strong>Clic derecho</strong> para acercar la vista.</li>
          </ul>
          <button class="hud__button hud__button--resume" type="button" hidden>Continuar</button>
          <div class="hud__actions">
            <button class="hud__button hud__button--start" type="button">INICIAR PARTIDA</button>
            <button class="hud__button hud__button--quick" type="button">Ir a la ronda ${quickStartRound}</button>
            <button class="hud__button hud__button--night" type="button">Patio nocturno</button>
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
    this.buttonElement = this.root.querySelector(".hud__button--start");
    this.quickButton = this.root.querySelector(".hud__button--quick");
    this.nightButton = this.root.querySelector(".hud__button--night");
    this.resumeButton = this.root.querySelector(".hud__button--resume");
    this.menuButton = this.root.querySelector(".hud__menu");
    this.hint = this.root.querySelector(".hud__hint");
    this.courtyardHint = this.hint.firstElementChild;
    this.switchHint = this.hint.lastElementChild;
    this.handleMenu = options.onMenu ?? (() => {});
    this.handleMenuKey = (event) => {
      if (event.code === "KeyM" && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) {
        this.handleMenu();
      }
    };
    this.handleNight = () => this.onStart(1, true);
    this.nightButton.addEventListener("click", this.handleNight);
    this.resumeButton.addEventListener("click", this.handleMenu);
    this.menuButton.addEventListener("click", this.handleMenu);
    window.addEventListener("keydown", this.handleMenuKey);
    this.handleStart = () => this.onStart();
    this.handleQuickStart = () => this.onStart(quickStartRound);
    this.quickButton.addEventListener("click", this.handleQuickStart);
    this.buttonElement.addEventListener("click", this.handleStart);
    this.unsubscribe = gameState.onScoreChange((score) => {
      this.scoreElement.textContent = String(score);
    });
    this.unsubscribeRound = gameState.onRoundChange((round) => {
      this.roundElement.textContent = `${round} / ${gameState.maxRounds}`;
    });
    this.unsubscribeStatus = gameState.onStatusChange((status) => {
      this.updateScreen(status);
    });
  }

  updateView(lookingBack) {
    if (this.lookingBack === lookingBack) return;
    this.lookingBack = lookingBack;
    const otherField = lookingBack !== this.gameState.courtyard;
    this.hint.hidden = !otherField && !this.gameState.courtyard;
    this.courtyardHint.hidden = otherField;
    this.switchHint.hidden = !otherField;
    this.switchHint.textContent = lookingBack
      ? "Pulsa M y elige Patio nocturno para jugar aquí."
      : "Pulsa M para volver al cañón o gira hacia el patio.";
  }

  updateScreen(status) {
    this.overlayElement.classList.toggle(
      "hud__overlay--hidden",
      status === "playing",
    );

    const night = this.gameState.courtyard;
    this.root.classList.toggle("hud--night", night);
    this.menuButton.hidden = status !== "playing";
    this.hint.hidden = true;
    this.lookingBack = null;
    this.resumeButton.hidden = status !== "paused";
    this.instructionsElement.hidden = status === "finished" || status === "paused";

    if (status === "paused") {
      this.titleElement.textContent = "Pausa";
      this.messageElement.textContent = "Continúa o empieza una partida nueva.";
      this.buttonElement.textContent = "INICIAR PARTIDA";
      this.resumeButton.focus();
      return;
    }

    if (status === "finished") {
      this.titleElement.textContent = night ? "¡Patio completado!" : "¡Partida terminada!";
      this.messageElement.textContent = `Puntuación final: ${this.gameState.score}`;
      this.buttonElement.textContent = night ? "INICIAR PARTIDA" : "JUGAR DE NUEVO";
      (night ? this.nightButton : this.buttonElement).focus();
      return;
    }

    if (status === "ready") {
      this.titleElement.textContent = "Ballesta3D";
      this.messageElement.textContent =
        "10 rondas en el cañón o 3 en el patio trasero.";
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
    this.nightButton.removeEventListener("click", this.handleNight);
    this.resumeButton.removeEventListener("click", this.handleMenu);
    this.menuButton.removeEventListener("click", this.handleMenu);
    window.removeEventListener("keydown", this.handleMenuKey);
    this.root.remove();
  }
}

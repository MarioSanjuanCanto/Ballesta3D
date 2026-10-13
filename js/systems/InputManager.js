const MOVEMENT_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
]);

export class InputManager {
  constructor(element) {
    // Inicializar todos los estados y registrar todos los eventos
    this.element = element;
    this.pressedKeys = new Set();
    this.pointerLocked = false;
    this.mouseDelta = { x: 0, y: 0 };
    this.shootButtonHeld = false;
    this.shootReleased = false;
    this.aiming = false;

    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleWindowBlur = this.handleWindowBlur.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    this.handleContextMenu = this.handleContextMenu.bind(this);
    this.handlePointerLockChange = this.handlePointerLockChange.bind(this);
    this.requestPointerLock = this.requestPointerLock.bind(this);

    this.element.tabIndex = 0;
    this.element.setAttribute(
      "aria-label",
      "Campo de tiro 3D. Usa WASD para moverte, mantén el clic izquierdo para cargar el disparo y clic derecho para apuntar.",
    );

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleWindowBlur);
    document.addEventListener("mousemove", this.handleMouseMove);
    document.addEventListener("pointerlockchange", this.handlePointerLockChange);
    this.element.addEventListener("mousedown", this.handleMouseDown);
    window.addEventListener("mouseup", this.handleMouseUp);
    this.element.addEventListener("contextmenu", this.handleContextMenu);
    this.element.addEventListener("click", this.requestPointerLock);
  }

  //para cuanod se pulse WASD registrarlo
  handleKeyDown(event) {
    if (MOVEMENT_KEYS.has(event.code)) {
      event.preventDefault();
      this.pressedKeys.add(event.code);
    }
  }

  //Cuando se suelta se elimina del registro 
  handleKeyUp(event) {
    if (MOVEMENT_KEYS.has(event.code)) {
      event.preventDefault();
      this.pressedKeys.delete(event.code);
    }
  }

  handleWindowBlur() {
    this.pressedKeys.clear();
    this.shootButtonHeld = false;
    this.shootReleased = false;
    this.aiming = false;
    this.resetMouseDelta();
  }

  //resgistrar el movimeinto del mouse
  handleMouseMove(event) {
    if (!this.pointerLocked) {
      return;
    }

    this.mouseDelta.x += event.movementX;
    this.mouseDelta.y += event.movementY;
  }

  //resgistrar cuando se pulsan teclas del mouse
  handleMouseDown(event) {
    if (event.button === 0) {
      this.shootButtonHeld = true;
    }

    if (event.button === 2 && this.pointerLocked) {
      this.aiming = true;
    }
  }

  //resgistrar cuando se dejan de pulsar teclas del mouse
  handleMouseUp(event) {
    if (event.button === 0 && this.shootButtonHeld) {
      this.shootButtonHeld = false;
      this.shootReleased = true;
    }

    if (event.button === 2) {
      this.aiming = false;
    }
  }

  //evitar que aparezca el menú de navegador al pulsar click izquierdo
  handleContextMenu(event) {
    event.preventDefault();
  }

  //Comprobar si el cursor está bloqueado
  handlePointerLockChange() {
    this.pointerLocked = document.pointerLockElement === this.element;
    if (!this.pointerLocked) {
      this.aiming = false;
    }
    this.resetMouseDelta();
  }

  //Caputar el mosue para que no escape del juego
  requestPointerLock() {
    this.element.focus();

    if (document.pointerLockElement !== this.element) {
      const pointerLockRequest = this.element.requestPointerLock();
      pointerLockRequest?.catch(() => {
        this.pointerLocked = false;
        this.resetMouseDelta();
      });
    }
  }

  //da true si alguna de las teclas indicasdas está pulsada
  isPressed(...codes) {
    return codes.some((code) => this.pressedKeys.has(code));
  }

  //convertir pulsado de teclas en direcciones de movimiento
  getMovementAxes() {
    const horizontal =
      Number(this.isPressed("KeyD")) - Number(this.isPressed("KeyA"));
    const forward =
      Number(this.isPressed("KeyW")) - Number(this.isPressed("KeyS"));

    return { horizontal, forward };
  }

  //desplazamiento acumulado del mouse
  consumeMouseDelta() {
    const delta = { ...this.mouseDelta };
    this.resetMouseDelta();
    return delta;
  }

  //para saber si se está cargando el disparo de la balelsta
  isChargingShot() {
    return this.shootButtonHeld;
  }

  //indica que se debe realizar el disparo cuanod se ha soltado el botón
  consumeShootRelease() {
    const released = this.shootReleased;
    this.shootReleased = false;
    return released;
  }

  //el apuntar con la cámara
  isAiming() {
    return this.aiming;
  }

  resetMouseDelta() {
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
  }

  //reiniciar teclas y liberar cursor
  reset() {
    this.pressedKeys.clear();
    this.shootButtonHeld = false;
    this.shootReleased = false;
    this.aiming = false;
    this.resetMouseDelta();

    if (document.pointerLockElement === this.element) {
      document.exitPointerLock();
    }
  }

  //Eliminar elemenots registrados para cuando se cierre el juego
  dispose() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleWindowBlur);
    document.removeEventListener("mousemove", this.handleMouseMove);
    document.removeEventListener(
      "pointerlockchange",
      this.handlePointerLockChange,
    );
    this.element.removeEventListener("mousedown", this.handleMouseDown);
    window.removeEventListener("mouseup", this.handleMouseUp);
    this.element.removeEventListener("contextmenu", this.handleContextMenu);
    this.element.removeEventListener("click", this.requestPointerLock);
    this.reset();
  }
}

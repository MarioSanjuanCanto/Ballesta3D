import * as THREE from "three";

const WORLD_UP = new THREE.Vector3(0, 1, 0);

export class Player {
  constructor(camera, inputManager, options = {}) {
    //Como no, inicializar cosas, entre ellas la c´ámara y el input manager
    this.camera = camera;
    this.inputManager = inputManager; //aquí se asignar al jugador el input manager
    this.movementSpeed = options.movementSpeed ?? 3.5;
    this.mouseSensitivity = options.mouseSensitivity ?? 0.002;
    this.maxPitch = options.maxPitch ?? Math.PI / 2 - 0.12;
    this.normalFieldOfView = options.normalFieldOfView ?? this.camera.fov;
    this.aimingFieldOfView = options.aimingFieldOfView ?? 38;
    this.zoomSpeed = options.zoomSpeed ?? 10;
    //limites de la cabina
    this.bounds = {
      minX: options.bounds?.minX ?? -4,
      maxX: options.bounds?.maxX ?? 4,
      minZ: options.bounds?.minZ ?? 0.8,
      maxZ: options.bounds?.maxZ ?? 6.5,
    };

    this.forwardDirection = new THREE.Vector3();
    this.rightDirection = new THREE.Vector3();
    this.movement = new THREE.Vector3();
    this.initialPosition = this.camera.position.clone();
    this.initialQuaternion = this.camera.quaternion.clone();

    const rotation = new THREE.Euler().setFromQuaternion(
      this.camera.quaternion,
      "YXZ",
    );
    this.pitch = rotation.x;
    this.yaw = rotation.y;
    this.camera.rotation.order = "YXZ";
  }

  //devoler la caámara a su posicion orignal
  reset(rearView = false) {
    this.camera.position.copy(this.initialPosition);
    this.camera.quaternion.copy(this.initialQuaternion);
    if (rearView) {
      this.camera.position.z = this.bounds.minZ + (this.bounds.maxZ - this.bounds.minZ) * 0.3;
      this.camera.rotation.set(0, Math.PI, 0, "YXZ");
    }
    this.camera.rotation.order = "YXZ";

    const rotation = new THREE.Euler().setFromQuaternion(
      this.camera.quaternion,
      "YXZ",
    );
    this.pitch = rotation.x;
    this.yaw = rotation.y;
    this.camera.fov = this.normalFieldOfView;
    this.camera.updateProjectionMatrix();
  }

  //actualizar al jguador en cada fotograma
  update(deltaTime) {
    this.updateAim();
    this.updatePosition(deltaTime);
    this.updateZoom(deltaTime);
  }

  //comprubea si el input manager detecta el aputnado para aputnar y reducir el field of view de la camara con un lerp
  updateZoom(deltaTime) {
    const targetFieldOfView = this.inputManager.isAiming()
      ? this.aimingFieldOfView
      : this.normalFieldOfView;
    const smoothFactor = 1 - Math.exp(-this.zoomSpeed * deltaTime);

    this.camera.fov = THREE.MathUtils.lerp(
      this.camera.fov,
      targetFieldOfView,
      smoothFactor,
    );
    this.camera.updateProjectionMatrix();
  }

  //mover la cámara según el mouse
  updateAim() {
    const mouseDelta = this.inputManager.consumeMouseDelta();

    this.yaw -= mouseDelta.x * this.mouseSensitivity;
    this.pitch -= mouseDelta.y * this.mouseSensitivity;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch,
      -this.maxPitch,
      this.maxPitch,
    );

    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }

  //mover al jugador según su input manager (WASD)
  updatePosition(deltaTime) {
    const axes = this.inputManager.getMovementAxes();

    if (axes.horizontal === 0 && axes.forward === 0) {
      return;
    }

    this.camera.getWorldDirection(this.forwardDirection);
    this.forwardDirection.y = 0;

    if (this.forwardDirection.lengthSq() < Number.EPSILON) {
      this.forwardDirection.set(0, 0, -1);
    } else {
      this.forwardDirection.normalize();
    }

    this.rightDirection
      .crossVectors(this.forwardDirection, WORLD_UP)
      .normalize();
    this.movement
      .copy(this.forwardDirection)
      .multiplyScalar(axes.forward)
      .addScaledVector(this.rightDirection, axes.horizontal);

    if (this.movement.lengthSq() > 1) {
      this.movement.normalize();
    }

    this.camera.position.addScaledVector(
      this.movement,
      this.movementSpeed * deltaTime,
    );

    //que no pueda salirse de la cabina
    this.camera.position.x = THREE.MathUtils.clamp(
      this.camera.position.x,
      this.bounds.minX,
      this.bounds.maxX,
    );
    this.camera.position.z = THREE.MathUtils.clamp(
      this.camera.position.z,
      this.bounds.minZ,
      this.bounds.maxZ,
    );
  }
}

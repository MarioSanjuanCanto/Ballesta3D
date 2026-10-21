import * as THREE from "three";

export class Weapon extends THREE.Group {
  constructor(options = {}) {
    super();

    this.name = "CrossbowWeapon";
    this.minimumShotStrength = options.minimumShotStrength ?? 24;
    this.maximumShotStrength = options.maximumShotStrength ?? 44;
    this.aimDistance = options.aimDistance ?? 40;
    this.chargeTime = options.chargeTime ?? 1.5;
    this.strength = 0;
    this.fireCooldown = options.fireCooldown ?? 0.35;
    this.cooldownRemaining = 0;
    this.stringPullDistance = options.stringPullDistance ?? 0.42;
    this.stringResponseSpeed = options.stringResponseSpeed ?? 14;
    this.recoilDistance = options.recoilDistance ?? 0.12;
    this.recoilRotation = options.recoilRotation ?? 0.06;
    this.recoilRecoverySpeed = options.recoilRecoverySpeed ?? 12;
    this.maximumChargeVibrationDistance =
      options.maximumChargeVibrationDistance ?? 0.012;
    this.maximumChargeVibrationRotation =
      options.maximumChargeVibrationRotation ?? 0.008;
    this.maximumChargeVibrationSpeed =
      options.maximumChargeVibrationSpeed ?? 38;
    this.displayedStrength = 0;
    this.recoil = 0;
    this.maximumChargeTime = 0;
    this.isMaximumChargeVibrating = false;

    //construir piezas de la ballesta
    const wood = new THREE.MeshLambertMaterial({
      color: 0x5b351f,
    });
    const metal = new THREE.MeshLambertMaterial({
      color: 0x4b5154,
    });

    //cuerpo madera
    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 1.05),
      wood,
    );
    stock.name = "CrossbowStock";
    stock.position.z = -0.25;
    this.add(stock);

    //arco de madera
    const limbs = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.08, 0.09),
      wood,
    );
    limbs.name = "CrossbowLimbs";
    limbs.position.z = -0.7;
    this.add(limbs);

    //guia metalica
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.08, 1.2),
      metal,
    );
    rail.name = "CrossbowRail";
    rail.position.set(0, 0.08, -0.34);
    this.add(rail);

    // Punto desde el que sale la flecha, situado sobre la guía de la ballesta.
    this.shotOrigin = new THREE.Object3D();
    this.shotOrigin.name = "CrossbowShotOrigin";
    this.shotOrigin.position.set(0, 0.1, -0.55);
    this.add(this.shotOrigin);

    this.createString();

    this.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
      }
    });
    this.position.set(0.42, -0.34, -0.72);
    this.rotation.set(-0.08, -0.08, 0);
    this.basePosition = this.position.clone();
    this.baseRotationX = this.rotation.x;
    this.baseRotationZ = this.rotation.z;
    this.updateAnimation();
  }

  //crear el hilo uno para cada lado

  createString() {
    const string = new THREE.Group();
    string.name = "CrossbowString";
    const geometry = new THREE.CylinderGeometry(0.015, 0.015, 1, 8);
    const material = new THREE.MeshBasicMaterial({ color: 0xffdc73 });

    this.leftString = new THREE.Mesh(geometry, material);
    this.rightString = new THREE.Mesh(geometry, material);
    this.leftString.name = "CrossbowStringLeft";
    this.rightString.name = "CrossbowStringRight";
    string.add(this.leftString, this.rightString);
    this.add(string);
  }

  //actualizar posicion de la cuerda -> se anima en update animtion
  updateStringSegment(segment, start, end) {
    const direction = end.clone().sub(start);
    const length = direction.length();

    segment.position.copy(start).add(end).multiplyScalar(0.5);
    segment.scale.set(1, length, 1);
    segment.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      direction.normalize(),
    );
  }

  update(deltaTime, isCharging) {
    this.cooldownRemaining = Math.max(0, this.cooldownRemaining - deltaTime);

    //actualizar tiempo espera entre disparos
    if (isCharging && this.cooldownRemaining === 0) {
      this.strength = Math.min(1, this.strength + deltaTime / this.chargeTime);
    }

    this.isMaximumChargeVibrating = isCharging && this.strength >= 1;
    this.maximumChargeTime = this.isMaximumChargeVibrating
      ? this.maximumChargeTime + deltaTime
      : 0;

    this.displayedStrength = THREE.MathUtils.damp(
      this.displayedStrength,
      this.strength,
      this.stringResponseSpeed,
      deltaTime,
    );
    this.recoil = THREE.MathUtils.damp(
      this.recoil,
      0,
      this.recoilRecoverySpeed,
      deltaTime,
    );
    this.updateAnimation();
  }

  updateAnimation() {
    const leftEnd = new THREE.Vector3(-0.47, 0.08, -0.7);
    const center = new THREE.Vector3(
      0,
      0.08,
      -0.7 + this.displayedStrength * this.stringPullDistance,
    );
    //actualizar las cuerdas
    const rightEnd = new THREE.Vector3(0.47, 0.08, -0.7);
    this.updateStringSegment(this.leftString, leftEnd, center);
    this.updateStringSegment(this.rightString, center, rightEnd);

    //aplicar recoil
    this.position.copy(this.basePosition);
    this.position.z += this.recoil * this.recoilDistance;
    this.rotation.x = this.baseRotationX + this.recoil * this.recoilRotation;
    this.rotation.z = this.baseRotationZ;

    //vibracion senoidal de la ballesta
    if (this.isMaximumChargeVibrating) {
      const vibration = Math.sin(
        this.maximumChargeTime * this.maximumChargeVibrationSpeed,
      );
      this.position.x += vibration * this.maximumChargeVibrationDistance;
      this.rotation.z += vibration * this.maximumChargeVibrationRotation;
    }
  }

  reset() {
    this.strength = 0;
    this.displayedStrength = 0;
    this.recoil = 0;
    this.maximumChargeTime = 0;
    this.isMaximumChargeVibrating = false;
    this.cooldownRemaining = 0;
    this.updateAnimation();
  }

  //disparar la flecha
  fire(camera) {
    if (this.cooldownRemaining > 0) {
      this.strength = 0;
      return null;
    }

    const speed = THREE.MathUtils.lerp(
      this.minimumShotStrength,
      this.maximumShotStrength,
      this.strength,
    );
    this.strength = 0;
    this.recoil = 1;
    this.cooldownRemaining = this.fireCooldown;

    const position = new THREE.Vector3();
    const aimPoint = new THREE.Vector3();
    const direction = new THREE.Vector3();
    this.updateWorldMatrix(true, false);
    this.shotOrigin.getWorldPosition(position);
    camera.getWorldPosition(aimPoint);
    camera.getWorldDirection(direction);
    aimPoint.addScaledVector(direction, this.aimDistance);
    direction.subVectors(aimPoint, position).normalize();

    //devuelve valores del disparo de posicion direccion y velocidad
    return {
      position,
      direction,
      speed,
    };
  }
}

import * as THREE from "three";

import { Target } from "../entities/Target.js";

export class TargetManager extends THREE.Group {
  constructor(levels, materials, collisionSystem, options = {}) {
    super();

    //guardar la configuración general
    this.name = "TargetManager";
    this.levels = levels;
    this.materials = materials;
    this.collisionSystem = collisionSystem;
    this.pointsPerHit = options.pointsPerHit ?? 100;
    this.onRoundChange = options.onRoundChange ?? (() => {});
    this.onGameComplete = options.onGameComplete ?? (() => {});
    this.initialTargetCount = options.initialTargetCount ?? 2;
    this.maximumTargetCount = options.maximumTargetCount ?? 12;
    this.maximumTargetRound = options.maximumTargetRound ?? 10;
    this.sizes = options.sizes ?? [0.7, 0.85, 1, 1.15];
    this.movingTargetsStartRound = options.movingTargetsStartRound ?? 2;
    this.hardDifficultyRound = options.hardDifficultyRound ?? 7;
    this.mediumSizeMultiplier = options.mediumSizeMultiplier ?? 0.85;
    this.hardSizeMultiplier = options.hardSizeMultiplier ?? 0.7;
    this.movementRange = options.movementRange ?? 0.9;
    this.baseMovementSpeed = options.baseMovementSpeed ?? 0.7;
    this.movementSpeedPerRound = options.movementSpeedPerRound ?? 0.1;
    this.round = 0;
    this.targets = [];
  }

  startNextRound() {
    //comprobar no haber alcanzado última ronda
    if (this.round >= this.maximumTargetRound) {
      return;
    }

    this.round += 1;
    const positions = this.createAvailablePositions();
    const hardRound = this.round >= this.hardDifficultyRound;
    let sizeMultiplier = 1;
    if (this.round >= 4) {
      sizeMultiplier = this.mediumSizeMultiplier;
    }
    if (hardRound) {
      sizeMultiplier = this.hardSizeMultiplier;
    }

    const movingFrequency = hardRound ? 2 : 3;
    let targetCount = this.initialTargetCount + this.round - 1;
    if (this.round >= 5) {
      targetCount += 1;
    }
    if (this.round === this.maximumTargetRound) {
      targetCount += 1;
    }
    //cantidad de dianas por ronda
    targetCount = Math.min(
      positions.length,
      this.maximumTargetCount,
      targetCount,
    );

    //obtener posiciones para las siguintes dianas
    for (let index = 0; index < targetCount; index += 1) {
      const position = positions[index];
      //creamos un objeto target por cada posicoin elegida
      const target = new Target({
        ...position,
        size: this.sizes[index % this.sizes.length] * sizeMultiplier, //modficiar el tamaño de las dianas 
        points: this.pointsPerHit,
        materials: this.materials,
        isMoving:
          this.round >= this.movingTargetsStartRound &&
          index % movingFrequency === 0, //para que se mueve teine que ser divisble el índice por la frecuencia (ej 1 de acada 2)
        movementRange: this.movementRange,
        movementSpeed:
          this.baseMovementSpeed +
          (this.round - 1) * this.movementSpeedPerRound,
        movementPhase: index,
      });

      target.name = `Round${this.round}Target${index + 1}`;
      this.targets.push(target);
      this.add(target);
      target.updateWorldMatrix(true, true);
      this.collisionSystem.registerTarget(target);
    }

    this.onRoundChange(this.round, targetCount);
  }

  //por cada barar de madera se crean 4 posiciones
  createAvailablePositions() {
    const positions = [];
    const slots = [-7.5, -2.5, 2.5, 7.5];

    this.levels.forEach((level) => {
      slots.forEach((x) => {
        positions.push({ x, y: level.height + 1.15, z: level.z + 0.22 });
      });
    });

    for (let index = positions.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [positions[index], positions[randomIndex]] = [
        positions[randomIndex],
        positions[index],
      ];
    }

    return positions;
  }

  //actualiza las dianas activas
  update(deltaTime) {
    [...this.targets].forEach((target) => {
      if (target.update(deltaTime)) {
        this.removeTarget(target);
      }
    });
  }

  //Desactiva la colisión y comienza el efecto visual del impacto.
  hitTarget(target, projectile) {
    if (!this.targets.includes(target) || !target.startHit(projectile)) {
      return false;
    }

    this.collisionSystem.unregisterTarget(target);
    return true;
  }

  //lo borra cuando recibe impacto
  removeTarget(target) {
    const index = this.targets.indexOf(target);
    if (index === -1) {
      return;
    }

    this.collisionSystem.unregisterTarget(target);
    this.targets.splice(index, 1);
    this.remove(target);
    target.dispose();

    if (this.targets.length === 0) {
      if (this.round >= this.maximumTargetRound) {
        this.onGameComplete();
      } else {
        this.startNextRound();
      }
    }
  }

  //borrar todas las dianas en caso de que se reinicie el jeugo
  clearTargets() {
    [...this.targets].forEach((target) => {
      this.collisionSystem.unregisterTarget(target);
      this.remove(target);
      target.dispose();
    });
    this.targets.length = 0;
  }

  reset() {
    this.clearTargets();
    this.round = 0;
  }
}

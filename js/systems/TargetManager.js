import * as THREE from "three";

import { Target } from "../entities/Target.js";

// En cada raíl se combinan un recorrido exterior y otro interior.
const ADVANCED_PATTERNS = [
  ["infinity", "horizontal"],
  ["ellipse", "infinity"],
  ["infinity", "ellipse"],
];

function shuffle(positions) {
  for (let index = positions.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [positions[index], positions[randomIndex]] = [
      positions[randomIndex],
      positions[index],
    ];
  }
  return positions;
}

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
    this.rounds = options.rounds;
    this.maximumTargetRound = this.rounds?.length ?? options.maximumTargetRound ?? 10;
    this.sizes = options.sizes ?? [0.7, 0.85, 1, 1.15];
    this.movingTargetsStartRound = options.movingTargetsStartRound ?? 2;
    this.hardDifficultyRound = options.hardDifficultyRound ?? 7;
    this.mediumSizeMultiplier = options.mediumSizeMultiplier ?? 0.85;
    this.hardSizeMultiplier = options.hardSizeMultiplier ?? 0.7;
    this.movementRange = options.movementRange ?? 0.9;
    this.hardOuterRange = options.hardOuterRange ?? 1.75;
    this.hardInnerRange = options.hardInnerRange ?? 2.1;
    this.verticalRange = options.verticalRange ?? 1;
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
    const targets = this.rounds
      ? this.rounds[this.round - 1]
      : this.createCanyonRound();

    for (const [index, options] of targets.entries()) {
      const target = new Target({
        points: this.pointsPerHit,
        materials: this.materials,
        ...options,
      });

      target.name = `Round${this.round}Target${index + 1}`;
      this.targets.push(target);
      this.add(target);
      target.updateWorldMatrix(true, true);
      this.collisionSystem.registerTarget(target);
    }

    this.onRoundChange(this.round, targets.length);
  }

  createCanyonRound() {
    const hardRound = this.round >= this.hardDifficultyRound;
    const positions =
      hardRound && this.round >= this.movingTargetsStartRound
        ? this.createAdvancedPositions()
        : this.createAvailablePositions();
    let sizeMultiplier = 1;
    if (this.round >= 4) {
      sizeMultiplier = this.mediumSizeMultiplier;
    }
    if (hardRound) {
      sizeMultiplier = this.hardSizeMultiplier;
    }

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

    return positions.slice(0, targetCount).map((position, index) => ({
      ...position,
      size: this.sizes[index % this.sizes.length] * sizeMultiplier,
      verticalRange: this.verticalRange,
      movementSpeed:
        this.baseMovementSpeed + (this.round - 1) * this.movementSpeedPerRound,
      movementPhase: index,
    }));
  }

  // Cuatro huecos por raíl. Al principio solo se practica el movimiento lateral.
  createAvailablePositions() {
    const positions = [];
    const slots = [-7.5, -2.5, 2.5, 7.5];

    this.levels.forEach((level) => {
      slots.forEach((x) => {
        positions.push({ x, y: level.height + 1.15, z: level.z + 0.22 });
      });
    });

    shuffle(positions);
    if (this.round >= this.movingTargetsStartRound) {
      for (let index = 0; index < positions.length; index += 3) {
        positions[index].movementPattern = "horizontal";
        positions[index].movementRange = this.movementRange;
      }
    }
    return positions;
  }

  createAdvancedPositions() {
    const moving = [];
    const fixed = [];
    this.levels.forEach((level, index) => {
      // Una móvil por mitad, con el infinito más cercano en un extremo despejado.
      const side = Math.random() < 0.5 ? -1 : 1;
      const outer = side * 6.3;
      const inner = -side * 2.25;
      // Los raíles de ShootingRange tienen un grosor de 0.28.
      const row = { railTop: level.height + 0.14, z: level.z + 0.22 };
      const [outerPattern, innerPattern] =
        ADVANCED_PATTERNS[index % ADVANCED_PATTERNS.length];
      moving.push(
        {
          ...row,
          x: outer,
          movementPattern: outerPattern,
          movementRange: this.hardOuterRange,
        },
        {
          ...row,
          x: inner,
          movementPattern: innerPattern,
          movementRange: this.hardInnerRange,
        },
      );
      fixed.push({ ...row, x: -outer }, { ...row, x: -inner });
    });

    // Intercalar los huecos conserva la proporción de una móvil de cada dos.
    shuffle(fixed);
    return moving.flatMap((position, index) => [position, fixed[index]]);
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

  reset(firstRound = 1) {
    this.clearTargets();
    // startNextRound incrementa el contador antes de crear las dianas.
    this.round = firstRound - 1;
  }
}

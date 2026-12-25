import * as THREE from "three";

import { GAME_CONFIG } from "./config.js";
import { Player } from "./entities/Player.js";
import { Projectile } from "./entities/Projectile.js";
import { Weapon } from "./entities/Weapon.js";
import { AudioManager } from "./systems/AudioManager.js";
import { CollisionSystem } from "./systems/CollisionSystem.js";
import { GameState } from "./systems/GameState.js";
import { InputManager } from "./systems/InputManager.js";
import { TargetManager } from "./systems/TargetManager.js";
import { HUD } from "./ui/HUD.js";
import { Cabin } from "./world/Cabin.js";
import { Courtyard } from "./world/Courtyard.js";
import { Lighting } from "./world/Lighting.js";
import { ShootingRange } from "./world/ShootingRange.js";

export class Game {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.clock = new THREE.Clock();
    this.animationFrameId = null;

    this.animate = this.animate.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.startGame = this.startGame.bind(this);
    this.finishGame = this.finishGame.bind(this);

    this.createCamera();
    this.createRenderer();
    this.createWorld();
    this.createPlayer();
    this.createShootingSystem();

    window.addEventListener("resize", this.handleResize);
  }

  createCamera() {
    const { fieldOfView, near, far, position, target } = GAME_CONFIG.camera;
    const aspect = this.container.clientWidth / this.container.clientHeight;

    this.camera = new THREE.PerspectiveCamera(fieldOfView, aspect, near, far);
    this.camera.position.set(position.x, position.y, position.z);
    this.camera.lookAt(target.x, target.y, target.z);
  }

  createRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, GAME_CONFIG.renderer.maxPixelRatio),
    );
    this.renderer.setSize(
      this.container.clientWidth,
      this.container.clientHeight,
      false,
    );
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.append(this.renderer.domElement);
  }

  createWorld() {
    this.scene.background = new THREE.Color(GAME_CONFIG.backgroundColor);

    this.daylight = new Lighting();
    this.cabin = new Cabin(GAME_CONFIG.world.cabin);
    this.scene.add(this.daylight, this.cabin);

    this.shootingRange = new ShootingRange(GAME_CONFIG.world.shootingRange);
    this.courtyard = new Courtyard(
      this.cabin.depth,
      this.shootingRange.railMaterial.map,
    );
    this.scene.add(this.shootingRange, this.courtyard);
    this.setNight(false);
  }

  setNight(night) {
    this.daylight.visible = !night;
    this.courtyard.lights.visible = night;
    this.courtyard.sky.visible = night;
    this.courtyard.panels.forEach((panel) => { panel.visible = night; });
    this.scene.fog = night
      ? new THREE.Fog(0x28213e, 21, 65)
      : new THREE.Fog(GAME_CONFIG.backgroundColor, 48, 105);
    this.scene.background.set(night ? 0x171731 : GAME_CONFIG.backgroundColor);
  }

  createPlayer() {
    const cabinConfig = GAME_CONFIG.world.cabin;
    const playerConfig = GAME_CONFIG.player;
    const sideLimit = cabinConfig.width / 2 - playerConfig.collisionPadding;

    this.inputManager = new InputManager(this.renderer.domElement);
    this.player = new Player(this.camera, this.inputManager, {
      ...playerConfig,
      bounds: {
        minX: -sideLimit,
        maxX: sideLimit,
        minZ: playerConfig.frontPadding,
        maxZ: cabinConfig.depth - playerConfig.collisionPadding,
      },
    });
  }

  createShootingSystem() {
    this.gameState = new GameState();
    this.hud = new HUD(this.container, this.gameState, {
      onStart: this.startGame,
      onMenu: () => this.toggleMenu(),
      quickStartRound: GAME_CONFIG.targets.hardDifficultyRound,
    });
    this.audioManager = new AudioManager(GAME_CONFIG.audio);

    this.weapon = new Weapon(GAME_CONFIG.weapon); //asignar el arma a la cámara
    this.scene.add(this.camera);
    this.camera.add(this.weapon);

    this.projectileGroup = new THREE.Group();
    this.projectileGroup.name = "Projectiles";
    this.scene.add(this.projectileGroup);

    this.collisionSystem = new CollisionSystem(this.projectileGroup, {
      projectileLifetime: GAME_CONFIG.weapon.projectileLifetime,
      onTargetHit: (projectile, target) => {
        if (!this.targetManager.hitTarget(target, projectile)) {
          return;
        }

        this.audioManager.playTargetHit();
        const points = target.userData.points;
        this.gameState.addScore(points);
      },
    });
    this.collisionSystem.registerStaticWalls([
      ...this.shootingRange.getCollisionWalls(),
      ...this.courtyard.getCollisionWalls(),
      ...this.cabin.getBackWalls(),
    ]);

    const materials = this.shootingRange.getTargetMaterials();
    const callbacks = {
      pointsPerHit: GAME_CONFIG.weapon.pointsPerHit,
      onRoundChange: (round) => this.gameState.setRound(round),
      onGameComplete: this.finishGame,
    };
    this.canyonTargets = new TargetManager(
      this.shootingRange.getTargetLevels(), materials, this.collisionSystem,
      { ...GAME_CONFIG.targets, ...callbacks },
    );
    this.courtyardTargets = new TargetManager(
      [], materials, this.collisionSystem,
      { rounds: this.courtyard.getRounds(), ...callbacks },
    );
    this.shootingRange.add(this.canyonTargets);
    this.courtyard.add(this.courtyardTargets);
    this.targetManager = this.canyonTargets;
    this.scene.updateMatrixWorld(true);
  }

  startGame(firstRound = 1, courtyard = false) {
    this.collisionSystem.clearProjectiles();
    const nextManager = courtyard ? this.courtyardTargets : this.canyonTargets;
    if (this.targetManager !== nextManager) {
      this.targetManager.clearTargets();
      this.targetManager = nextManager;
    }
    this.targetManager.reset(firstRound);
    this.courtyard.reset();
    this.setNight(courtyard);
    this.collisionSystem.setObstacles(courtyard ? this.courtyard.panels : []);
    this.inputManager.reset();
    this.player.reset(courtyard);
    this.weapon.reset();
    this.gameState.startGame(this.targetManager.maximumTargetRound, courtyard);
    this.targetManager.startNextRound();
  }

  toggleMenu() {
    this.inputManager.reset();
    if (this.gameState.isPlaying()) {
      this.gameState.setStatus("paused");
    } else if (this.gameState.status === "paused") {
      this.gameState.setStatus("playing");
    }
  }

  finishGame() {
    this.collisionSystem.clearProjectiles();
    this.inputManager.reset();
    this.weapon.reset();
    this.gameState.finishGame();
  }

  start() {
    if (this.animationFrameId !== null) {
      return;
    }

    this.clock.start();
    this.animate();
  }

  animate() {
    const deltaTime = Math.min(this.clock.getDelta(), 0.05);

    if (this.gameState.isPlaying()) {
      this.player.update(deltaTime);
      this.hud.updateView(Math.cos(this.player.yaw) < 0);
      if (this.gameState.courtyard) {
        this.courtyard.update(deltaTime, this.gameState.round);
      }
      this.targetManager.update(deltaTime);
      this.weapon.update(deltaTime, this.inputManager.isChargingShot());

      if (this.inputManager.consumeShootRelease()) {
        const shot = this.weapon.fire(this.camera);
        if (shot) {
          this.audioManager.playShoot();
          this.collisionSystem.launch(
            new Projectile(),
            shot.position,
            shot.direction,
            shot.speed,
          );
        }
      }

      this.collisionSystem.update(deltaTime);
    }

    this.renderer.render(this.scene, this.camera);
    this.animationFrameId = window.requestAnimationFrame(this.animate);
  }

  handleResize() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    if (width === 0 || height === 0) {
      return;
    }

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, GAME_CONFIG.renderer.maxPixelRatio),
    );
    this.renderer.setSize(width, height, false);
  }

  dispose() {
    window.removeEventListener("resize", this.handleResize);
    this.inputManager.dispose();
    this.targetManager.clearTargets();
    this.collisionSystem.dispose();
    this.courtyard.haloMap.dispose();
    this.audioManager.dispose();
    this.hud.dispose();

    if (this.animationFrameId !== null) {
      window.cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    this.scene.traverse((object) => {
      if (object.isInstancedMesh) {
        object.dispose();
      }
      if (!object.isMesh && !object.isSprite && !object.isPoints) {
        return;
      }

      object.geometry.dispose();

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      materials.forEach((material) => material.dispose());
    });

    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

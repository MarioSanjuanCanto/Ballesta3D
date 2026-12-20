export const GAME_CONFIG = Object.freeze({
  backgroundColor: 0x8ebbd5,
  camera: Object.freeze({
    fieldOfView: 60,
    near: 0.1,
    far: 200,
    position: Object.freeze({ x: 0, y: 2.5, z: 6.3 }),
    target: Object.freeze({ x: 0, y: -2, z: -28 }),
  }),
  renderer: Object.freeze({
    maxPixelRatio: 2,
  }),
  audio: Object.freeze({
    shootVolume: 0.55,
    targetHitVolume: 0.7,
  }),
  player: Object.freeze({
    movementSpeed: 3.5,
    mouseSensitivity: 0.002,
    collisionPadding: 0.5,
    frontPadding: 0.8,
    maxPitch: Math.PI / 2 - 0.12,
    normalFieldOfView: 60,
    aimingFieldOfView: 38,
    zoomSpeed: 10,
  }),
  weapon: Object.freeze({
    minimumShotStrength: 4,
    maximumShotStrength: 84,
    chargeTime: 1.5,
    fireCooldown: 0.35,
    stringPullDistance: 0.65,
    stringResponseSpeed: 14,
    recoilDistance: 0.12,
    recoilRotation: 0.06,
    recoilRecoverySpeed: 12,
    maximumChargeVibrationDistance: 0.012,
    maximumChargeVibrationRotation: 0.008,
    maximumChargeVibrationSpeed: 38,
    projectileLifetime: 8,
    pointsPerHit: 100,
  }),
  targets: Object.freeze({
    initialTargetCount: 2,
    maximumTargetCount: 12,
    maximumTargetRound: 10,
    sizes: Object.freeze([0.7, 0.85, 1, 1.15]),
    movingTargetsStartRound: 2,
    hardDifficultyRound: 7,
    mediumSizeMultiplier: 0.85,
    hardSizeMultiplier: 0.7,
    movementRange: 0.9,
    hardOuterRange: 1.75,
    hardInnerRange: 2.1,
    verticalRange: 1,
    baseMovementSpeed: 0.7,
    movementSpeedPerRound: 0.1,
  }),
  world: Object.freeze({
    cabin: Object.freeze({
      width: 12,
      depth: 7.5,
      height: 5.5,
      windowWidth: 9,
      windowBottom: 1,
      windowTop: 4.8,
    }),
    shootingRange: Object.freeze({
      width: 44,
      depth: 70,
      canyonWidth: 19,
      canyonDepth: 10,
      waterTextureUrl: new URL("../images/water.jpg", import.meta.url).href,
      woodTextureUrl: new URL("../images/wood512.jpg", import.meta.url).href,
      trees: Object.freeze({
        modelUrl: new URL(
          "../models/low_poly_tree_concept.glb",
          import.meta.url,
        ).href,
        placements: Object.freeze([
          Object.freeze({
            x: -12, y: 5.9, z: -8, scale: 3.4, rotationY: 0.3,
          }),
          Object.freeze({
            x: 12.2, y: 6.4, z: -10, scale: 3.8, rotationY: -0.5,
          }),
          Object.freeze({
            x: -12.8, y: 7.9, z: -25, scale: 4.2, rotationY: 0.8,
          }),
          Object.freeze({
            x: 13, y: 8.6, z: -28, scale: 3.7, rotationY: -0.2,
          }),
          Object.freeze({
            x: -13.8, y: 10.3, z: -47, scale: 4.7, rotationY: 0.5,
          }),
          Object.freeze({
            x: 14, y: 11.5, z: -50, scale: 4.3, rotationY: -0.7,
          }),
        ]),
      }),
    }),
  }),
});

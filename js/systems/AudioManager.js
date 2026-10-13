
//paths a los sonidos del juego
const SOUND_PATHS = {
  targetHit: "../../audio/TargetSuccessHit.mp3",
  shoot: "../../audio/XbowShoot.mp3",
};

export class AudioManager {
  constructor(options = {}) {
    this.sounds = new Map();
    this.activeSounds = new Set();

    this.addSound("targetHit", SOUND_PATHS.targetHit, options.targetHitVolume ?? 0.7);
    this.addSound("shoot", SOUND_PATHS.shoot, options.shootVolume ?? 0.55);
  }

  //Crea el audio lo configura y precarga
  addSound(name, relativePath, volume) {
    const audio = new Audio(new URL(relativePath, import.meta.url));
    audio.preload = "auto";
    audio.volume = volume;
    audio.load();
    this.sounds.set(name, audio);
  }

  //Busca el nodi lo clona y reproduce
  play(name) {
    const template = this.sounds.get(name);
    if (!template) {
      return;
    }

    const sound = template.cloneNode(true);
    sound.volume = template.volume;
    this.activeSounds.add(sound);

    const forgetSound = () => this.activeSounds.delete(sound);
    sound.addEventListener("ended", forgetSound, { once: true });
    sound.addEventListener("error", forgetSound, { once: true });
    sound.play().catch(forgetSound);
  }

  //cuando aceritas
  playTargetHit() {
    this.play("targetHit");
  }

  //Cuando disparas
  playShoot() {
    this.play("shoot");
  }


  //Eliminar los aduios cuando se acaba el juego
  dispose() {
    this.activeSounds.forEach((sound) => {
      sound.pause();
      sound.currentTime = 0;
    });
    this.activeSounds.clear();

    this.sounds.forEach((sound) => sound.pause());
    this.sounds.clear();
  }
}

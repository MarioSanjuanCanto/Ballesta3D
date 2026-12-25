export class GameState {
  constructor() {
    this.score = 0;
    this.round = 0;
    this.status = "ready";
    this.maxRounds = 10;
    this.courtyard = false;
    this.scoreListeners = new Set();
    this.roundListeners = new Set();
    this.statusListeners = new Set();
  }

  // Este script es para actualizar variables del estado del juego

  startGame(maxRounds = 10, courtyard = false) {
    this.maxRounds = maxRounds;
    this.courtyard = courtyard;
    this.score = 0;
    this.round = 0;
    this.scoreListeners.forEach((listener) => listener(this.score, 0));
    this.roundListeners.forEach((listener) => listener(this.round));
    this.setStatus("playing");
  }

  finishGame() {
    this.setStatus("finished");
  }

  isPlaying() {
    return this.status === "playing";
  }

  addScore(points) {
    this.score += points;
    this.scoreListeners.forEach((listener) => listener(this.score, points));
  }

  onScoreChange(listener) {
    this.scoreListeners.add(listener);
    listener(this.score, 0);

    return () => this.scoreListeners.delete(listener);
  }

  setRound(round) {
    this.round = round;
    this.roundListeners.forEach((listener) => listener(this.round));
  }

  onRoundChange(listener) {
    this.roundListeners.add(listener);
    listener(this.round);

    return () => this.roundListeners.delete(listener);
  }

  setStatus(status) {
    this.status = status;
    this.statusListeners.forEach((listener) => listener(this.status));
  }

  onStatusChange(listener) {
    this.statusListeners.add(listener);
    listener(this.status);

    return () => this.statusListeners.delete(listener);
  }
}

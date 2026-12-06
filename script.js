const cells = [...document.querySelectorAll(".cell")];
const modeButtons = [...document.querySelectorAll(".mode-button")];
const turnLabel = document.querySelector("#turn-label");
const turnDot = document.querySelector("#turn-dot");
const message = document.querySelector("#message");
const roundNumber = document.querySelector("#round-number");
const scores = { X: 0, O: 0, draw: 0 };
const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
let board = Array(9).fill("");
let turn = "X";
let mode = "friend";
let round = 1;
let finished = false;
let sound = false;
let audio;

function setStatus(text, winner = false) {
  turnLabel.textContent = text;
  turnDot.style.background = winner ? "#78a98a" : turn === "X" ? "#eb714e" : "#78a98a";
}

function render() {
  cells.forEach((cell, index) => {
    const mark = board[index];
    const span = cell.querySelector("span");
    span.textContent = mark === "X" ? "×" : mark === "O" ? "○" : "";
    cell.classList.toggle("played", Boolean(mark));
    cell.classList.toggle("mark-x", mark === "X");
    cell.classList.toggle("mark-o", mark === "O");
    cell.disabled = Boolean(mark) || finished;
    const row = Math.floor(index / 3) + 1;
    const column = index % 3 + 1;
    cell.setAttribute("aria-label", `Row ${row}, column ${column}, ${mark ? mark : "empty"}`);
  });
  document.querySelector("#score-x").textContent = scores.X;
  document.querySelector("#score-o").textContent = scores.O;
  document.querySelector("#score-draw").textContent = scores.draw;
  roundNumber.textContent = String(round).padStart(2, "0");
}

function playTone(frequency = 440, duration = .07) {
  if (!sound) return;
  audio ||= new AudioContext();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = frequency;
  oscillator.type = "sine";
  gain.gain.setValueAtTime(.045, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

function place(index) {
  if (finished || board[index]) return;
  board[index] = turn;
  playTone(turn === "X" ? 390 : 520);
  const winningLine = wins.find(line => line.every(position => board[position] === turn));
  if (winningLine) {
    finished = true;
    scores[turn]++;
    winningLine.forEach(position => cells[position].classList.add("winner"));
    message.textContent = mode === "computer" && turn === "O" ? "The computer got this one. Rematch?" : `${turn} takes the round. Nicely played!`;
    setStatus(`${turn} WINS!`, true);
    playTone(660, .16);
  } else if (board.every(Boolean)) {
    finished = true;
    scores.draw++;
    message.textContent = "A perfect tie. Call it a rematch?";
    setStatus("IT'S A DRAW");
    playTone(330, .16);
  } else {
    turn = turn === "X" ? "O" : "X";
    setStatus(mode === "computer" && turn === "O" ? "THINKING…" : `${turn}'S TURN`);
    message.textContent = mode === "computer" && turn === "O" ? "The computer is thinking…" : "Looking good. Your move.";
  }
  render();
  if (!finished && mode === "computer" && turn === "O") window.setTimeout(computerMove, 380);
}

function computerMove() {
  if (finished || turn !== "O") return;
  const open = board.map((mark, index) => mark ? -1 : index).filter(index => index >= 0);
  const findMove = (player) => {
    for (const index of open) {
      const next = [...board];
      next[index] = player;
      if (wins.some(line => line.every(position => next[position] === player))) return index;
    }
    return null;
  };
  const move = findMove("O") ?? findMove("X") ?? (board[4] ? null : 4) ?? open[Math.floor(Math.random() * open.length)];
  if (move !== undefined && move !== null) place(move);
}

function resetRound(isNewGame = false) {
  if (isNewGame) round = 1;
  else round++;
  board = Array(9).fill("");
  turn = "X";
  finished = false;
  cells.forEach(cell => cell.classList.remove("winner"));
  message.textContent = "Looking good. Make your first move.";
  setStatus("X'S TURN");
  render();
  cells[0].focus({ preventScroll: true });
}

function newGame() {
  scores.X = 0;
  scores.O = 0;
  scores.draw = 0;
  resetRound(true);
}

cells.forEach(cell => cell.addEventListener("click", () => place(Number(cell.dataset.cell))));
document.querySelector("#reset-round").addEventListener("click", resetRound);
document.querySelector("#new-game").addEventListener("click", newGame);
modeButtons.forEach(button => button.addEventListener("click", () => {
  if (mode === button.dataset.mode) return;
  mode = button.dataset.mode;
  modeButtons.forEach(item => {
    const active = item === button;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  newGame();
}));
document.querySelector(".sound-button").addEventListener("click", async event => {
  sound = !sound;
  if (sound && !audio) audio = new AudioContext();
  if (sound && audio.state === "suspended") await audio.resume();
  event.currentTarget.setAttribute("aria-pressed", String(sound));
  document.querySelector(".sound-label").textContent = sound ? "SOUND ON" : "SOUND OFF";
  playTone(520);
});
document.addEventListener("keydown", event => {
  if (/^[1-9]$/.test(event.key)) {
    const index = Number(event.key) - 1;
    place(index);
    cells[index].focus({ preventScroll: true });
  } else if (event.key.toLowerCase() === "r" && !event.metaKey && !event.ctrlKey && !event.altKey) {
    resetRound();
  }
});
render();

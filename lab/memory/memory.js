
const board = document.getElementById("board");
const movesElement = document.getElementById("moves");
const timeElement = document.getElementById("time");
const bestElement = document.getElementById("best");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startButton = document.getElementById("start");

const symbols = ["⚡", "🚀", "👾", "💎", "🌙", "🔥", "🛸", "⭐"];

let roundNumber = 1;
let pairCount = 4;
let deck = [];
let firstCard = null;
let secondCard = null;
let locked = false;
let moves = 0;
let matchedPairs = 0;
let seconds = 0;
let timer = null;
let started = false;
let best = null;
let roundId = 0;

try {
  const saved = localStorage.getItem("neonMemoryBest");
  if (saved !== null) best = Number(saved);
} catch {}

bestElement.textContent = best === null ? "—" : best;

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function formatTime(value) {
  const minutes = Math.floor(value / 60);
  const secs = value % 60;

  return String(minutes).padStart(2, "0") + ":" +
    String(secs).padStart(2, "0");
}

function updateTime() {
  timeElement.textContent = formatTime(seconds);
}

function showOverlay(title, message, buttonText) {
  overlayTitle.textContent = title;
  overlayText.textContent = message;
  startButton.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function getPairsForRound(round) {
  if (round <= 2) return 4;
  if (round <= 4) return 6;
  return 8;
}

function startGame() {
  roundId++;
  clearInterval(timer);

  moves = 0;
  matchedPairs = 0;
  seconds = 0;
  firstCard = null;
  secondCard = null;
  locked = false;
  started = false;

  movesElement.textContent = "0";
  updateTime();


pairCount = getPairsForRound(roundNumber);

const roundSymbols = symbols.slice(0, pairCount);

deck = shuffle([...roundSymbols, ...roundSymbols]).map((symbol, index) => ({
  id: index,
  symbol,
  flipped: false,
  matched: false
}));

showOverlay(
  `ROUND ${roundNumber}`,
  `Найди ${pairCount} пар карт!`,
  "▶ ИГРАТЬ"
);
renderBoard();
return;
}

function renderBoard() {
  board.innerHTML = "";

  deck.forEach(card => {
    const button = document.createElement("button");
    button.className = "card";
    button.type = "button";
    button.textContent = "✦";
    button.setAttribute("aria-label", "Закрытая карта");

    button.addEventListener("click", () => flipCard(card.id));

    board.appendChild(button);
  });
}

function renderCard(card) {
  const button = board.children[card.id];

  button.textContent = card.flipped || card.matched
    ? card.symbol
    : "✦";

  button.classList.toggle("flipped", card.flipped);
  button.classList.toggle("matched", card.matched);

  button.disabled = card.matched;
  button.setAttribute(
    "aria-label",
    card.matched
      ? "Найденная пара " + card.symbol
      : card.flipped
        ? "Карта " + card.symbol
        : "Закрытая карта"
  );
}

function flipCard(id) {
  if (!started || locked) return;

  const card = deck[id];

  if (!card || card.flipped || card.matched) return;

  card.flipped = true;
  renderCard(card);

  if (firstCard === null) {
    firstCard = card;
    return;
  }

  secondCard = card;
  moves++;
  movesElement.textContent = moves;

  if (firstCard.symbol === secondCard.symbol) {
    firstCard.matched = true;
    secondCard.matched = true;

    renderCard(firstCard);
    renderCard(secondCard);

    matchedPairs++;
    firstCard = null;
    secondCard = null;

    if (matchedPairs === pairCount) {
  finishGame();
}

    return;
  }

  locked = true;
  const currentRound = roundId;

  setTimeout(() => {
    if (currentRound !== roundId) return;

    firstCard.flipped = false;
    secondCard.flipped = false;

    renderCard(firstCard);
    renderCard(secondCard);

    firstCard = null;
    secondCard = null;
    locked = false;
  }, 750);
}

function finishGame() {
  started = false;
  clearInterval(timer);

  let recordMessage = "";

  if (best === null || moves < best) {
    best = moves;
    bestElement.textContent = best;

    try {
      localStorage.setItem("neonMemoryBest", String(best));
    } catch {}

    recordMessage = "\nНОВЫЙ РЕКОРД!";
  }

  
showOverlay(
  "ROUND COMPLETE!",
  `Раунд ${roundNumber} пройден! Ходы: ${moves}. Время: ${formatTime(seconds)}`,
  "NEXT ROUND →"
);
}

function beginGame() {
  if (started) return;

  started = true;
  hideOverlay();

  timer = setInterval(() => {
    if (!started) return;

    seconds++;
    updateTime();
  }, 1000);
}


startButton.addEventListener("click", () => {
  if (matchedPairs === pairCount && !started) {
    roundNumber++;
    startGame();
    return;
  }

  beginGame();
});

document.getElementById("restart").addEventListener("click", startGame);

startGame();

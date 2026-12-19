
const SIZE = 4;
const TARGET = 2048;

const boardElement = document.getElementById("board");
const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("best");
const messageElement = document.getElementById("message");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const continueButton = document.getElementById("continue-btn");

let board = [];
let score = 0;
let best = loadBest();
let won = false;
let gameOver = false;
let keepPlaying = false;
let touchStart = null;

function loadBest() {
  try {
    return Number(localStorage.getItem("neon2048-best")) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    localStorage.setItem("neon2048-best", String(best));
  } catch {
    // Игра продолжает работать, даже если хранилище недоступно.
  }
}

function createBoard() {
  board = Array.from({ length: SIZE }, () =>
    Array(SIZE).fill(0)
  );
}

function addTile() {
  const empty = [];

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) {
        empty.push({ r, c });
      }
    }
  }

  if (empty.length === 0) return false;

  const cell = empty[Math.floor(Math.random() * empty.length)];
  board[cell.r][cell.c] = Math.random() < 0.9 ? 2 : 4;

  return true;
}


function render(transitions = []) {
  // Сохраняем реальные позиции старых плиток.
  const oldPositions = new Map();

  for (const cell of boardElement.children) {
    const value = Number(cell.dataset.value);

    if (value > 0) {
      const key = `${cell.dataset.row},${cell.dataset.col}`;
      oldPositions.set(key, cell.getBoundingClientRect());
    }
  }

  boardElement.replaceChildren();

  const newCells = new Map();

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const value = board[r][c];
      const cell = document.createElement("div");

      cell.className = "cell" + (value ? " filled" : "");
      cell.setAttribute("role", "gridcell");
      cell.setAttribute(
        "aria-label",
        value ? String(value) : "Пусто"
      );

      cell.dataset.row = r;
      cell.dataset.col = c;
      cell.dataset.value = value ? String(value) : "";

      if (value) {
        cell.textContent = value;
      }

      boardElement.appendChild(cell);
      newCells.set(`${r},${c}`, cell);
    }
  }

  // Анимируем каждую плитку от её настоящей исходной позиции.
  for (const item of transitions) {
    const fromKey = `${item.fromR},${item.fromC}`;
    const toKey = `${item.toR},${item.toC}`;

    const oldRect = oldPositions.get(fromKey);
    const newCell = newCells.get(toKey);

    if (!oldRect || !newCell) continue;

    const newRect = newCell.getBoundingClientRect();
    const dx = oldRect.left - newRect.left;
    const dy = oldRect.top - newRect.top;

    // Убираем появление, чтобы движение было плавным.
    newCell.classList.remove("filled");

    newCell.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px)`,
          filter: "brightness(1)"
        },
        {
          transform: "translate(0, 0)",
          filter: "brightness(1)"
        }
      ],
      {
        duration: 145,
        easing: "cubic-bezier(0.2, 0.75, 0.25, 1)"
      }
    );

    if (item.merged) {
      newCell.animate(
        [
          { scale: "1" },
          { scale: "1.13", filter: "brightness(1.7)" },
          { scale: "1", filter: "brightness(1)" }
        ],
        {
          duration: 260,
          easing: "ease-out"
        }
      );
    }
  }

  scoreElement.textContent = score;
  bestElement.textContent = best;
}




function showMessage(text) {
  messageElement.textContent = text;
}


function showFloatingScore(points) {
  if (!points) return;

  const popup = document.createElement("div");
  popup.className = "floating-score";
  popup.textContent = `+${points}`;

  boardElement.appendChild(popup);

  popup.addEventListener("animationend", () => {
    popup.remove();
  }, { once: true });
}

function flashBoard() {
  boardElement.classList.remove("merge-flash");

  // Перезапускаем CSS-анимацию.
  void boardElement.offsetWidth;

  boardElement.classList.add("merge-flash");
}


function startGame() {
  createBoard();
  score = 0;
  won = false;
  gameOver = false;
  keepPlaying = false;

  overlay.classList.add("hidden");
  continueButton.classList.remove("hidden");

  addTile();
  addTile();
  render();
  showMessage("SYSTEM READY — LET'S PLAY");
}

function slideLine(line) {
  const values = line.filter(value => value !== 0);
  const result = [];
  let gained = 0;

  for (let i = 0; i < values.length; i++) {
    if (values[i] === values[i + 1]) {
      const merged = values[i] * 2;

      result.push(merged);
      gained += merged;
      i++;
    } else {
      result.push(values[i]);
    }
  }

  while (result.length < SIZE) {
    result.push(0);
  }

  return { line: result, gained };
}

function getLine(r, c, direction) {
  if (direction === "left") {
    return board[r].slice();
  }

  if (direction === "right") {
    return board[r].slice().reverse();
  }

  if (direction === "up") {
    return board.map(row => row[c]);
  }

  return board.map(row => row[c]).reverse();
}

function setLine(r, c, direction, line) {
  if (direction === "left") {
    board[r] = line.slice();
    return;
  }

  if (direction === "right") {
    board[r] = line.slice().reverse();
    return;
  }

  if (direction === "up") {
    for (let i = 0; i < SIZE; i++) {
      board[i][c] = line[i];
    }
    return;
  }

  const reversed = line.slice().reverse();

  for (let i = 0; i < SIZE; i++) {
    board[i][c] = reversed[i];
  }
}

function move(direction) {
  if (gameOver || (!keepPlaying && won)) return;

  const result = calculateMove(direction);

  if (!result.changed) return;

  board = result.nextBoard;
  score += result.gained;

  if (score > best) {
    best = score;
    saveBest();
  }

  // Создаём новые позиции и запускаем движение.
  addTile();
  render(result.transitions);

  // Эти эффекты запускаются после отрисовки поля.
  if (result.gained > 0) {
    showFloatingScore(result.gained);
    flashBoard();
  }

  if (!won && board.some(row => row.includes(TARGET))) {
    won = true;

    if (!keepPlaying) {
      showOverlay(
        "2048 REACHED!",
        "Ты собрал плитку 2048! Можно продолжить игру.",
        true
      );
      return;
    }
  }

  if (!hasMoves()) {
    gameOver = true;
    showOverlay(
      "GAME OVER",
      "Ходов больше нет. Попробуй ещё раз.",
      false
    );
    return;
  }

  showMessage(
    result.gained
      ? `MERGED // +${result.gained} POINTS`
      : "MOVE REGISTERED"
  );
}

function calculateMove(direction) {
  const nextBoard = Array.from(
    { length: SIZE },
    () => Array(SIZE).fill(0)
  );

  const transitions = [];
  let gained = 0;

  for (let i = 0; i < SIZE; i++) {
    // Координаты идут именно в сторону движения.
    const positions = [];

    for (let j = 0; j < SIZE; j++) {
      if (direction === "left") {
        positions.push({ r: i, c: j });
      } else if (direction === "right") {
        positions.push({ r: i, c: SIZE - 1 - j });
      } else if (direction === "up") {
        positions.push({ r: j, c: i });
      } else {
        positions.push({ r: SIZE - 1 - j, c: i });
      }
    }

    const tiles = positions
      .map(pos => ({
        ...pos,
        value: board[pos.r][pos.c]
      }))
      .filter(tile => tile.value !== 0);

    const result = [];

    for (let j = 0; j < tiles.length; j++) {
      const first = tiles[j];
      const second = tiles[j + 1];

      if (second && first.value === second.value) {
        const value = first.value * 2;

        result.push({
          value,
          source: first,
          merged: true
        });

        gained += value;
        j++;
      } else {
        result.push({
          value: first.value,
          source: first,
          merged: false
        });
      }
    }

    result.forEach((tile, j) => {
      const target = positions[j];

      nextBoard[target.r][target.c] = tile.value;

      transitions.push({
        fromR: tile.source.r,
        fromC: tile.source.c,
        toR: target.r,
        toC: target.c,
        merged: tile.merged
      });
    });
  }

  const changed = nextBoard.some((row, r) =>
    row.some((value, c) => value !== board[r][c])
  );

  return { nextBoard, transitions, gained, changed };
}

function hasMoves() {
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) return true;

      if (c + 1 < SIZE && board[r][c] === board[r][c + 1]) {
        return true;
      }

      if (r + 1 < SIZE && board[r][c] === board[r + 1][c]) {
        return true;
      }
    }
  }

  return false;
}

function showOverlay(title, text, canContinue) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  continueButton.classList.toggle("hidden", !canContinue);
  overlay.classList.remove("hidden");
}

function handleKey(event) {
  const key = event.key.toLowerCase();

  const directions = {
    arrowleft: "left",
    a: "left",
    arrowright: "right",
    d: "right",
    arrowup: "up",
    w: "up",
    arrowdown: "down",
    s: "down"
  };

  const direction = directions[key];
  if (!direction) return;

  event.preventDefault();
  move(direction);
}

document.addEventListener("keydown", handleKey);

document.getElementById("restart").addEventListener("click", startGame);
document.getElementById("play-again").addEventListener("click", startGame);

continueButton.addEventListener("click", () => {
  keepPlaying = true;
  overlay.classList.add("hidden");

  if (!hasMoves()) {
    gameOver = true;
    showOverlay("GAME OVER", "Ходов больше нет. Попробуй ещё раз.", false);
  } else {
    showMessage("2048 UNLOCKED — KEEP PLAYING");
  }
});

boardElement.addEventListener("touchstart", event => {
  const touch = event.changedTouches[0];
  touchStart = { x: touch.clientX, y: touch.clientY };
}, { passive: true });

boardElement.addEventListener("touchend", event => {
  if (!touchStart) return;

  const touch = event.changedTouches[0];
  const dx = touch.clientX - touchStart.x;
  const dy = touch.clientY - touchStart.y;
  touchStart = null;

  if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    move(dx > 0 ? "right" : "left");
  } else {
    move(dy > 0 ? "down" : "up");
  }
}, { passive: true });


document.getElementById("backToMenu")?.addEventListener("click", () => {
  window.location.href = "../menu/menu.html";
});

document.getElementById("restartGame")?.addEventListener("click", () => {
  startGame();
});


startGame();

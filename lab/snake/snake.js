
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const bestElement = document.getElementById("best");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const startButton = document.getElementById("start");

const CELLS = 24;
const CELL = canvas.width / CELLS;

let snake = [];
let food = {};
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let score = 0;
let best = 0;
let running = false;
let ended = false;
let timer = null;

try {
  best = Number(localStorage.getItem("neonSnakeBest")) || 0;
} catch {}

bestElement.textContent = best;

function randomFood() {
  let position;

  do {
    position = {
      x: Math.floor(Math.random() * CELLS),
      y: Math.floor(Math.random() * CELLS)
    };
  } while (snake.some(part =>
    part.x === position.x && part.y === position.y
  ));

  return position;
}

function draw() {
  ctx.fillStyle = "#070b19";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#19213a";
  ctx.lineWidth = 1;

  for (let i = 0; i <= CELLS; i++) {
    const p = i * CELL;

    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(canvas.width, p);
    ctx.stroke();
  }

  // Еда
  const fx = (food.x + 0.5) * CELL;
  const fy = (food.y + 0.5) * CELL;

  ctx.save();
  ctx.shadowColor = "#ff3bce";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ff3bce";
  ctx.beginPath();
  ctx.arc(fx, fy, CELL * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Змейка
  snake.forEach((part, index) => {
    const inset = 2.5;

    ctx.save();
    ctx.fillStyle = index === 0 ? "#b5ffff" : "#32f6ff";
    ctx.shadowColor = "#32f6ff";
    ctx.shadowBlur = index === 0 ? 17 : 8;

    ctx.fillRect(
      part.x * CELL + inset,
      part.y * CELL + inset,
      CELL - inset * 2,
      CELL - inset * 2
    );

    ctx.restore();
  }

  );
}

function showOverlay(title, message, buttonText) {
  overlayTitle.textContent = title;
  overlayText.textContent = message;
  startButton.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function startGame() {
  clearInterval(timer);

  snake = [
    { x: 8, y: 12 },
    { x: 7, y: 12 },
    { x: 6, y: 12 }
  ];

  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  running = true;
  ended = false;
  food = randomFood();

  scoreElement.textContent = score;
  overlay.classList.add("hidden");

  draw();
  timer = setInterval(tick, 115);
}

function endGame(won = false) {
  running = false;
  ended = true;
  clearInterval(timer);

  showOverlay(
    won ? "YOU WIN!" : "GAME OVER",
    won ? "Отличная игра!" : "Счёт: " + score,
    "↻ RETRY"
  );

  draw();
}

function tick() {
  if (!running) return;

  direction = { ...nextDirection };

  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y
  };

  const eating = head.x === food.x && head.y === food.y;

  const body = eating ? snake : snake.slice(0, -1);

  const hitWall =
    head.x < 0 || head.x >= CELLS ||
    head.y < 0 || head.y >= CELLS;

  const hitBody = body.some(part =>
    part.x === head.x && part.y === head.y
  );

  if (hitWall || hitBody) {
    endGame();
    return;
  }

  snake.unshift(head);

  if (eating) {
    score += 10;
    scoreElement.textContent = score;

    if (score > best) {
      best = score;
      bestElement.textContent = best;

      try {
        localStorage.setItem("neonSnakeBest", best);
      } catch {}
    }

    if (snake.length === CELLS * CELLS) {
      draw();
      endGame(true);
      return;
    }

    food = randomFood();
  } else {
    snake.pop();
  }

  draw();
}

function changeDirection(name) {
  if (!running) return;

  const directions = {
    up:    { x: 0, y: -1 },
    down:  { x: 0, y: 1 },
    left:  { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  const next = directions[name];
  if (!next) return;

  // Запрещаем разворот прямо в противоположную сторону.
  if (
    next.x === -direction.x &&
    next.y === -direction.y
  ) return;

  nextDirection = next;
}

document.addEventListener("keydown", event => {
  const keys = {
    ArrowUp: "up",
    w: "up",
    ArrowDown: "down",
    s: "down",
    ArrowLeft: "left",
    a: "left",
    ArrowRight: "right",
    d: "right"
  };

  const key = event.key.length === 1
    ? event.key.toLowerCase()
    : event.key;

  const name = keys[key];

  if (name) {
    event.preventDefault();
    changeDirection(name);
  }

  if (event.key === "Enter" && !running) {
    startGame();
  }
});

document.querySelectorAll("[data-dir]").forEach(button => {
  button.addEventListener("click", () => {
    changeDirection(button.dataset.dir);
  });
});

startButton.addEventListener("click", startGame);
document.getElementById("restart").addEventListener("click", startGame);

// Показываем игровое поле перед первым запуском.
snake = [
  { x: 8, y: 12 },
  { x: 7, y: 12 },
  { x: 6, y: 12 }
];
food = { x: 15, y: 12 };
draw();

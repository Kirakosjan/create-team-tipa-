

const gameButtons = document.querySelectorAll(".play-button");

gameButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const game = button.dataset.game;

    if (game === "2048") {
      window.location.href = "../2048/2048.html";
    }

    if (game === "snake") {
      window.location.href = "../snake/snake.html";
    }
    
  });
});

document.getElementById("memoryButton")?.addEventListener("click", () => {
  window.location.href = "../memory/memory.html";
});
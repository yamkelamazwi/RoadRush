const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Prevent mobile browsers from scrolling during swipes
canvas.style.touchAction = "none";

const laneWidth = canvas.width / 3;

const carImage = new Image();
carImage.src = "Designer.png";

const player = {
  lane: 1,
  y: 500
};

function moveLeft() {
  if (player.lane > 0) {
    player.lane--;
    gameLoop();
  }
}

function moveRight() {
  if (player.lane < 2) {
    player.lane++;
    gameLoop();
  }
}

// Desktop keyboard controls
document.addEventListener("keydown", function(event) {
  if (event.key === "ArrowLeft") {
    moveLeft();
  }

  if (event.key === "ArrowRight") {
    moveRight();
  }
});

// Mobile swipe controls
let touchStartX = 0;

canvas.addEventListener("touchstart", function(event) {
  touchStartX = event.touches[0].clientX;
});

canvas.addEventListener("touchend", function(event) {
  let touchEndX = event.changedTouches[0].clientX;
  let swipeDistance = touchEndX - touchStartX;

  // Swipe left: move the car left
  if (swipeDistance < -30) {
    moveLeft();
  }

  // Swipe right: move the car right
  if (swipeDistance > 30) {
    moveRight();
  }
});

function drawRoad() {
  ctx.fillStyle = "gray";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawPlayer() {
  const x =
    player.lane * laneWidth +
    laneWidth / 2 -
    25;

  ctx.drawImage(
    carImage,
    x,
    player.y,
    50,
    80
  );
}

function gameLoop() {
  drawRoad();
  drawPlayer();
}

carImage.onload = function() {
  gameLoop();
};

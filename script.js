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
  if (swipeDistance < -20) {
    moveLeft();
  }

  // Swipe right: move the car right
  if (swipeDistance > 20) {
    moveRight();
  }
});

function drawRoad() {
  // Road background
  ctx.fillStyle = "#292b35";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Red and white retro stripes along the road edges
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.fillStyle = "#ff5c5c";
    ctx.fillRect(0, y, 8, 20);
    ctx.fillRect(canvas.width - 8, y, 8, 20);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, y + 20, 8, 20);
    ctx.fillRect(canvas.width - 8, y + 20, 8, 20);
  }

  // Dashed lines separating the three lanes
  ctx.strokeStyle = "#f7e9a0";
  ctx.lineWidth = 4;
  ctx.setLineDash([25, 20]);

  ctx.beginPath();
  ctx.moveTo(laneWidth, 0);
  ctx.lineTo(laneWidth, canvas.height);
  ctx.moveTo(laneWidth * 2, 0);
  ctx.lineTo(laneWidth * 2, canvas.height);
  ctx.stroke();

  // Turn off dashes so they don't affect later drawing
  ctx.setLineDash([]);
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

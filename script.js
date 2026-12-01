const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.style.touchAction = "none";

const laneWidth = canvas.width / 3;
const levelScore = 200;
const winningScore = 25 * levelScore;

const carImage = new Image();
carImage.src = "Designer.png";

const enemyCarImages = [];

const enemy1 = new Image();
enemy1.src = "Enemy1.png";
enemyCarImages.push(enemy1);

const enemy2 = new Image();
enemy2.src = "Enemy2.png";
enemyCarImages.push(enemy2);

const player = {
  lane: 1,
  visualLane: 1,
  y: 480
};

const themes = [
  { road: "#292b35", grass: "#347a45", line: "#f7e9a0", scenery: ["🌲", "🌳"] },
  { road: "#333044", grass: "#493c63", line: "#ffe066", scenery: ["🌴", "🌵"] },
  { road: "#263c4a", grass: "#28666e", line: "#9bf6ff", scenery: ["🌲", "🌴"] },
  { road: "#403436", grass: "#766044", line: "#ffd6a5", scenery: ["🌵", "🪨"] },
  { road: "#292943", grass: "#394c70", line: "#ffadad", scenery: ["🌳", "🌲"] }
];

const obstacleEmojis = ["🛢️", "🪨", "🚧"];

let obstacles = [];
let score = 0;
let level = 1;
let highScore = 0;
let savedScores = [];
let gameState = "ready";
let roadOffset = 0;
let spawnTimer = 1;
let lastTime = 0;
let levelMessage = "";
let levelMessageTimer = 0;

try {
  const savedData = JSON.parse(localStorage.getItem("roadRushData"));

  if (savedData) {
    highScore = savedData.highScore || 0;
    savedScores = savedData.scores || [];
  }
} catch (error) {
  highScore = 0;
  savedScores = [];
}

function moveLeft() {
  if (player.lane > 0) {
    player.lane--;
  }
}

function moveRight() {
  if (player.lane < 2) {
    player.lane++;
  }
}

document.addEventListener("keydown", function(event) {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    event.preventDefault();

    if (gameState === "playing" && !event.repeat) {
      moveLeft();
    }
  }

  if (event.key === "ArrowRight" || event.key.toLowerToLowerCase === "d") {
    event.preventDefault();

    if (gameState === "playing" && !event.repeat) {
      moveRight();
    }
  }

  if (
    gameState !== "playing" &&
    (event.key === "Enter" || event.code === "Space")
  ) {
    startGame();
  }
});

let touchStartX = 0;

canvas.addEventListener("touchstart", function(event) {
  touchStartX = event.touches[0].clientX;
}, { passive: true });

canvas.addEventListener("touchend", function(event) {
  if (gameState !== "playing") {
    return;
  }

  const touchEndX = event.changedTouches[0].clientX;
  const swipeDistance = touchEndX - touchStartX;
  const swipeThreshold = 20;

  if (swipeDistance < -swipeThreshold) {
    moveLeft();
  }

  if (swipeDistance > swipeThreshold) {
    moveRight();
  }
}, { passive: true });

canvas.addEventListener("click", function() {
  if (gameState !== "playing") {
    startGame();
  }
});

function startGame() {
  score = 0;
  level = 1;
  player.lane = 1;
  player.visualLane = 1;
  obstacles = [];
  roadOffset = 0;
  spawnTimer = 1;
  levelMessage = "";
  levelMessageTimer = 0;
  gameState = "playing";
  lastTime = 0;

  requestAnimationFrame(gameLoop);
}

function saveScore() {
  if (score > highScore) {
    highScore = score;
  }

  savedScores.unshift(Math.floor(score));
  savedScores = savedScores.slice(0, 5);

  try {
    localStorage.setItem("roadRushData", JSON.stringify({
      highScore: highScore,
      scores: savedScores
    }));
  } catch (error) {
    // The game can continue if browser storage is unavailable.
  }
}

function finishGame(newState) {
  gameState = newState;
  saveScore();
}

function addObstacle() {
  const randomLane = Math.floor(Math.random() * 3);
  const useEnemyCar = Math.random() < 0.5;

  if (useEnemyCar) {
    const randomEnemy =
      Math.floor(Math.random() * enemyCarImages.length);

    obstacles.push({
      lane: randomLane,
      y: -70,
      type: "enemy",
      image: enemyCarImages[randomEnemy]
    });
  } else {
    const randomEmoji =
      obstacleEmojis[
        Math.floor(Math.random() * obstacleEmojis.length)
      ];

    obstacles.push({
      lane: randomLane,
      y: -40,
      type: "emoji",
      emoji: randomEmoji
    });
  }
}

function updateGame(deltaTime) {
  // Smoothly move the car between lanes.
  player.visualLane +=
    (player.lane - player.visualLane) *
    Math.min(1, deltaTime * 12);

  score += deltaTime * 10;

  const newLevel = Math.min(
    25,
    Math.floor(score / levelScore) + 1
  );

  if (newLevel > level) {
    level = newLevel;
    levelMessage = "LEVEL " + level + "!";
    levelMessageTimer = 2;
  }

  if (levelMessageTimer > 0) {
    levelMessageTimer -= deltaTime;
  }

  const speed = 220 + (level - 1) * 12;
  roadOffset += speed * deltaTime;

  spawnTimer -= deltaTime;

  if (spawnTimer <= 0) {
    addObstacle();

    // Level 1: every 3 seconds.
    // Level 25: every 0.6 seconds.
    const spawnInterval = Math.max(
      0.6,
      3 - (level - 1) * 0.1
    );

    spawnTimer = spawnInterval;
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    obstacles[i].y += (speed + 100) * deltaTime;

    const playerCenterY = player.y + 35;
    const playerCenterX =
      player.visualLane * laneWidth +
      laneWidth / 2;

    const obstacleCenterX =
      obstacles[i].lane * laneWidth +
      laneWidth / 2;

    const horizontalDistance =
      Math.abs(obstacleCenterX - playerCenterX);

    if (
      horizontalDistance < 50 &&
      Math.abs(obstacles[i].y - playerCenterY) < 50
    ) {
      finishGame("gameover");
      return;
    }

    if (obstacles[i].y > canvas.height + 50) {
      obstacles.splice(i, 1);
    }
  }

  if (score >= winningScore) {
    score = winningScore;
    level = 25;
    finishGame("won");
  }
}

function drawRoad() {
  const theme = themes[(level - 1) % themes.length];

  ctx.fillStyle = theme.grass;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = theme.road;
  ctx.fillRect(25, 0, canvas.width - 50, canvas.height);

  ctx.font = "28px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let y = -80; y < canvas.height + 80; y += 100) {
    const sceneryY =
      (y + roadOffset % 100 + 100) %
      (canvas.height + 100) - 50;

    const sceneryIndex =
      Math.abs(Math.floor(y / 100)) %
      theme.scenery.length;

    ctx.fillText(
      theme.scenery[sceneryIndex],
      13,
      sceneryY
    );

    ctx.fillText(
      theme.scenery[sceneryIndex],
      canvas.width - 13,
      sceneryY
    );
  }

  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 4;
  ctx.setLineDash([25, 20]);
  ctx.lineDashOffset = -roadOffset;

  ctx.beginPath();
  ctx.moveTo(laneWidth, 0);
  ctx.lineTo(laneWidth, canvas.height);
  ctx.moveTo(laneWidth * 2, 0);
  ctx.lineTo(laneWidth * 2, canvas.height);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

function drawPlayer() {
  const x =
    player.visualLane * laneWidth +
    laneWidth / 2 -
    25;

  if (carImage.complete && carImage.naturalWidth > 0) {
    ctx.drawImage(
      carImage,
      x,
      player.y,
      50,
      70
    );
  } else {
    ctx.font = "46px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🚘", x + 25, player.y + 35);
  }
}

function drawObstacles() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < obstacles.length; i++) {
    const laneCenter =
      obstacles[i].lane * laneWidth +
      laneWidth / 2;

    if (obstacles[i].type === "enemy") {
      ctx.drawImage(
        obstacles[i].image,
        laneCenter - 25,
        obstacles[i].y - 35,
        50,
        70
      );
    } else {
      ctx.font = "38px serif";
      ctx.fillText(
        obstacles[i].emoji,
        laneCenter,
        obstacles[i].y
      );
    }
  }
}

function drawHud() {
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  ctx.fillText("Score: " + Math.floor(score), 12, 12);
  ctx.fillText("Level: " + level + " / 25", 12, 36);

  ctx.textAlign = "right";
  ctx.fillText("Best: " + highScore, canvas.width - 12, 12);

  if (levelMessageTimer > 0) {
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
      levelMessage,
      canvas.width / 2,
      90
    );
  }
}

function drawMessage(title, message) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.fillRect(25, 190, canvas.width - 50, 220);

  ctx.fillStyle = "#ffe066";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "bold 30px Arial";
  ctx.fillText(title, canvas.width / 2, 230);

  ctx.fillStyle = "#ffffff";
  ctx.font = "18px Arial";
  ctx.fillText(message, canvas.width / 2, 275);
  ctx.fillText("Score: " + Math.floor(score), canvas.width / 2, 310);
  ctx.fillText("Best: " + highScore, canvas.width / 2, 340);
  ctx.fillText("Tap or press Enter to play", canvas.width / 2, 380);
}

function drawGame() {
  drawRoad();
  drawObstacles();
  drawPlayer();
  drawHud();

  if (gameState === "ready") {
    drawMessage(
      "ROAD RUSH",
      "Swipe or use arrow keys to move"
    );
  }

  if (gameState === "gameover") {
    drawMessage(
      "CRASH!",
      "You hit an obstacle."
    );
  }

  if (gameState === "won") {
    drawMessage(
      "YOU WIN!",
      "You completed all 25 levels!"
    );
  }
}

function gameLoop(time) {
  if (lastTime === 0) {
    lastTime = time;
  }

  const deltaTime = Math.min(
    (time - lastTime) / 1000,
    0.05
  );

  lastTime = time;

  if (gameState === "playing") {
    updateGame(deltaTime);
  }

  drawGame();

  if (gameState === "playing") {
    requestAnimationFrame(gameLoop);
  }
}

drawGame();

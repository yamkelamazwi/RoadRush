const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.style.touchAction = "none";

const laneWidth = canvas.width / 3;
const levelScore = 80;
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
let highestCombo = 0;
let savedScores = [];
let gameState = "ready";
let roadOffset = 0;
let spawnTimer = 1;
let lastTime = 0;
let levelMessage = "";
let levelMessageTimer = 0;

let combo = 0;
let comboTimer = 0;
let boostMeter = 0;
let boosting = false;
let boostTimer = 0;

try {
  const savedData = JSON.parse(
    localStorage.getItem("roadRushData")
  );

  if (savedData) {
    highScore = Math.round(savedData.highScore || 0);
    highestCombo = savedData.highestCombo || 0;
    savedScores = savedData.scores || [];
  }
} catch (error) {
  highScore = 0;
  highestCombo = 0;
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

function activateBoost() {
  if (
    gameState === "playing" &&
    boostMeter >= 100 &&
    !boosting
  ) {
    boosting = true;
    boostMeter = 0;
    boostTimer = 2.5;
  }
}

document.addEventListener("keydown", function(event) {
  if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
    event.preventDefault();

    if (gameState === "playing" && !event.repeat) {
      moveLeft();
    }
  }

  if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
    event.preventDefault();

    if (gameState === "playing" && !event.repeat) {
      moveRight();
    }
  }

  if (event.key === " " || event.key === "ArrowUp") {
    event.preventDefault();

    if (gameState === "playing") {
      activateBoost();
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
let touchStartY = 0;

canvas.addEventListener("touchstart", function(event) {
  touchStartX = event.touches[0].clientX;
  touchStartY = event.touches[0].clientY;
}, { passive: true });

canvas.addEventListener("touchend", function(event) {
  if (gameState !== "playing") {
    return;
  }

  const touchEndX = event.changedTouches[0].clientX;
  const touchEndY = event.changedTouches[0].clientY;

  const swipeDistanceX = touchEndX - touchStartX;
  const swipeDistanceY = touchEndY - touchStartY;
  const swipeThreshold = 20;

  if (
    swipeDistanceY < -swipeThreshold &&
    Math.abs(swipeDistanceY) > Math.abs(swipeDistanceX)
  ) {
    activateBoost();
  }

  if (
    swipeDistanceX < -swipeThreshold &&
    Math.abs(swipeDistanceX) > Math.abs(swipeDistanceY)
  ) {
    moveLeft();
  }

  if (
    swipeDistanceX > swipeThreshold &&
    Math.abs(swipeDistanceX) > Math.abs(swipeDistanceY)
  ) {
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
  combo = 0;
  comboTimer = 0;
  boostMeter = 0;
  boosting = false;
  boostTimer = 0;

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
  const roundedScore = Math.round(score);

  if (roundedScore > highScore) {
    highScore = roundedScore;
  }

  if (combo > highestCombo) {
    highestCombo = combo;
  }

  savedScores.unshift(roundedScore);
  savedScores = savedScores.slice(0, 5);

  try {
    localStorage.setItem("roadRushData", JSON.stringify({
      highScore: highScore,
      highestCombo: highestCombo,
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
  const useEnemyCar = Math.random() < 0.8;

  if (useEnemyCar) {
    const randomEnemy =
      Math.floor(Math.random() * enemyCarImages.length);

    obstacles.push({
      lane: randomLane,
      visualLane: randomLane,
      y: -70,
      type: "enemy",
      image: enemyCarImages[randomEnemy],
      speedOffset: Math.random() * 100 - 50,
      laneChangeTimer: 1.5 + Math.random() * 2,
      passed: false,
      nearMiss: false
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
      emoji: randomEmoji,
      passed: false,
      nearMiss: false
    });
  }
}

function updateGame(deltaTime) {
  player.visualLane +=
    (player.lane - player.visualLane) *
    Math.min(1, deltaTime * 12);

  if (boosting) {
    boostTimer -= deltaTime;

    if (boostTimer <= 0) {
      boosting = false;
    }
  }

  if (comboTimer > 0) {
    comboTimer -= deltaTime;
  } else {
    combo = 0;
  }

  const multiplier = 1 + Math.floor(combo / 3);
  score += deltaTime * 10 * multiplier;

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

  const levelProgress = level - 1;

  let speed =
    220 +
    levelProgress * 18 +
    levelProgress * levelProgress;

  if (boosting) {
    speed *= 1.45;
  }

  roadOffset += speed * deltaTime;
  spawnTimer -= deltaTime;

  if (spawnTimer <= 0) {
    addObstacle();

    const spawnInterval = Math.max(
      0.45,
      2.2 -
        levelProgress * 0.075 -
        levelProgress * levelProgress * 0.0015
    );

    spawnTimer = spawnInterval;
  }

  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obstacle = obstacles[i];

    if (obstacle.type === "enemy") {
      obstacle.y +=
        (speed + 100 + obstacle.speedOffset) *
        deltaTime;

      obstacle.laneChangeTimer -= deltaTime;

      if (obstacle.laneChangeTimer <= 0) {
        const direction =
          Math.random() < 0.5 ? -1 : 1;

        const nextLane =
          obstacle.lane + direction;

        if (nextLane >= 0 && nextLane <= 2) {
          obstacle.lane = nextLane;
        }

        obstacle.laneChangeTimer =
          1.5 + Math.random() * 2;
      }

      obstacle.visualLane +=
        (obstacle.lane - obstacle.visualLane) *
        Math.min(1, deltaTime * 2);
    } else {
      obstacle.y += speed * deltaTime;
    }

    const obstacleLane =
      obstacle.type === "enemy"
        ? obstacle.visualLane
        : obstacle.lane;

    const playerCenterX =
      player.visualLane * laneWidth +
      laneWidth / 2;

    const obstacleCenterX =
      obstacleLane * laneWidth +
      laneWidth / 2;

    const playerCenterY = player.y + 35;
    const horizontalDistance =
      Math.abs(obstacleCenterX - playerCenterX);
    const verticalDistance =
      Math.abs(obstacle.y - playerCenterY);

    if (
      horizontalDistance < 50 &&
      verticalDistance < 50 &&
      !boosting
    ) {
      finishGame("gameover");
      return;
    }

    if (
      !obstacle.passed &&
      obstacle.y > player.y + 90
    ) {
      obstacle.passed = true;

      if (horizontalDistance < 95) {
        combo++;
        comboTimer = 2.5;
        boostMeter = Math.min(100, boostMeter + 14);
        obstacle.nearMiss = true;

        if (combo > highestCombo) {
          highestCombo = combo;
        }
      }
    }

    if (obstacle.y > canvas.height + 50) {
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
  ctx.fillRect(
    25,
    0,
    canvas.width - 50,
    canvas.height
  );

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

  if (boosting) {
    ctx.save();
    ctx.shadowColor = "#00eaff";
    ctx.shadowBlur = 30;
  }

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
    ctx.fillText(
      "🚘",
      x + 25,
      player.y + 35
    );
  }

  if (boosting) {
    ctx.restore();
  }
}

function drawObstacles() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < obstacles.length; i++) {
    const obstacle = obstacles[i];

    const laneToDraw =
      obstacle.type === "enemy"
        ? obstacle.visualLane
        : obstacle.lane;

    const laneCenter =
      laneToDraw * laneWidth +
      laneWidth / 2;

    if (obstacle.type === "enemy") {
      ctx.drawImage(
        obstacle.image,
        laneCenter - 25,
        obstacle.y - 35,
        50,
        70
      );
    } else {
      ctx.font = "38px serif";
      ctx.fillText(
        obstacle.emoji,
        laneCenter,
        obstacle.y
      );
    }

    if (obstacle.nearMiss) {
      ctx.fillStyle = "#ffe066";
      ctx.font = "bold 12px Arial";
      ctx.fillText(
        "NEAR MISS",
        laneCenter,
        obstacle.y - 55
      );
    }
  }
}

function drawHud() {
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px Arial";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  ctx.fillText(
    "Score: " + Math.floor(score),
    12,
    12
  );

  ctx.fillText(
    "Level: " + level + " / 25",
    12,
    36
  );

  // Best score at the top-right.
  ctx.textAlign = "right";
  ctx.fillText(
    "Best: " + highScore,
    canvas.width - 12,
    12
  );

  // Boost meter below the best score.
  const barWidth = 120;
  const barHeight = 16;
  const barX = canvas.width - 12 - barWidth;
  const barY = 52;

  ctx.font = "bold 12px Arial";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(
    boosting ? "BOOST ACTIVE!" : "BOOST",
    canvas.width - 12,
    40
  );

  ctx.fillStyle = "#333333";
  ctx.fillRect(barX, barY, barWidth, barHeight);

  ctx.fillStyle =
    boostMeter >= 100 ? "#00eaff" : "#ff5c8a";

  ctx.fillRect(
    barX,
    barY,
    barWidth * boostMeter / 100,
    barHeight
  );

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.strokeRect(barX, barY, barWidth, barHeight);

  if (combo > 0) {
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
      "COMBO x" + combo,
      canvas.width / 2,
      76
    );
  }

  if (levelMessageTimer > 0) {
    ctx.fillStyle = "#ffe066";
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
      levelMessage,
      canvas.width / 2,
      115
    );
  }
}

function drawMessage(title, message) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.fillRect(
    25,
    190,
    canvas.width - 50,
    260
  );

  ctx.fillStyle = "#ffe066";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = "bold 30px Arial";
  ctx.fillText(
    title,
    canvas.width / 2,
    230
  );

  ctx.fillStyle = "#ffffff";
  ctx.font = "18px Arial";

  ctx.fillText(
    message,
    canvas.width / 2,
    275
  );

  ctx.fillText(
    "Score: " + Math.floor(score),
    canvas.width / 2,
    310
  );

  ctx.fillText(
    "Best: " + highScore,
    canvas.width / 2,
    340
  );

  ctx.fillText(
    "Combo: " + highestCombo,
    canvas.width / 2,
    370
  );

  ctx.fillText(
    "Tap or press Enter to play",
    canvas.width / 2,
    410
  );
}

function drawGame() {
  drawRoad();
  drawObstacles();
  drawPlayer();
  drawHud();

  if (gameState === "ready") {
    drawMessage(
      "ROAD RUSH",
      "Swipe, use arrows or press Space"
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

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const laneWidth = canvas.width / 3;

const carImage = new Image();
carImage.src = "Designer.png";

const player = {
  lane: 1,
  y: 500
};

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
    60,
    100
  );
}

function gameLoop() {
  drawRoad();
  drawPlayer();
}

carImage.onload = () => {
  gameLoop();
};

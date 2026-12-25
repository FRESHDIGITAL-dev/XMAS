// XMASFAM JUKEBOX PLAYER

const tracks = [
  {
    title: "Certain Kinda Breeze",
    file: "assets/certain-kinda-breeze.mp3"
  },
  {
    title: "Gassy Season",
    file: "assets/gassy-season.mp3"
  },
  {
    title: "Fartmas Chant",
    file: "assets/fartmas-chant.mp3"
  }
];

const audio = document.getElementById("jukeboxAudio");
const titleDisplay = document.getElementById("trackTitle");
const playBtn = document.getElementById("playBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const statusDisplay = document.getElementById("playerStatus");
const trackButtons = document.querySelectorAll(".track-pick");

let currentTrack = Math.floor(Math.random() * tracks.length);

function loadTrack(index) {
  currentTrack = (index + tracks.length) % tracks.length;

  audio.src = tracks[currentTrack].file;
  titleDisplay.textContent = tracks[currentTrack].title.toUpperCase();

  trackButtons.forEach((button, i) => {
    button.classList.toggle("active", i === currentTrack);
  });

  playBtn.textContent = "▶";
  playBtn.setAttribute("aria-label", "Play");
  statusDisplay.textContent = "READY TO PLAY";
}

async function playTrack() {
  try {
    if (!audio.src) {
      loadTrack(currentTrack);
    }

    await audio.play();

    playBtn.textContent = "Ⅱ";
    playBtn.setAttribute("aria-label", "Pause");
    statusDisplay.textContent = "NOW PLAYING";
  } catch (error) {
    statusDisplay.textContent = "AUDIO COULD NOT LOAD";
    console.error("Jukebox audio error:", error);
  }
}

function pauseTrack() {
  audio.pause();
  playBtn.textContent = "▶";
  playBtn.setAttribute("aria-label", "Play");
  statusDisplay.textContent = "PAUSED";
}

playBtn.addEventListener("click", () => {
  if (audio.paused) {
    playTrack();
  } else {
    pauseTrack();
  }
});

prevBtn.addEventListener("click", () => {
  const wasPlaying = !audio.paused;
  loadTrack(currentTrack - 1);

  if (wasPlaying) playTrack();
});

nextBtn.addEventListener("click", () => {
  const wasPlaying = !audio.paused;
  loadTrack(currentTrack + 1);

  if (wasPlaying) playTrack();
});

trackButtons.forEach(button => {
  button.addEventListener("click", () => {
    const selectedTrack = Number(button.dataset.track);
    const wasPlaying = !audio.paused;

    loadTrack(selectedTrack);

    if (wasPlaying) playTrack();
  });
});

// Automatically move to the next song when one finishes.
audio.addEventListener("ended", () => {
  loadTrack(currentTrack + 1);
  playTrack();
});

// Report missing audio files.
audio.addEventListener("error", () => {
  statusDisplay.textContent = "CHECK AUDIO FILE LOCATION";
});

// Load the first song without autoplay.
loadTrack(0);


// FALLING SNOW

const canvas = document.getElementById("snow-canvas");
const ctx = canvas.getContext("2d");

let snowflakes = [];
let snowWidth = 0;
let snowHeight = 0;

function resizeSnow() {
  snowWidth = canvas.width = window.innerWidth;
  snowHeight = canvas.height = window.innerHeight;

  snowflakes = Array.from({ length: 75 }, () => ({
    x: Math.random() * snowWidth,
    y: Math.random() * snowHeight,
    radius: Math.random() * 2.5 + 0.7,
    speed: Math.random() * 1.2 + 0.4,
    drift: Math.random() * 0.7 - 0.35,
    opacity: Math.random() * 0.65 + 0.25
  }));
}

function drawSnow() {
  ctx.clearRect(0, 0, snowWidth, snowHeight);

  snowflakes.forEach(flake => {
    ctx.beginPath();
    ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${flake.opacity})`;
    ctx.fill();

    flake.y += flake.speed;
    flake.x += flake.drift;

    if (flake.y > snowHeight + 5) {
      flake.y = -5;
      flake.x = Math.random() * snowWidth;
    }

    if (flake.x > snowWidth + 5) flake.x = -5;
    if (flake.x < -5) flake.x = snowWidth + 5;
  });

  requestAnimationFrame(drawSnow);
}

window.addEventListener("resize", resizeSnow);

resizeSnow();
drawSnow();

// XMASFAM JUKEBOX PLAYER + LYRICS

const tracks = [
  {
    title: "Certain Kinda Breeze",
    file: "assets/certain-kinda-breeze.mp3",
    lyrics: `CERTAIN KINDA BREEZE

[VERSE 1]

Well, the snow was falling softly on the cabin by the pine,
And the supper on the table smelled exceptionally fine.
Mrs. Claws was smiling with a twinkle in her eye,
When she added just a pinch of something extra to the pie.

[BRIDGE]

And the turkey had a secret that nobody knew at first,
Till the North Pole started rumbling and Santa's pants burst!

[CHORUS]

Oh, there's magic in the air tonight, a certain kind of breeze,
That's lifting little elves right up above the Christmas trees!

[VERSE 2]

Now the reindeer took a rest in a cold drift of snow,
While Santa found a brand-new way to make the old sleigh go.
Frosty held his carrot nose as he let a whistle flow,
Leaving grumpy old Krampus and the Yeti under mistletoe!

Whoa-oh!

[BRIDGE]

And the turkey had a secret that nobody knew at first,
Till the North Pole started rumbling and Santa's pants burst!

[CHORUS]

Oh, there's magic in the air tonight, a certain kind of breeze,
That's lifting little elves right up above the Christmas trees!

[BRIDGE]

You see, the turkey had a secret that nobody knew at first,
Till the North Pole started rumbling and Santa's pants burst! (Burst!)

[BOOM!]

[CHORUS]

Oh, there's magic in the air tonight, a certain kind of breeze,
That's lifting little elves right up above the Christmas trees!

Yeah, there's magic in the air tonight, a certain kind of breeze,
That's lifting little elves, sailing elves, right up above the Christmas trees!

[OUTRO]

Pull up a chair by the fire, folks.
Things got a little breezy at the North Pole this year...`
  },

  {
    title: "Gassy Season",
    file: "assets/gassy-season.mp3",
    lyrics: `GASSY SEASON

[INTRO]

Hear the ring of the sleigh bells.
But what's that smell?

Yeah, check one, check two.
Yeah, check the oven!

[VERSE 1]

Mrs. Claws was cooking in the North Pole kitchen,
Accidentally ghost-peppered the holiday chicken.
Word to bird, that's a turkey! They all took a bite,
Now the whole workshop's blowing up the night!

Elves on the ceiling, floating off the floor,
Gas clouds fill the room—you can't see anymore.
Trying to wrap presents while hovering high,
With a rumbling tummy and a burning tear in the eye!

[CHORUS]

Oh, it's a gassy season, light up the sleigh!
We got fart-cloud thrust to save the holiday!
No reindeer flying, we don't even need wings,
Just a funky turkey dinner and the power it brings!

Toot-toot, boom! Watch the snowballs fly,
Santa's blasting off into the midnight sky!

[VERSE 2]

Reindeer in the snowbank on cold, frozen ground,
Santa powered his sled with turkey fart clouds.
Leaned on the throttle, let the turbo roar,
Scooping up the team off the icy floor!

On, Blitzen! On, Vixen! Here, have some peppermint!
Just then, Krampus tried to block the way in.
So we fired up the sleds and we never looked back,
Frosty on the ice with a snow-gas blast!

[CHORUS]

Oh, it's a gassy Christmas, light up the sleigh!
We got fart-cloud thrust to save the holiday!

No reindeer flying, we don't even need wings,
Just a funky turkey dinner and the power it brings!
Toot-toot, boom! Watch the snowballs melt,
Santa's blasting off, and toys get dealt!

Oh, it's a gassy season, light up the sleigh!
We got fart-cloud thrust to save the holiday!
No reindeer flying, we don't even need wings,
Just a funky turkey dinner and the power it brings!
Toot-toot, boom! Watch the snowballs melt,
Santa's blasting off, and toys get dealt!

[OUTRO]

Pass the peppermint tea...
Merry Christmas to all, and to all a good...

...night!`
  },

  {
    title: "Fartmas Chant",
    file: "assets/fartmas-chant.mp3",
    lyrics: `FARTMAS CHANT

One spicy turkey, a North Pole blast,
Elves in the toy shop, gassed, moving fast!
Santa's in the slay with a new turbo style,
Scooping up the reindeer, powered by his bowels!

Fire up the sleds on the icy track,
Even turkey gas can't hold us back!
Frosty's on the ice, Santa's got the fuel for the race—
Hit the booster button and we're first place!`
  }
];

const audio = document.getElementById("jukeboxAudio");
const titleDisplay = document.getElementById("trackTitle");
const playBtn = document.getElementById("playBtn");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const statusDisplay = document.getElementById("playerStatus");
const trackButtons = document.querySelectorAll(".track-pick");

// LYRICS PANEL ELEMENTS

const lyricsBtn = document.getElementById("lyricsBtn");
const lyricsPanel = document.getElementById("lyricsPanel");
const lyricsOverlay = document.getElementById("lyricsOverlay");
const lyricsClose = document.getElementById("lyricsClose");
const lyricsTitle = document.getElementById("lyricsTitle");
const lyricsContent = document.getElementById("lyricsContent");

let currentTrack = 0;

function updateLyrics() {
  lyricsTitle.textContent = tracks[currentTrack].title.toUpperCase();
  lyricsContent.textContent = tracks[currentTrack].lyrics;
}

function openLyrics() {
  updateLyrics();

  lyricsPanel.classList.add("open");
  lyricsOverlay.classList.add("open");
  lyricsPanel.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeLyrics() {
  lyricsPanel.classList.remove("open");
  lyricsOverlay.classList.remove("open");
  lyricsPanel.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

lyricsBtn.addEventListener("click", openLyrics);
lyricsClose.addEventListener("click", closeLyrics);
lyricsOverlay.addEventListener("click", closeLyrics);

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeLyrics();
  }
});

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

  // Keep lyrics synchronized with the selected song.
  updateLyrics();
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

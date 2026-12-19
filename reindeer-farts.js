
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // STORY MODE CONNECTION
const storyParams = new URLSearchParams(window.location.search);
const isStoryMode = storyParams.get("story") === "1";
const storyPlayer = storyParams.get("player") || "Player";
const storySession = storyParams.get("session") || "";

// ACT 2 SCORING
let mintsCollected = 0;

  // --- SAFE UNICODE ICONS ---
  const ICON_SLEIGH = '\u{1F6F7}';
  const ICON_SANTA = '\u{1F385}';
  const ICON_DEER = '\u{1F98C}';
  const ICON_SICK = '\u{1F922}';
  const ICON_GAS = '\u{1F4A8}';
  const ICON_MINT = '\u{1F36C}';
  const ICON_BOOM = '\u{1F4A5}';
  const ICON_LOOP = '\u{1F504}';
  const ICON_TREE = '\u{1F384}';

  // --- WEB AUDIO SYNTH ---
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioCtx;
  let thrustOsc = null;
  let thrustGain = null;

  function initAudio() {
    if (!audioCtx && AudioContextClass) audioCtx = new AudioContextClass();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function startThrustSound() {
    initAudio();
    if (!audioCtx || thrustOsc) return;
    thrustOsc = audioCtx.createOscillator();
    thrustGain = audioCtx.createGain();
    thrustOsc.type = 'sawtooth';
    thrustOsc.frequency.setValueAtTime(75, audioCtx.currentTime);
    thrustGain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    thrustOsc.connect(thrustGain);
    thrustGain.connect(audioCtx.destination);
    thrustOsc.start();
  }

  function stopThrustSound() {
    if (thrustOsc) {
      thrustOsc.stop();
      thrustOsc.disconnect();
      thrustOsc = null;
      thrustGain = null;
    }
  }

  function playSfx(type) {
    initAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    if (type === 'tap') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
    } else if (type === 'pickup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.1);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    } else if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.25);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    } else if (type === 'sneeze') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.3);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    }

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // --- GAME STATE ---
  const reindeerNames = [
    'Dasher', 'Dancer', 'Prancer', 'Vixen',
    'Comet', 'Cupid', 'Donner', 'Blitzen', 'Rudolph'
  ];

  let gameActive = false;
  let isPaused = false;
  let lastTime = 0;
  let worldX = 0;
    let runTime = 0;
  let canRestart = false;
  let bestReindeer = parseInt(localStorage.getItem('sleigh_best_deer')) || 0;
  let bestTime = parseFloat(localStorage.getItem('sleigh_best_time')) || null;

  let scrollSpeed = 165;

  const sleigh = {
    x: 150,
    y: 180,
    vy: 0,
    width: 58,
    height: 28,
    hull: 100,
    invulnTimer: 0,
    thrusting: false,
    holdDuration: 0,
    tapWobble: 0,
    sickWobbleTimer: 0,
    sickReindeerIdx: -1,
    rescued: []
  };

  let particles = [];
  let obstacles = [];
  let pads = [];
  let mints = [];
  let floatingTexts = [];
  let stars = [];

  // DOM Elements
  const reindeerEl = document.getElementById('reindeer-val');
  const stabilityEl = document.getElementById('stability-val');
  const hullEl = document.getElementById('hull-val');
    const timerEl = document.getElementById('timer-val');

  const modal = document.getElementById('modal');
  const pauseOverlay = document.getElementById('pause-overlay');
  const pauseBtn = document.getElementById('pause-btn');

  for (let i = 0; i < 45; i++) {
    stars.push({
      x: Math.random() * canvas.width,
      y: Math.random() * (canvas.height - 100),
      size: Math.random() * 2 + 1
    });
  }

  function addFloatingText(text, x, y, color = '#4ade80') {
    floatingTexts.push({ text, x, y, color, life: 1.1 });
  }

  function spawnGasParticle(isTapBurst = false) {
    const count = isTapBurst ? 6 : 2;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: sleigh.x - 8,
        y: sleigh.y + 18 + (Math.random() * 8 - 4),
        vx: -110 - Math.random() * 70,
        vy: isTapBurst ? (Math.random() * 90 - 45) : (Math.random() * 24 - 12),
        radius: isTapBurst ? (7 + Math.random() * 6) : (5 + Math.random() * 4),
        alpha: 0.85,
        color: isTapBurst ? '#a3e635' : '#4ade80'
      });
    }
  }

  function generateWorld() {
    obstacles = [];
    pads = [];
    mints = [];

    let cursorX = 520;
    for (let i = 0; i < 9; i++) {
      const isCeiling = i % 2 === 1;
      obstacles.push({
        x: cursorX - 180,
        y: isCeiling ? 0 : canvas.height - 135,
        w: 48,
        h: 135,
        ceiling: isCeiling
      });

      pads.push({
        x: cursorX,
        y: canvas.height - 46,
        w: 115,
        h: 46,
        reindeerName: reindeerNames[i],
        rescued: false
      });

      mints.push({
        x: cursorX + 180,
        y: 120 + Math.random() * 160,
        radius: 16,
        collected: false
      });

      cursorX += 460;
    }
  }

  function updateHUD() {
    const count = sleigh.rescued.length;
    reindeerEl.textContent = count + ' / 9';
    hullEl.textContent = Math.max(0, Math.round(sleigh.hull)) + '%';
    hullEl.style.color = sleigh.hull > 40 ? '#f8fafc' : '#ef4444';

    if (count < 3) {
      stabilityEl.textContent = 'Low (Twitchy)';
      stabilityEl.style.color = '#facc15';
    } else if (count < 6) {
      stabilityEl.textContent = 'Medium';
      stabilityEl.style.color = '#38bdf8';
    } else {
      stabilityEl.textContent = 'High (Heavy)';
      stabilityEl.style.color = '#4ade80';
    }
  }

    function damageSleigh(amount, reason) {
    if (!gameActive || sleigh.invulnTimer > 0) return;
    sleigh.hull -= amount;
    sleigh.invulnTimer = 1.2;
    sleigh.tapWobble = 14;
    playSfx('hit');
    addFloatingText(ICON_BOOM + ' ' + reason + ' (-' + amount + '%)', sleigh.x, sleigh.y - 20, '#ef4444');
    updateHUD();

    if (sleigh.hull <= 0) {
      endGame(false);
    }
  }

  // --- CONTROLS ---
  function startThrust() {
    if (!gameActive || isPaused) return;
    if (!sleigh.thrusting) {
      sleigh.thrusting = true;
      sleigh.holdDuration = 0;
      startThrustSound();
    }
  }

  function endThrust() {
    if (!sleigh.thrusting) return;
    sleigh.thrusting = false;
    stopThrustSound();

    if (sleigh.holdDuration < 0.22) {
      const stabilityFactor = 1 - (sleigh.rescued.length * 0.065);
      sleigh.vy -= 135 * stabilityFactor;
      sleigh.tapWobble = Math.min(sleigh.tapWobble + 9, 18);
      spawnGasParticle(true);
      playSfx('tap');
      addFloatingText(ICON_GAS + ' Quick Toot! (Wobbly)', sleigh.x - 10, sleigh.y - 15, '#bef264');
    }
  }

  function togglePause() {
    if (!gameActive) return;
    isPaused = !isPaused;
    if (isPaused) {
      endThrust();
      pauseOverlay.classList.add('active');
      pauseBtn.textContent = 'RESUME';
    } else {
      pauseOverlay.classList.remove('active');
      pauseBtn.textContent = 'PAUSE';
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }
  }

  pauseBtn.addEventListener('click', togglePause);
  document.getElementById('resume-btn').addEventListener('click', togglePause);

  window.addEventListener('keydown', (e) => {
    if (!gameActive) {
      if ((canRestart || modal.querySelector('#start-btn')) && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault();
        startGame();
      }
      return;
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      e.preventDefault();
      togglePause();
      return;
    }
    if ((e.code === 'Space' || e.key === 'ArrowUp') && !e.repeat) {
      e.preventDefault();
      startThrust();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.key === 'ArrowUp') {
      e.preventDefault();
      endThrust();
    }
  });

  
  // MOUSE CONTROLS
  canvas.addEventListener('mousedown', startThrust);
  canvas.addEventListener('mouseup', endThrust);

  // MOBILE: TAP OR HOLD ANYWHERE ON THE GAME PAGE
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;

    // Ignore buttons and menus
    if (e.target.closest('button, a, input, select, textarea, #modal, #pause-overlay')) return;

    if (!gameActive || isPaused) return;

    e.preventDefault();
    startThrust();
  });

  document.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    endThrust();
  });

  document.addEventListener('pointercancel', endThrust);


  // --- MAIN UPDATE & RENDER ---
  function update(dt, timeSec) {
    worldX += scrollSpeed * dt;
    runTime += dt;
    if (timerEl) timerEl.textContent = runTime.toFixed(1) + 's';

    if (sleigh.invulnTimer > 0) sleigh.invulnTimer -= dt;
    if (sleigh.tapWobble > 0) sleigh.tapWobble = Math.max(0, sleigh.tapWobble - 14 * dt);

    if (sleigh.rescued.length > 0 && sleigh.sickWobbleTimer <= 0 && Math.random() < 0.003) {
      sleigh.sickWobbleTimer = 3.2;
      sleigh.sickReindeerIdx = Math.floor(Math.random() * sleigh.rescued.length);
      const sickName = sleigh.rescued[sleigh.sickReindeerIdx];
      playSfx('sneeze');
      addFloatingText(ICON_SICK + ' ' + sickName + ' got gas! Turbulence!', sleigh.x + 40, sleigh.y - 30, '#a3e635');
    }

    if (sleigh.sickWobbleTimer > 0) {
      sleigh.sickWobbleTimer -= dt;
      if (sleigh.sickWobbleTimer <= 0) sleigh.sickReindeerIdx = -1;
    }

    const stability = 1 - (sleigh.rescued.length * 0.06);
    const gravity = 330;
    sleigh.vy += gravity * dt;

    if (sleigh.thrusting) {
      sleigh.holdDuration += dt;
      const liftPower = 640;
      sleigh.vy -= liftPower * dt;

      if (sleigh.holdDuration >= 0.22) {
        sleigh.vy *= (1 - 2.2 * dt * (1.2 - stability * 0.4));
      }

      if (Math.random() < 0.65) spawnGasParticle(false);
    }

    let wobbleForce = 0;
    if (sleigh.tapWobble > 0) {
      wobbleForce += Math.sin(timeSec * 28) * sleigh.tapWobble * 14 * stability;
    }
    if (sleigh.sickWobbleTimer > 0) {
      wobbleForce += Math.sin(timeSec * 11) * 145;
    }

    sleigh.y += (sleigh.vy + wobbleForce) * dt;

    if (sleigh.y < 16) {
      sleigh.y = 16;
      sleigh.vy = 40;
    }
    if (sleigh.y > canvas.height - 34) {
      sleigh.y = canvas.height - 34;
      if (sleigh.vy > 195) {
damageSleigh(20, 'Hard Snow Crash!');
}
sleigh.vy = -60;
}    pads.forEach(pad => {
      const screenX = pad.x - worldX;
      const touchingPad =
        !pad.rescued &&
        sleigh.x + sleigh.width >= screenX &&
        sleigh.x <= screenX + pad.w &&
        sleigh.y + sleigh.height >= pad.y - 18;

      if (touchingPad) {
        pad.rescued = true;
        sleigh.rescued.push(pad.reindeerName);
        sleigh.vy = -140; // Clean lift-off hop after grabbing
        playSfx('pickup');

        if (sleigh.vy > 230 || sleigh.tapWobble > 12) {
          addFloatingText(ICON_DEER + ' ' + pad.reindeerName + ' Grabbed! (Bumpy!)', screenX, pad.y - 45, '#facc15');
        } else {
          addFloatingText(ICON_DEER + ' ' + pad.reindeerName + ' Hitched! (+Stability)', screenX, pad.y - 45, '#4ade80');
        }

        updateHUD();

                if (sleigh.rescued.length === 9) {
          endGame(true);
          return;
        }

      }
    });
if (!gameActive) return; // Stops iceberg & ground checks immediately!
obstacles.forEach(obs => {
const screenX = obs.x - worldX;
if (sleigh.x + sleigh.width - 8 > screenX &&
sleigh.x + 8 < screenX + obs.w &&
sleigh.y + sleigh.height - 6 > obs.y &&
sleigh.y + 6 < obs.y + obs.h) {
damageSleigh(25, 'Ice Crash!');
sleigh.vy = obs.ceiling ? 150 : -180;
}
});
mints.forEach(mint => {
if (mint.collected) return;
const screenX = mint.x - worldX;
const dx = (sleigh.x + sleigh.width / 2) - screenX;
const dy = (sleigh.y + sleigh.height / 2) - mint.y;
if (Math.hypot(dx, dy) < mint.radius + 24) {
mint.collected = true;
  mintsCollected++;
sleigh.sickWobbleTimer = 0;
sleigh.sickReindeerIdx = -1;
sleigh.tapWobble = 0;
sleigh.hull = Math.min(100, sleigh.hull + 20);
playSfx('pickup');
addFloatingText(ICON_MINT + ' Peppermint Relief! (+20% Hull)', screenX, mint.y - 15, '#38bdf8');
updateHUD();
}
});
const lastPad = pads[pads.length - 1];
if (lastPad.x - worldX < -200 && sleigh.rescued.length < 9) {
worldX = 0;
addFloatingText(ICON_LOOP + ' Looping back for missed reindeer!', 260, 80, '#facc15');
}
particles.forEach(p => {
p.x += p.vx * dt;
p.y += p.vy * dt;
p.alpha -= 1.2 * dt;
});
particles = particles.filter(p => p.alpha > 0);
floatingTexts.forEach(t => {
t.y -= 32 * dt;
t.life -= dt;
});
floatingTexts = floatingTexts.filter(t => t.life > 0);
}
function draw(timeSec) {
ctx.clearRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = '#e2e8f0';
stars.forEach(s => {
const sx = (s.x - worldX * 0.15 + canvas.width * 10) % canvas.width;
ctx.fillRect(sx, s.y, s.size, s.size);
});
ctx.fillStyle = '#e2e8f0';
ctx.fillRect(0, canvas.height - 16, canvas.width, 16);
pads.forEach(pad => {
const screenX = pad.x - worldX;
if (screenX < -150 || screenX > canvas.width + 100) return;
ctx.fillStyle = pad.rescued ? '#475569' : '#22c55e';
ctx.fillRect(screenX, pad.y, pad.w, pad.h);
ctx.fillStyle = '#fff';
ctx.font = 'bold 12px sans-serif';
ctx.fillText(pad.rescued ? 'RESCUED' : 'LAND: ' + pad.reindeerName, screenX + 10, pad.y + 28);
if (!pad.rescued) {
ctx.font = '28px sans-serif';
ctx.fillText(ICON_DEER + ICON_SICK, screenX + 28, pad.y - 8);
}
});
obstacles.forEach(obs => {
const screenX = obs.x - worldX;
if (screenX < -100 || screenX > canvas.width + 100) return;
ctx.fillStyle = '#38bdf8';
ctx.beginPath();
if (obs.ceiling) {
ctx.moveTo(screenX, 0);
ctx.lineTo(screenX + obs.w, 0);
ctx.lineTo(screenX + obs.w / 2, obs.h);
} else {
ctx.moveTo(screenX, canvas.height - 16);
ctx.lineTo(screenX + obs.w, canvas.height - 16);
ctx.lineTo(screenX + obs.w / 2, obs.y);
}
ctx.closePath();
ctx.fill();
});
mints.forEach(mint => {
if (mint.collected) return;
const screenX = mint.x - worldX;
if (screenX < -50 || screenX > canvas.width + 50) return;
ctx.font = '26px sans-serif';
ctx.fillText(ICON_MINT, screenX - 13, mint.y + 9);
});
particles.forEach(p => {
ctx.save();
ctx.globalAlpha = Math.max(0, p.alpha);
ctx.fillStyle = p.color;
ctx.beginPath();
ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
});
    // Draw Sleigh + Hitched Reindeer Train (Flipped to face RIGHT!)
    ctx.save();
    const tilt = Math.max(-0.45, Math.min(0.45, sleigh.vy * 0.0015)) +
                 (sleigh.tapWobble > 0 ? Math.sin(timeSec * 30) * 0.12 : 0);

    ctx.translate(sleigh.x + sleigh.width / 2, sleigh.y + sleigh.height / 2);
    ctx.rotate(tilt);

    if (sleigh.invulnTimer > 0 && Math.floor(timeSec * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // Draw gold harness lines in normal coordinates (going forward to the right)
    sleigh.rescued.forEach((name, idx) => {
      const rx = 34 + idx * 24;
      const ry = Math.sin(timeSec * 8 + idx) * 3;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx - 14, 4);
      ctx.lineTo(rx, ry + 4);
      ctx.stroke();
    });

    // Flip horizontally so emojis face RIGHT
    ctx.save();
    ctx.scale(-1, 1);

    // Sleigh & Santa (negated X coordinates because canvas is mirrored)
    ctx.font = '34px sans-serif';
    ctx.fillText(ICON_SLEIGH, -12, 12);
    ctx.font = '26px sans-serif';
    ctx.fillText(ICON_SANTA, -12, -4);

    // Hitched Reindeer leading the sleigh on the right
    sleigh.rescued.forEach((name, idx) => {
      const rx = 34 + idx * 24;
      const ry = Math.sin(timeSec * 8 + idx) * 3;
      ctx.font = '22px sans-serif';
      ctx.fillText(ICON_DEER, -rx - 18, ry + 10);

      if (idx === sleigh.sickReindeerIdx) {
        ctx.font = '14px sans-serif';
        ctx.fillText(ICON_GAS, -rx + 4, ry + 8);
      }
    });

    ctx.restore();
    ctx.restore();

floatingTexts.forEach(t => {
ctx.fillStyle = t.color;
ctx.font = 'bold 15px sans-serif';
ctx.fillText(t.text, t.x, t.y);
});
}
function loop(timestamp) {
if (!gameActive || isPaused) return;
const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
lastTime = timestamp;
update(dt, timestamp / 1000);
draw(timestamp / 1000);
requestAnimationFrame(loop);
}
function startGame() {
worldX = 0;
      runTime = 0;
  mintsCollected = 0;
    canRestart = false;
sleigh.y = 160;
sleigh.vy = 0;
sleigh.hull = 100;
sleigh.invulnTimer = 0;
sleigh.thrusting = false;
sleigh.holdDuration = 0;
sleigh.tapWobble = 0;
sleigh.sickWobbleTimer = 0;
sleigh.sickReindeerIdx = -1;
sleigh.rescued = [];
particles = [];
floatingTexts = [];
generateWorld();
updateHUD();
isPaused = false;
pauseBtn.textContent = 'PAUSE';
pauseOverlay.classList.remove('active');
modal.style.display = 'none';
gameActive = true;
lastTime = performance.now();
requestAnimationFrame(loop);
}
  function endGame(won) {
  gameActive = false;
  stopThrustSound();
  canRestart = false;

  const count = sleigh.rescued.length;

  // PERSONAL BESTS
  if (count > bestReindeer) {
    bestReindeer = count;
    localStorage.setItem('sleigh_best_deer', bestReindeer);
  }

  if (won && (bestTime === null || runTime < bestTime)) {
    bestTime = runTime;
    localStorage.setItem('sleigh_best_time', bestTime.toFixed(1));
  }

  // ACT 2 POINT SYSTEM
  const reindeerPoints = count * 100;
  const mintPoints = mintsCollected * 100;
  const herdBonus = won ? 500 : 0;

  let timeBonus = 0;

  if (won && runTime <= 30) {
    timeBonus = 500;
  } else if (won && runTime <= 40) {
    timeBonus = 300;
  } else if (won && runTime <= 50) {
    timeBonus = 100;
  }

  const totalScore =
    reindeerPoints + mintPoints + herdBonus + timeBonus;

  // SAVE ACT 2 RESULT FOR STORY MODE
  if (isStoryMode && won) {
    const result = {
      playerName: storyPlayer,
      sessionID: storySession,
      act: 2,
      reindeerRescued: count,
      mintsCollected: mintsCollected,
      reindeerPoints: reindeerPoints,
      mintPoints: mintPoints,
      herdBonus: herdBonus,
      timeBonus: timeBonus,
      score: totalScore,
      runTime: Number(runTime.toFixed(1)),
      won: true,
      completed: true,
      achievements: ["FULL HERD"]
    };

    localStorage.setItem(
      "xmasfam_act2_result",
      JSON.stringify(result)
    );
  }

  const bestTimeText = bestTime !== null
    ? bestTime.toFixed(1) + 's'
    : '--';

  modal.innerHTML = `
    <div class="modal-card">
      <h1>${won
        ? ICON_TREE + ' All 9 Reindeer Rescued! ' + ICON_TREE
        : ICON_BOOM + ' Sleigh Grounded! ' + ICON_BOOM}</h1>

      <p>${won
        ? 'Santa hitched up the whole team in <strong>' + runTime.toFixed(1) + 's</strong>!'
        : 'You rescued <strong>' + count + ' / 9 reindeer</strong> in ' + runTime.toFixed(1) + 's.'}</p>

      <div style="background:#0f172a;padding:12px;border-radius:8px;color:#f8fafc;text-align:left;">
        <p>Reindeer rescued: <strong>${reindeerPoints}</strong></p>
        <p>Peppermints collected: <strong>${mintPoints}</strong></p>
        <p>Full herd bonus: <strong>${herdBonus}</strong></p>
        <p>Time bonus: <strong>${timeBonus}</strong></p>
        <hr>
        <h2 style="color:#4ade80;text-align:center;">
          TOTAL SCORE: ${totalScore}
        </h2>
      </div>

      <p style="background:#0f172a;padding:10px;border-radius:8px;color:#38bdf8;">
        <strong>Personal Best:</strong> ${bestReindeer} / 9 Reindeer
        &nbsp;|&nbsp; Fastest Clear: ${bestTimeText}
      </p>

      ${isStoryMode && won
        ? '<button id="return-story-btn" type="button" style="margin-top:12px;padding:12px 20px;font-size:1rem;font-weight:bold;background:#16a34a;color:#fff;border:none;border-radius:10px;cursor:pointer;">RETURN TO STORY MODE</button>'
        : '<button id="restart-btn" type="button" disabled style="margin-top:12px;padding:12px 28px;font-size:1.1rem;font-weight:bold;background:#475569;color:#cbd5e1;border:none;border-radius:10px;cursor:not-allowed;">WAIT...</button>'}
    </div>
  `;

  modal.style.display = 'flex';

  if (isStoryMode && won) {
    document.getElementById('return-story-btn').addEventListener('click', () => {
      window.location.href =
        'story-mode.html?act2=complete&session=' +
        encodeURIComponent(storySession);
    });
  } else {
    // 1.5-second delay before restart is allowed
    setTimeout(() => {
      canRestart = true;
      const btn = document.getElementById('restart-btn');

      if (btn) {
        btn.disabled = false;
        btn.style.background = '#16a34a';
        btn.style.color = '#fff';
        btn.style.cursor = 'pointer';
        btn.textContent = 'FLY AGAIN (OR PRESS SPACE)';
      }
    }, 1500);
  }
}
document.getElementById("start-btn").addEventListener("click", startGame);

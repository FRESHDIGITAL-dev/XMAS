
{
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
const raceParams = new URLSearchParams(window.location.search);

const isStoryMode = raceParams.get('story') === '1';
const storyPlayer = raceParams.get('player') || 'Player';
const storySession = raceParams.get('session') || '';
const storyAct = raceParams.get('act');
  
  const ICONS = {
    sleigh: '\u{1F6F7}',
    santa: '\u{1F385}',
    mrs: '\u{1F936}',
    frosty: '\u{26C4}',
    deer: '\u{1F98C}',
    elf: '\u{1F9DD}',
    rival: '\u{1F479}',
    yeti: '\u{26C4}',
    tree: '\u{1F332}',
    mint: '\u{1F36C}',
    gifts: ['\u{1F381}', '\u{1F9F8}', '\u{1F3AE}', '\u{1F680}'],
    boom: '\u{1F4A5}',
    flag: '\u{1F3C1}',
    trophy: '\u{1F3C6}'
  };

  const CHAR_STATS = {
    santa:  { icon: ICONS.santa, name: 'Santa', thrust: 560, lift: 520, recharge: 24, armor: 0.75, wobbleMult: 1.0, mintHeal: 20, rivalSlow: 1.0 },
    mrs:    { icon: ICONS.mrs, name: 'Mrs. Claus', thrust: 510, lift: 500, recharge: 26, armor: 1.0, wobbleMult: 0.1, mintHeal: 35, rivalSlow: 1.0 },
    frosty: { icon: ICONS.frosty, name: 'Frosty', thrust: 500, lift: 500, recharge: 25, armor: 1.0, wobbleMult: 0.8, mintHeal: 20, rivalSlow: 0.88 },
    deer:   { icon: ICONS.deer, name: 'Rudolph', thrust: 520, lift: 620, recharge: 25, armor: 1.0, wobbleMult: 0.9, mintHeal: 20, rivalSlow: 1.0 },
    elf:    { icon: ICONS.elf, name: 'Elf', thrust: 530, lift: 540, recharge: 38, armor: 1.15, wobbleMult: 0.7, mintHeal: 25, rivalSlow: 1.0 }
  };

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioCtx;
  let thrustOsc = null;

  function initAudio() {
    if (!audioCtx && AudioContextClass) audioCtx = new AudioContextClass();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function startThrustSound() {
    initAudio();
    if (!audioCtx || thrustOsc) return;
    thrustOsc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    thrustOsc.type = 'sawtooth';
    thrustOsc.frequency.setValueAtTime(72, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
    thrustOsc.connect(gain);
    gain.connect(audioCtx.destination);
    thrustOsc.start();
  }

  function stopThrustSound() {
    if (thrustOsc) {
      thrustOsc.stop();
      thrustOsc.disconnect();
      thrustOsc = null;
    }
  }

  function playSfx(type) {
    initAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    if (type === 'hop') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(185, now);
      osc.frequency.exponentialRampToValueAtTime(105, now + 0.12);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
    } else if (type === 'gift') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(780, now + 0.08);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
    } else if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(85, now);
      osc.frequency.linearRampToValueAtTime(38, now + 0.25);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    }

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  let bestScore = parseInt(localStorage.getItem('sled_race_best_score')) || 0;
  let bestTime = parseFloat(localStorage.getItem('sled_race_best_time')) || null;
  let totalWins = parseInt(localStorage.getItem('sled_race_wins')) || 0;

  const LAP_LENGTH = 7200;
  const COURSE_LENGTH = LAP_LENGTH * 3;

  let selectedCharKey = 'santa';
  let gameActive = false;
  let isPaused = false;
  let canRestart = false;
  let lastTime = 0;
  let runTime = 0;
  let score = 0;
  let currentLap = 1;

  const player = {
    x: 140, worldX: 0, y: 200, vx: 180, vy: 0,
    gas: 100, hull: 100, thrusting: false, holdTime: 0,
    wobble: 0, invuln: 0, grounded: false
  };

  const rival = { worldX: 80, y: 200, vx: 225 };

  let pits = [], trees = [], icicles = [], pickups = [], snowballs = [], particles = [], toasts = [];
  let bossSpawnTimer = 0;

  const scoreEl = document.getElementById('score-val');
  const gasEl = document.getElementById('gas-val');
  const hullEl = document.getElementById('hull-val');
  const timerEl = document.getElementById('timer-val');
  const playerMarker = document.getElementById('player-marker');
  const rivalMarker = document.getElementById('rival-marker');
  const pauseBtn = document.getElementById('pause-btn');
  const pauseOverlay = document.getElementById('pause-overlay');
  const modal = document.getElementById('modal');

  function renderBestBanner() {
    const banner = document.getElementById('best-banner');
    if (!banner) return;
    const tStr = bestTime ? bestTime.toFixed(1) + 's' : '--';
    banner.innerHTML = '<strong>Browser Records:</strong> High Score: ' + bestScore + ' pts | Fastest Clear: ' + tStr + ' | 1st Place Wins: ' + totalWins;
  }

  renderBestBanner();

  function getHillY(wx) {
    if (wx < 450) return 330;
    return 295 + Math.sin(wx * 0.0022) * 75 + Math.sin(wx * 0.0068) * 32;
  }

  function isOverPit(wx) {
    return pits.some(p => wx > p.x + 12 && wx < p.x + p.w - 12);
  }

  function buildCourse() {
    pits = [];
    trees = [];
    icicles = [];
    pickups = [];
    snowballs = [];
    particles = [];
    toasts = [];

    for (let x = 650; x < COURSE_LENGTH - 400; x += 380) {
      const distToLap1 = Math.abs(x - LAP_LENGTH);
      const distToLap2 = Math.abs(x - LAP_LENGTH * 2);

      if (distToLap1 < 450 || distToLap2 < 450) continue;

      const roll = Math.random();

      if (roll < 0.32) {
        const w = 135 + Math.random() * 55;
        pits.push({ x, w });

        pickups.push({
          x: x + w * 0.3,
          y: getHillY(x) - 115,
          type: 'gift',
          icon: ICONS.gifts[Math.floor(Math.random() * 4)],
          taken: false
        });

        pickups.push({
          x: x + w * 0.7,
          y: getHillY(x) - 125,
          type: 'gift',
          icon: ICONS.gifts[Math.floor(Math.random() * 4)],
          taken: false
        });

      } else if (roll < 0.68) {
        trees.push({ x, y: getHillY(x) });

        pickups.push({
          x: x + 110,
          y: getHillY(x + 110) - 35,
          type: 'gift',
          icon: ICONS.gifts[Math.floor(Math.random() * 4)],
          taken: false
        });

      } else {
        const groundY = getHillY(x);

        icicles.push({
          x,
          topY: 0,
          h: Math.max(90, groundY - 115)
        });

        pickups.push({
          x,
          y: groundY - 26,
          type: 'mint',
          icon: ICONS.mint,
          taken: false
        });
      }
    }
  }

  function addToast(text, x, y, color = '#4ade80') {
    toasts.push({ text, x, y, color, life: 1.0 });
  }

  function spawnGas(burst = false) {
    const count = burst ? 6 : 2;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: player.x - 10,
        y: player.y + 8 + (Math.random() * 6 - 3),
        vx: -130 - Math.random() * 80,
        vy: burst ? (Math.random() * 80 - 40) : (Math.random() * 20 - 10),
        r: burst ? 8 : 5,
        alpha: 0.85,
        color: selectedCharKey === 'frosty' ? '#67e8f9' : '#4ade80'
      });
    }
  }

  function damagePlayer(amount, msg) {
    if (!gameActive || player.invuln > 0) return;

    const stats = CHAR_STATS[selectedCharKey];
    const dmg = Math.round(amount * stats.armor);

    player.hull = Math.max(0, player.hull - dmg);
    player.invuln = 1.1;
    player.vx = Math.max(120, player.vx * 0.65);
    player.wobble = 12 * stats.wobbleMult;

    playSfx('hit');

    addToast(
      ICONS.boom + ' ' + msg + ' (-' + dmg + '%)',
      player.x,
      player.y - 25,
      '#ef4444'
    );

    if (player.hull <= 0) {
      endGame(false, 'Your sled broke down on the mountain!');
    }
  }

  function startThrust() {
    if (!gameActive || isPaused || player.gas <= 0) return;

    if (!player.thrusting) {
      player.thrusting = true;
      player.holdTime = 0;
      startThrustSound();
    }
  }

  function endThrust() {
    if (!player.thrusting) return;

    player.thrusting = false;
    stopThrustSound();

    if (player.holdTime < 0.2 && player.gas > 4) {
      const stats = CHAR_STATS[selectedCharKey];

      player.vy -= 175 * (stats.lift / 500);
      player.vx += 35;
      player.gas = Math.max(0, player.gas - 5);
      player.wobble = Math.min(18, player.wobble + 8 * stats.wobbleMult);

      spawnGas(true);
      playSfx('hop');

      addToast(
        'Quick Toot! (Wobbly)',
        player.x - 10,
        player.y - 18,
        '#bef264'
      );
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
      if ((canRestart || modal.querySelector('#start-btn')) &&
          (e.code === 'Space' || e.key === 'Enter')) {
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

    if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'ArrowRight') && !e.repeat) {
      e.preventDefault();
      startThrust();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'ArrowRight') {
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


  function update(dt, timeSec) {
    runTime += dt;

    const stats = CHAR_STATS[selectedCharKey];

    if (player.invuln > 0) player.invuln -= dt;
    if (player.wobble > 0) {
      player.wobble = Math.max(0, player.wobble - 12 * dt);
    }

    const yHere = getHillY(player.worldX);
    const yAhead = getHillY(player.worldX + 20);
    const slope = (yAhead - yHere) / 20;

    if (player.thrusting && player.gas > 0) {
      player.holdTime += dt;
      player.gas = Math.max(0, player.gas - 22 * dt);
      player.vx += stats.thrust * dt;

      if (!player.grounded || slope < -0.1) {
        player.vy -= stats.lift * 0.85 * dt;
      }

      if (Math.random() < 0.7) spawnGas(false);
      if (player.gas <= 0) endThrust();

    } else {
      const downhillBonus = slope > 0 ? 1.5 : 1.0;

      player.gas = Math.min(100, player.gas + stats.recharge * downhillBonus * dt);
      player.vx += slope * 380 * dt;
    }

    player.vx = Math.max(115, Math.min(430, player.vx * (1 - 0.45 * dt)));
    player.worldX += player.vx * dt;
    player.vy += 520 * dt;

    const wobbleOffset = player.wobble > 0
      ? Math.sin(timeSec * 28) * player.wobble * 10
      : 0;

    player.y += (player.vy + wobbleOffset) * dt;

    const groundY = getHillY(player.worldX);
    const overPit = isOverPit(player.worldX);

    if (!overPit && player.y >= groundY - 14) {
      player.y = groundY - 14;
      player.vy = Math.min(0, slope * player.vx);
      player.grounded = true;
    } else {
      player.grounded = false;
    }

    if (overPit && player.y > canvas.height + 10) {
      damagePlayer(25, 'Fell in Snow Pit!');
      player.y = groundY - 80;
      player.vy = -120;
      player.gas = Math.max(player.gas, 45);
    }

    if (player.y < 18) {
      player.y = 18;
      player.vy = 40;
    }

    // CHECKPOINT TRACKING

    const newLap = Math.min(3, Math.floor(player.worldX / LAP_LENGTH) + 1);

    if (newLap > currentLap) {
      currentLap = newLap;
      player.gas = Math.min(100, player.gas + 40);

      addToast(
        'CHECKPOINT ' + (currentLap - 1) + ' CLEARED! Rival Speeding Up!',
        player.x,
        player.y - 40,
        '#facc15'
      );
    }

    // RIVAL AI

    const rivalLapBoost = 1 + (currentLap - 1) * 0.18;

    const rivalSlope =
      (getHillY(rival.worldX + 20) - getHillY(rival.worldX)) / 20;

    const targetRivalVx =
      (235 + rivalSlope * 140) * stats.rivalSlow * rivalLapBoost;

    rival.vx += (targetRivalVx - rival.vx) * 2 * dt;
    rival.worldX += rival.vx * dt;
    rival.y = getHillY(rival.worldX) - 14;

    // SNOWMAN BOSSES AT ALL THREE FLAGS

    const activeBossLap = Math.min(
      3,
      Math.floor((player.worldX + 1300) / LAP_LENGTH)
    );

    if (activeBossLap >= 1 && activeBossLap <= 3) {
      const bossX = activeBossLap * LAP_LENGTH - 120;
      const distToBoss = bossX - player.worldX;

      if (distToBoss > 0 && distToBoss < 1250) {
        bossSpawnTimer -= dt;

        if (bossSpawnTimer <= 0) {
          bossSpawnTimer = activeBossLap === 3 ? 1.1 : 1.35;

          snowballs.push({
            worldX: bossX,
            y: getHillY(bossX) - 24,
            vx: -195 - (activeBossLap * 20),
            r: 14 + activeBossLap * 4
          });
        }
      }

      // STAGE 3 MEGA-SNOWMAN COLLISION

      if (activeBossLap === 3 && Math.abs(distToBoss) < 60) {
        const jumpHeight = Math.abs(Math.sin(timeSec * 3.2)) * 175;
        const bossBaseY = getHillY(bossX);
        const bossTopY = bossBaseY - jumpHeight - 170;
        const bossBottomY = bossBaseY - jumpHeight;

        if (player.y > bossTopY + 15 && player.y < bossBottomY - 10) {
          damagePlayer(25, 'Crushed by Mega-Snowman!');
        }
      }
    }

    // TREES

    trees.forEach(t => {
      const sx = t.x - player.worldX + player.x;

      if (
        Math.abs(sx - player.x) < 22 &&
        Math.abs((t.y - 22) - player.y) < 24
      ) {
        damagePlayer(20, 'Hit Pine Tree!');
      }
    });

    // ICICLES

    icicles.forEach(ic => {
      const sx = ic.x - player.worldX + player.x;

      if (Math.abs(sx - player.x) < 20 && player.y - 14 < ic.h) {
        damagePlayer(20, 'Clipped Icicle!');
        player.vy = 140;
      }
    });

    // SNOWBALLS

    snowballs.forEach(sb => {
      sb.worldX += sb.vx * dt;
      sb.y = getHillY(sb.worldX) - sb.r;

      const sx = sb.worldX - player.worldX + player.x;

      if (Math.hypot(sx - player.x, sb.y - player.y) < sb.r + 18) {
        damagePlayer(20, 'Snowman Snowball!');
        sb.worldX = -999;
      }
    });

    // PICKUPS

    pickups.forEach(p => {
      if (p.taken) return;

      const sx = p.x - player.worldX + player.x;

      if (Math.hypot(sx - player.x, p.y - player.y) < 30) {
        p.taken = true;
        playSfx('gift');

        if (p.type === 'gift') {
          score += 100;
          player.gas = Math.min(100, player.gas + 25);

          addToast(
            '+100 Pts & +25% Gas!',
            player.x,
            player.y - 25,
            '#facc15'
          );

        } else {
          player.hull = Math.min(100, player.hull + stats.mintHeal);
          player.wobble = 0;

          addToast(
            '+' + stats.mintHeal + '% Hull Relief!',
            player.x,
            player.y - 25,
            '#38bdf8'
          );
        }
      }
    });

    // PARTICLES AND TOASTS

    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= 1.3 * dt;
    });

    particles = particles.filter(p => p.alpha > 0);

    toasts.forEach(t => {
      t.y -= 30 * dt;
      t.life -= dt;
    });

    toasts = toasts.filter(t => t.life > 0);

    // HUD

    scoreEl.textContent = score;
    gasEl.textContent = Math.round(player.gas) + '%';
    hullEl.textContent = Math.round(player.hull) + '%';

    hullEl.style.color = player.hull > 35 ? '#f8fafc' : '#ef4444';

    timerEl.textContent = runTime.toFixed(1) + 's';

    playerMarker.style.left =
      Math.min(96, Math.max(4, (player.worldX / COURSE_LENGTH) * 92 + 4)) + '%';

    rivalMarker.style.left =
      Math.min(96, Math.max(4, (rival.worldX / COURSE_LENGTH) * 92 + 4)) + '%';

    // FINAL FINISH LINE

    if (player.worldX >= COURSE_LENGTH) {
      const won1st = player.worldX >= rival.worldX;

      score += Math.max(0, Math.round((120 - runTime) * 15))
        + (won1st ? 1000 : 300);

      endGame(
        true,
        won1st ? '1st Place Grand Champion!' : '2nd Place Finish!',
        won1st
      );
    }
  }

  function draw(timeSec) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;

    let drawingSegment = false;

    for (let sx = 0; sx <= canvas.width + 10; sx += 10) {
      const wx = player.worldX - player.x + sx;

      if (isOverPit(wx)) {
        if (drawingSegment) {
          ctx.lineTo(sx - 10, canvas.height + 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          drawingSegment = false;
        }

      } else {
        const sy = getHillY(wx);

        if (!drawingSegment) {
          ctx.beginPath();
          ctx.moveTo(sx, canvas.height + 10);
          ctx.lineTo(sx, sy);
          drawingSegment = true;
        } else {
          ctx.lineTo(sx, sy);
        }
      }
    }

    if (drawingSegment) {
      ctx.lineTo(canvas.width + 10, canvas.height + 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // ICICLES

    ctx.fillStyle = '#7dd3fc';

    icicles.forEach(ic => {
      const sx = ic.x - player.worldX + player.x;

      if (sx < -40 || sx > canvas.width + 40) return;

      ctx.beginPath();
      ctx.moveTo(sx - 18, 0);
      ctx.lineTo(sx + 18, 0);
      ctx.lineTo(sx, ic.h);
      ctx.closePath();
      ctx.fill();
    });

    // TREES

    ctx.font = '36px sans-serif';

    trees.forEach(t => {
      const sx = t.x - player.worldX + player.x;

      if (sx >= -40 && sx <= canvas.width + 40) {
        ctx.fillText(ICONS.tree, sx - 18, t.y + 2);
      }
    });

    // PICKUPS

    ctx.font = '26px sans-serif';

    pickups.forEach(p => {
      if (!p.taken) {
        const sx = p.x - player.worldX + player.x;

        if (sx >= -40 && sx <= canvas.width + 40) {
          ctx.fillText(p.icon, sx - 13, p.y + 8);
        }
      }
    });

    // THREE CHECKPOINT FLAGS AND GROWING SNOWMAN BOSSES

    for (let lap = 1; lap <= 3; lap++) {
      const flagX = lap * LAP_LENGTH;
      const bossX = flagX - 120;

      const bossSx = bossX - player.worldX + player.x;
      const finishSx = flagX - player.worldX + player.x;

      if (bossSx > -250 && bossSx < canvas.width + 250) {
        let bossSize = 54;
        let jumpOffset = 0;

        if (lap === 2) {
          bossSize = 135;
        } else if (lap === 3) {
          bossSize = 205;
          jumpOffset = Math.abs(Math.sin(timeSec * 3.2)) * 175;
        }

        ctx.font = bossSize + 'px sans-serif';

        ctx.fillText(
          ICONS.yeti,
          bossSx - bossSize * 0.45,
          getHillY(bossX) - jumpOffset + 6
        );
      }

      if (finishSx > -80 && finishSx < canvas.width + 80) {
        ctx.fillStyle = lap === 3 ? '#22c55e' : '#38bdf8';

        ctx.fillRect(
          finishSx,
          getHillY(flagX) - 95,
          8,
          95
        );

        ctx.font = '32px sans-serif';

        ctx.fillText(
          ICONS.flag,
          finishSx + 4,
          getHillY(flagX) - 70
        );

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';

        ctx.fillText(
          lap === 3 ? 'FINAL FINISH' : 'STAGE ' + lap,
          finishSx - 18,
          getHillY(flagX) - 102
        );
      }
    }

    // SNOWBALLS

    ctx.fillStyle = '#ffffff';

    snowballs.forEach(sb => {
      const sx = sb.worldX - player.worldX + player.x;

      if (sx >= -30 && sx <= canvas.width + 30) {
        ctx.beginPath();
        ctx.arc(sx, sb.y, sb.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // PARTICLES

    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });

    // RIVAL

    const rivalSx = rival.worldX - player.worldX + player.x;

    if (rivalSx > -60 && rivalSx < canvas.width + 60) {
      ctx.save();
      ctx.translate(rivalSx, rival.y);
      ctx.scale(-1, 1);

      ctx.font = '30px sans-serif';
      ctx.fillText(ICONS.sleigh, -15, 10);

      ctx.font = '24px sans-serif';
      ctx.fillText(ICONS.rival, -12, -4);

      ctx.restore();
    }

    // PLAYER

    ctx.save();
    ctx.translate(player.x, player.y);

    ctx.rotate(
      Math.max(-0.4, Math.min(0.4, player.vy * 0.0012))
    );

    if (player.invuln > 0 && Math.floor(timeSec * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.scale(-1, 1);

    ctx.font = '34px sans-serif';
    ctx.fillText(ICONS.sleigh, -16, 12);

    ctx.font = '26px sans-serif';
    ctx.fillText(CHAR_STATS[selectedCharKey].icon, -14, -4);

    ctx.restore();

    // TOASTS

    toasts.forEach(t => {
      ctx.fillStyle = t.color;
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(t.text, t.x, t.y);
    });
  }

  let rafId = null;

  function loop(timestamp) {
    if (!gameActive || isPaused) return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05);

    lastTime = timestamp;

    update(dt, timestamp / 1000);

    if (!gameActive) return;

    draw(timestamp / 1000);

    rafId = requestAnimationFrame(loop);
  }

  // START GAME

  function startGame() {
    runTime = 0;
    score = 0;
    canRestart = false;
    isPaused = false;
    currentLap = 1;
    bossSpawnTimer = 0;

    player.worldX = 0;
    player.y = 316;
    player.vx = 180;
    player.vy = 0;
    player.gas = 100;
    player.hull = 100;
    player.thrusting = false;
    player.holdTime = 0;
    player.wobble = 0;
    player.invuln = 0;
    player.grounded = false;

    rival.worldX = 60;
    rival.vx = 225;

    stopThrustSound();

    buildCourse();

    pauseBtn.textContent = 'PAUSE';
    pauseOverlay.classList.remove('active');
    modal.style.display = 'none';

    gameActive = true;

    lastTime = performance.now();

    requestAnimationFrame(loop);
  }

  // END GAME

  function endGame(won, headline, won1st = false) {
  gameActive = false;

  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  player.thrusting = false;
  stopThrustSound();
  canRestart = false;

  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('sled_race_best_score', bestScore);
  }

  if (won && (bestTime === null || runTime < bestTime)) {
    bestTime = runTime;
    localStorage.setItem('sled_race_best_time', bestTime.toFixed(1));
  }

  if (won1st) {
    totalWins += 1;
    localStorage.setItem('sled_race_wins', totalWins);
  }

  // Save completed Act 3 results for Story Mode
  if (won && isStoryMode) {
    const result = {
      playerName: storyPlayer,
      sessionID: storySession,
      act: 3,
      racer: CHAR_STATS[selectedCharKey].name,
      score: score,
      runTime: Number(runTime.toFixed(1)),
      place: won1st ? 1 : 2,
      won1st: won1st,
      won: true,
      completed: true,
      achievements: ['NORTH POLE CHAMPION']
    };

    localStorage.setItem(
      'xmasfam_act3_result',
      JSON.stringify(result)
    );
  }

  const tStr = bestTime ? bestTime.toFixed(1) + 's' : '--';

  modal.innerHTML =
    '<div class="modal-card">' +
      '<h1>' +
        (won
          ? ICONS.trophy + ' ' + headline
          : ICONS.boom + ' Sled Wrecked!') +
      '</h1>' +

      '<p>' +
        (won
          ? 'Racer: <strong>' +
            CHAR_STATS[selectedCharKey].name +
            '</strong> | Time: <strong>' +
            runTime.toFixed(1) +
            's</strong> | Score: <strong>' +
            score + ' pts</strong>'
          : headline) +
      '</p>' +

      '<div id="best-banner">' +
        '<strong>Browser Records:</strong> High Score: ' +
        bestScore + ' pts | Fastest Clear: ' +
        tStr + ' | 1st Place Wins: ' + totalWins +
      '</div>' +

      '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +

        (won && isStoryMode
          ? '<button id="story-return-btn" type="button" ' +
            'style="margin-top:10px;padding:12px 20px;font-size:1.05rem;font-weight:bold;background:#16a34a;color:#fff;border:2px solid #4ade80;border-radius:10px;cursor:pointer;">' +
            'RETURN TO STORY MODE</button>'
          : '') +

        '<button id="restart-btn" type="button" disabled ' +
          'style="background:#475569;color:#cbd5e1;cursor:not-allowed;">' +
          'WAIT...</button>' +

        '<button id="menu-btn" type="button" ' +
          'style="margin-top:10px;padding:12px 20px;font-size:1.05rem;font-weight:bold;background:#334155;color:#fff;border:2px solid #475569;border-radius:10px;cursor:pointer;">' +
          'CHANGE RACER</button>' +

      '</div>' +
    '</div>';

  modal.style.display = 'flex';

  const returnButton = document.getElementById('story-return-btn');

  if (returnButton) {
    returnButton.addEventListener('click', () => {
      window.location.href =
        'story-mode.html?act3=complete&session=' +
        encodeURIComponent(storySession);
    });
  }

  setTimeout(() => {
    canRestart = true;

    const btn = document.getElementById('restart-btn');

    if (btn) {
      btn.disabled = false;
      btn.style.background = '#16a34a';
      btn.style.color = '#fff';
      btn.style.cursor = 'pointer';
      btn.textContent = 'RACE AGAIN (OR PRESS SPACE)';
    }
  }, 1500);
}

  // CHARACTER SELECT

  function showCharacterSelect() {
    canRestart = false;

    const tStr = bestTime ? bestTime.toFixed(1) + 's' : '--';

    modal.innerHTML =
      '<div class="modal-card">' +
        '<h1>North Pole Fart-Sled Race</h1>' +
        '<p>Choose your racer! <strong>HOLD [SPACE] or [UP/RIGHT]</strong> to fire your fart engine up mountains &amp; over pits. Coast downhill to recharge gas!</p>' +
        '<div id="char-grid">' +

          '<button class="char-btn ' + (selectedCharKey === 'santa' ? 'selected' : '') + '" data-char="santa" type="button">' +
            '<span class="char-icon">' + ICONS.santa + '</span><strong>Santa</strong><small>Heavy Torque &amp; Armor</small>' +
          '</button>' +

          '<button class="char-btn ' + (selectedCharKey === 'mrs' ? 'selected' : '') + '" data-char="mrs" type="button">' +
            '<span class="char-icon">' + ICONS.mrs + '</span><strong>Mrs. Claus</strong><small>Zero Wobble + Mint Boost</small>' +
          '</button>' +

          '<button class="char-btn ' + (selectedCharKey === 'frosty' ? 'selected' : '') + '" data-char="frosty" type="button">' +
            '<span class="char-icon">' + ICONS.frosty + '</span><strong>Frosty</strong><small>Chills &amp; Slows Rival</small>' +
          '</button>' +

          '<button class="char-btn ' + (selectedCharKey === 'deer' ? 'selected' : '') + '" data-char="deer" type="button">' +
            '<span class="char-icon">' + ICONS.deer + '</span><strong>Rudolph</strong><small>High Jump &amp; Air Lift</small>' +
          '</button>' +

          '<button class="char-btn ' + (selectedCharKey === 'elf' ? 'selected' : '') + '" data-char="elf" type="button">' +
            '<span class="char-icon">' + ICONS.elf + '</span><strong>Elf</strong><small>Fast Gas Recharge</small>' +
          '</button>' +

        '</div>' +

        '<div id="best-banner"><strong>Browser Records:</strong> High Score: ' +
          bestScore + ' pts | Fastest Clear: ' + tStr +
          ' | 1st Place Wins: ' + totalWins +
        '</div>' +

        '<button id="start-btn" type="button">START RACE (OR PRESS SPACE)</button>' +
      '</div>';

    modal.style.display = 'flex';
  }

  // BUTTON EVENTS

  document.addEventListener('click', (e) => {
    const charBtn = e.target.closest('.char-btn');

    if (charBtn) {
      document.querySelectorAll('.char-btn').forEach(b => {
        b.classList.remove('selected');
      });

      charBtn.classList.add('selected');
      selectedCharKey = charBtn.dataset.char;

      return;
    }

    if (e.target && e.target.closest('#menu-btn')) {
      showCharacterSelect();
    }

    if (e.target && e.target.closest('#start-btn')) {
      startGame();
    }

    if (e.target && e.target.closest('#restart-btn') && canRestart) {
      startGame();
    }
  });
}

{
  // --- WEB AUDIO SYNTHESIZER ---
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioCtx;

  function playToot(type) {
    if (!audioCtx && AudioContextClass) audioCtx = new AudioContextClass();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';

    const now = audioCtx.currentTime;
    if (type === 'sweet') {
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.35);
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'weak') {
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(340, now + 0.15);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'blowout') {
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.linearRampToValueAtTime(35, now + 0.8);
      gain.gain.setValueAtTime(0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.8);
    } else if (type === 'tick') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    }
  }

  // --- GAME STATE ---
  const toys = ['🧸', '🚂', '🎮', '🚀', '🤖', '🎸', '🦖', '🛹'];
  let gameActive = false;
  let isPaused = false;
  let score = 0;
  let combo = 1;
  let timeLeft = 60;
  let stinkTimer = 0;
  let lastTime = 0;
  let selectedIdx = 0;
  
// STORY MODE CONNECTION
const storyParams = new URLSearchParams(window.location.search);
const isStoryMode = storyParams.get("story") === "1";
const storyPlayer = storyParams.get("player") || "Player";
const storySession = storyParams.get("session") || "";
  const stations = [
    { bloat: 15, baseSpeed: 10, holding: false, spicy: false },
    { bloat: 35, baseSpeed: 12, holding: false, spicy: false },
    { bloat: 5,  baseSpeed: 9,  holding: false, spicy: false }
  ];

  // DOM Elements
  const scoreEl = document.getElementById('score-val');
  const comboEl = document.getElementById('combo-val');
  const timeEl = document.getElementById('time-val');
  const beltEl = document.getElementById('belt-track');
  const stinkOverlay = document.getElementById('stink-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const pauseBtn = document.getElementById('pause-btn');
  const resumeBtn = document.getElementById('resume-btn');
  const modal = document.getElementById('modal');

  function togglePause() {
    if (!gameActive) return;
    isPaused = !isPaused;

    // Release any held button so gas doesn't keep charging when unpaused
    if (isPaused) {
      stations.forEach((s, i) => {
        s.holding = false;
        document.querySelector(`.vent-btn[data-id="${i}"]`).classList.remove('pressed');
      });
      pauseOverlay.classList.add('active');
      pauseBtn.textContent = '▶ RESUME';
    } else {
      pauseOverlay.classList.remove('active');
      pauseBtn.textContent = '⏸ PAUSE';
      lastTime = performance.now(); // Reset delta time so timer doesn't jump
      requestAnimationFrame(update);
    }
  }

  function selectElf(newIdx) {
    if (stations[selectedIdx].holding) {
      stations[selectedIdx].holding = false;
      document.querySelector(`.vent-btn[data-id="${selectedIdx}"]`).classList.remove('pressed');
    }

    selectedIdx = (newIdx + 3) % 3;
    document.querySelectorAll('.station').forEach((el, idx) => {
      el.classList.toggle('selected', idx === selectedIdx);
    });
    playToot('tick');
  }

  function spawnToast(text, color = '#4ade80') {
    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.style.color = color;
    toast.textContent = text;
    document.getElementById('conveyor').appendChild(toast);
    setTimeout(() => toast.remove(), 800);
  }

  function addToyToBelt() {
    const randomToy = toys[Math.floor(Math.random() * toys.length)];
    beltEl.textContent = (randomToy + ' ' + beltEl.textContent).slice(0, 24);
  }

  function triggerBlowout() {
    playToot('blowout');
    combo = 1;
    comboEl.textContent = combo + 'x';
    stations.forEach((s, i) => {
      s.bloat = 10;
      s.holding = false;
      s.spicy = false;
      document.querySelector(`.vent-btn[data-id="${i}"]`).classList.remove('pressed');
    });
    stinkTimer = 2.0;
    stinkOverlay.classList.add('active');
  }

  function releaseVent(index) {
    if (!gameActive || isPaused || stinkTimer > 0) return;
    const st = stations[index];
    if (!st.holding) return;
    st.holding = false;

    const btn = document.querySelector(`.vent-btn[data-id="${index}"]`);
    btn.classList.remove('pressed');

    const b = st.bloat;
    if (b >= 72 && b <= 92) {
      playToot('sweet');
      const pts = (st.spicy ? 2 : 1) * combo;
      score += pts;
      combo = Math.min(combo + 1, 5);
      spawnToast(`💨 TURBO TOOT! +${pts} Toys`, '#4ade80');
      for (let i = 0; i < Math.min(pts, 4); i++) addToyToBelt();
    } else if (b > 92) {
      playToot('sweet');
      score += 1;
      spawnToast(`😅 CLOSE CALL! +1 Toy`, '#facc15');
      addToyToBelt();
    } else {
      playToot('weak');
      combo = 1;
      spawnToast(`💨 Weak Sputter... Combo Reset`, '#94a3b8');
    }

    st.bloat = 5;
    st.spicy = false;
    scoreEl.textContent = score;
    comboEl.textContent = combo + 'x';
  }

  function startHold(index) {
    if (!gameActive || isPaused || stinkTimer > 0) return;
    if (selectedIdx !== index) selectElf(index);
    stations[index].holding = true;
    document.querySelector(`.vent-btn[data-id="${index}"]`).classList.add('pressed');
  }

  // --- CONTROLS ---
  pauseBtn.addEventListener('click', togglePause);
  resumeBtn.addEventListener('click', togglePause);

  window.addEventListener('keydown', (e) => {
    if (!gameActive) return;

    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      e.preventDefault();
      togglePause();
      return;
    }

    if (isPaused) return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectElf(selectedIdx - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectElf(selectedIdx + 1);
    } else if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      startHold(selectedIdx);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && !isPaused) {
      e.preventDefault();
      releaseVent(selectedIdx);
    }
  });

  document.querySelectorAll('.vent-btn').forEach(btn => {
    const id = parseInt(btn.dataset.id);
    btn.addEventListener('mousedown', () => startHold(id));
    btn.addEventListener('touchstart', (e) => { e.preventDefault(); startHold(id); });
    btn.addEventListener('mouseup', () => releaseVent(id));
    btn.addEventListener('mouseleave', () => { if (stations[id].holding) releaseVent(id); });
    btn.addEventListener('touchend', (e) => { e.preventDefault(); releaseVent(id); });
  });

  // --- MAIN GAME LOOP ---
  function update(timestamp) {
    if (!gameActive || isPaused) return;
    const dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      endGame();
      return;
    }
    timeEl.textContent = Math.ceil(timeLeft) + 's';

    if (stinkTimer > 0) {
      stinkTimer -= dt;
      if (stinkTimer <= 0) stinkOverlay.classList.remove('active');
      requestAnimationFrame(update);
      return;
    }

    const difficultyMult = 1 + (score * 0.015);

    if (Math.random() < 0.004) {
      const randIdx = Math.floor(Math.random() * 3);
      if (!stations[randIdx].spicy) stations[randIdx].spicy = true;
    }

    stations.forEach((st, idx) => {
      let rate = st.baseSpeed * difficultyMult;
      if (st.spicy) rate *= 1.6;
      if (st.holding) rate *= 2.4;

      st.bloat += rate * dt;

      if (st.bloat >= 100) {
        triggerBlowout();
        return;
      }

      const meterEl = document.getElementById(`meter-${idx}`);
      const elfEl = document.getElementById(`elf-${idx}`);
      const stCard = document.getElementById(`station-${idx}`);

      meterEl.style.width = st.bloat + '%';
      meterEl.classList.toggle('danger', st.bloat > 90);
      stCard.classList.toggle('spicy', st.spicy);

      const scale = 1 + (st.bloat / 180);
      const hue = Math.floor((st.bloat / 100) * 85);
      elfEl.style.setProperty('--scale', scale);
      elfEl.style.transform = `scale(${scale})`;
      elfEl.style.filter = `hue-rotate(${hue}deg)`;
      elfEl.classList.toggle('shaking', st.bloat > 68 || st.holding);
    });

    requestAnimationFrame(update);
  }

  function startGame() {
    score = 0;
    combo = 1;
    timeLeft = 60;
    stinkTimer = 0;
    isPaused = false;
    scoreEl.textContent = '0';
    comboEl.textContent = '1x';
    pauseBtn.textContent = '⏸ PAUSE';
    stinkOverlay.classList.remove('active');
    pauseOverlay.classList.remove('active');

    stations.forEach((st, i) => {
      st.bloat = 10 + (i * 15);
      st.holding = false;
      st.spicy = false;
      document.querySelector(`.vent-btn[data-id="${i}"]`).classList.remove('pressed');
    });

    selectElf(0);
    modal.style.display = 'none';
    gameActive = true;
    lastTime = performance.now();
    requestAnimationFrame(update);
  }

  function endGame() {
  gameActive = false;
  isPaused = false;

  // Save Act 1 result for Story Mode
  if (isStoryMode) {
    const result = {
      playerName: storyPlayer,
      sessionID: storySession,
      act: 1,
      toysBuilt: score,
      score: score,
      completed: true
    };

    localStorage.setItem(
      "xmasfam_act1_result",
      JSON.stringify(result)
    );
  }
  modal.innerHTML = `
    <div class="modal-card">
      <h1>🎄 Shift Complete! 🎄</h1>
      <h2>${isStoryMode ? storyPlayer : "Great work!"}</h2>
      <p>Your elves built <strong>${score}</strong> toys for Santa's sleigh!</p>
      <h2>TOYS BUILT: ${score}</h2>

      <button id="restart-btn">PLAY AGAIN</button>

      ${
        isStoryMode
          ? '<button id="return-story-btn">RETURN TO STORY MODE</button>'
          : ''
      }
    </div>
  `;

  modal.style.display = "flex";

  document.getElementById("restart-btn")
    .addEventListener("click", startGame);

  const returnButton = document.getElementById("return-story-btn");

  if (returnButton) {
    returnButton.addEventListener("click", () => {
      window.location.href =
        "story-mode.html?act1=complete&session=" +
        encodeURIComponent(storySession);
    });
  }

document.getElementById("start-btn").addEventListener("click", startGame);
}

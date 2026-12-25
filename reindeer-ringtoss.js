(() => {
  "use strict";

  // Local preview storage. Firebase will replace this adapter when the shared event is configured.
  const STORAGE_KEY = "xmasfam_reindeer_ring_toss_preview_v1";
  const $ = (id) => document.getElementById(id);
  const defaultState = () => ({ teams: [], soloPlayers: [], fastestTime: null, hallOfFame: [], refCall: "" });
  let state = loadState();
  let hostMode = false;
  let timerDuration = 20;
  let timerRemaining = 20;
  let timerInterval = null;

  function loadState() {
    try { return { ...defaultState(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") }; }
    catch { return defaultState(); }
  }
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderAll();
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[ch]));
  }
  function makeId() { return `team-${Date.now()}-${Math.random().toString(36).slice(2,7)}`; }

  // Navigation menu
  const menuButton = $("snowflakeBtn"), menu = $("pageMenu");
  menuButton.addEventListener("click", () => {
    const open = menu.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target) && !menuButton.contains(event.target)) {
      menu.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    }
  });
  menu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    menu.classList.remove("open"); menuButton.setAttribute("aria-expanded", "false");
  }));

  // Registration mode switch
  document.querySelectorAll("[data-reg-type]").forEach(tab => {
    tab.addEventListener("click", () => setRegistrationType(tab.dataset.regType));
  });
  function setRegistrationType(type) {
    $("registrationType").value = type;
    document.querySelectorAll("[data-reg-type]").forEach(tab => {
      const active = tab.dataset.regType === type;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    const isPair = type === "pair";
    $("teamNameField").classList.toggle("hidden", !isPair);
    $("playerTwoField").classList.toggle("hidden", !isPair);
    $("teamName").required = isPair;
    $("playerTwo").required = isPair;
    $("playerOne").placeholder = isPair ? "Enter player name" : "Your name";
    $("registrationHint").textContent = isPair
      ? "Register together and choose your team name."
      : "You'll be added to the solo list and randomly paired by the host.";
    $("registrationMessage").textContent = "";
  }

  $("registrationForm").addEventListener("submit", event => {
    event.preventDefault();
    const type = $("registrationType").value;
    const p1 = $("playerOne").value.trim();
    const p2 = $("playerTwo").value.trim();
    const teamName = $("teamName").value.trim();
    if (!p1 || (type === "pair" && (!p2 || !teamName))) return;
    const allNames = [
      ...state.teams.flatMap(t => t.players),
      ...state.soloPlayers
    ].map(n => n.toLowerCase());
    if (allNames.includes(p1.toLowerCase()) || (type === "pair" && allNames.includes(p2.toLowerCase()))) {
      $("registrationMessage").textContent = "A player with that name is already registered.";
      return;
    }
    if (type === "pair") {
      if (p1.toLowerCase() === p2.toLowerCase()) {
        $("registrationMessage").textContent = "Please enter two different player names.";
        return;
      }
      state.teams.push({ id: makeId(), name: teamName, players: [p1, p2], score: 0, registeredAs: "pair" });
      $("registrationMessage").textContent = `${teamName} is registered! You're on the team list.`;
    } else {
      state.soloPlayers.push(p1);
      $("registrationMessage").textContent = `${p1} is on the solo player list. The host will randomly pair solo players.`;
    }
    $("registrationForm").reset();
    setRegistrationType(type);
    saveState();
  });

  // Randomly pair solo players. Odd player remains waiting for another solo player.
  $("pairSoloBtn").addEventListener("click", () => {
    if (!hostMode) return;
    if (state.soloPlayers.length < 2) {
      alert("At least two solo players are needed to make a team.");
      return;
    }
    const shuffled = [...state.soloPlayers].sort(() => Math.random() - 0.5);
    const matched = [];
    for (let i = 0; i + 1 < shuffled.length; i += 2) {
      const pair = shuffled.slice(i, i + 2);
      matched.push({ id: makeId(), name: `${pair[0]} & ${pair[1]}`, players: pair, score: 0, registeredAs: "solo-pair" });
    }
    state.teams.push(...matched);
    state.soloPlayers = shuffled.length % 2 ? [shuffled[shuffled.length - 1]] : [];
    saveState();
  });

  function renderTeams() {
    $("teamCount").textContent = `${state.teams.length} TEAM${state.teams.length === 1 ? "" : "S"}`;
    $("soloCount").textContent = `${state.soloPlayers.length} PLAYER${state.soloPlayers.length === 1 ? "" : "S"}`;
    $("teamsList").innerHTML = state.teams.length ? state.teams.map((team, index) => `
      <div class="team-row">
        <div class="team-info"><strong>${escapeHTML(team.name)}</strong><small>${escapeHTML(team.players.join(" + "))}</small></div>
        <span class="team-score">${Number(team.score) || 0} pts</span>
      </div>`).join("") : '<div class="empty-state">No teams registered yet. Be the first to sign up!</div>';
    $("soloList").innerHTML = state.soloPlayers.length ? state.soloPlayers.map(name =>
      `<div class="solo-player"><span>${escapeHTML(name)}</span><small>UNASSIGNED</small></div>`).join("")
      : '<div class="empty-state">No solo players waiting.</div>';
    const selected = $("scoreTeam").value;
    $("scoreTeam").innerHTML = '<option value="">Choose a team</option>' + state.teams.map(t =>
      `<option value="${escapeHTML(t.id)}">${escapeHTML(t.name)}</option>`).join("");
    if (state.teams.some(t => t.id === selected)) $("scoreTeam").value = selected;
  }

  function renderLeaderboard() {
    const sorted = [...state.teams].sort((a,b) => (Number(b.score)||0) - (Number(a.score)||0));
    $("leaderBadge").textContent = sorted.length ? `${escapeHTML(sorted[0].name).toUpperCase()} IN FRONT` : "AWAITING PLAYERS";
    $("leaderboardList").innerHTML = sorted.length ? sorted.map((team,index) => `
      <div class="leader-row"><span class="leader-rank">${String(index+1).padStart(2,"0")}</span>
      <div class="leader-name"><strong>${escapeHTML(team.name)}</strong><small>${escapeHTML(team.players.join(" + "))}</small></div>
      <span class="leader-points">${Number(team.score)||0} <small>PTS</small></span></div>`).join("")
      : '<div class="empty-state">The scoreboard will light up when teams register.</div>';
    $("fastestTime").textContent = state.fastestTime ? formatTime(state.fastestTime.seconds) : "—";
    $("hallOfFameText").textContent = state.hallOfFame.length ? "Past champions of the Reindeer Ring Toss." : "The first champions will earn their place here.";
    $("hallOfFameList").innerHTML = state.hallOfFame.slice(-4).reverse().map(item =>
      `<div>🏆 ${escapeHTML(item.name)} <span>· ${escapeHTML(item.year || "2026")}</span></div>`).join("");
  }

  function renderAll() { renderTeams(); renderLeaderboard(); }
  renderAll();

  // Host mode is a local preview switch, not secure authentication. Firebase auth will be added later.
  $("hostModeBtn").addEventListener("click", () => {
    hostMode = !hostMode;
    $("hostModeBtn").setAttribute("aria-pressed", String(hostMode));
    $("hostModeBtn").innerHTML = `<span class="mode-dot"></span> Host mode: ${hostMode ? "ON" : "OFF"}`;
    $("hostLock").classList.toggle("hidden", hostMode);
    $("hostTools").classList.toggle("hidden", !hostMode);
    document.querySelectorAll(".host-only").forEach(el => el.classList.toggle("hidden", !hostMode));
  });

  // Official scoring preview
  document.querySelectorAll(".score-btn").forEach(button => button.addEventListener("click", () => {
    if (!hostMode) return;
    adjustScore(Number(button.dataset.points));
  }));
  function adjustScore(points) {
    const team = state.teams.find(t => t.id === $("scoreTeam").value);
    if (!team) { alert("Select a team first."); return; }
    team.score = (Number(team.score) || 0) + points;
    saveState();
  }
  $("applyManualScore").addEventListener("click", () => {
    if (!hostMode) return;
    const points = Number($("manualPoints").value);
    if (!Number.isFinite(points) || points === 0) return;
    adjustScore(points);
    $("manualPoints").value = "0";
  });
  $("resetScoresBtn").addEventListener("click", () => {
    if (!hostMode || !confirm("Reset every team's score to zero?")) return;
    state.teams.forEach(t => t.score = 0); saveState();
  });
  $("clearPreviewBtn").addEventListener("click", () => {
    if (!hostMode || !confirm("Clear all local preview registrations, teams, scores and records? This cannot be undone.")) return;
    stopTimer(); state = defaultState(); saveState();
  });

  // Ref's Call selection preview
  $("applyRefCall").addEventListener("click", () => {
    if (!hostMode) return;
    const value = $("refCall").value;
    if (!value) { $("refStatus").textContent = "Choose a format first."; return; }
    state.refCall = value;
    saveState();
    $("refStatus").textContent = `Current format: ${value}`;
  });
  if (state.refCall) $("refStatus").textContent = `Current format: ${state.refCall}`;

  // Timer
  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60), secs = seconds % 60;
    return `${String(mins).padStart(2,"0")}:${String(secs).padStart(2,"0")}`;
  }
  function updateTimer() { $("timerDisplay").textContent = formatTime(timerRemaining); }
  function stopTimer() { if (timerInterval) clearInterval(timerInterval); timerInterval = null; }
  document.querySelectorAll(".preset").forEach(button => button.addEventListener("click", () => {
    if (!hostMode) return;
    stopTimer();
    timerDuration = Number(button.dataset.seconds);
    timerRemaining = timerDuration;
    document.querySelectorAll(".preset").forEach(b => b.classList.toggle("active", b === button));
    $("timerCaption").textContent = "Ready for the next turn";
    updateTimer();
  }));
  $("timerStart").addEventListener("click", () => {
    if (!hostMode || timerInterval) return;
    if (timerRemaining <= 0) timerRemaining = timerDuration;
    $("timerCaption").textContent = "Timer running";
    timerInterval = setInterval(() => {
      timerRemaining = Math.max(0, timerRemaining - 1);
      updateTimer();
      if (timerRemaining === 0) {
        stopTimer();
        $("timerCaption").textContent = "TIME!";
        $("timerDisplay").classList.add("timer-finished");
        setTimeout(() => $("timerDisplay").classList.remove("timer-finished"), 700);
      }
    }, 1000);
  });
  $("timerPause").addEventListener("click", () => {
    if (!hostMode) return;
    stopTimer(); $("timerCaption").textContent = "Timer paused";
  });
  $("timerReset").addEventListener("click", () => {
    if (!hostMode) return;
    stopTimer(); timerRemaining = timerDuration; updateTimer(); $("timerCaption").textContent = "Ready for the next turn";
  });
  updateTimer();

  // Record a finals time and optional champion locally.
  $("recordTimeBtn").addEventListener("click", () => {
    if (!hostMode) return;
    const team = state.teams.find(t => t.id === $("scoreTeam").value);
    if (!team) { alert("Select the winning team in Official Scoring first."); return; }
    const raw = prompt("Enter the winning time in seconds (example: 48):");
    if (raw === null) return;
    const seconds = Number(raw);
    if (!Number.isFinite(seconds) || seconds <= 0) { alert("Enter a valid time in seconds."); return; }
    if (!state.fastestTime || seconds < state.fastestTime.seconds) state.fastestTime = { seconds, team: team.name };
    state.hallOfFame.push({ name: team.name, year: "2026" });
    saveState();
  });

  // Decorative cursor glow
  const root = document.documentElement;
  let targetX = innerWidth / 2, targetY = innerHeight / 2, currentX = targetX, currentY = targetY;
  window.addEventListener("pointermove", event => { targetX = event.clientX; targetY = event.clientY; }, { passive:true });
  function animateGlow() {
    currentX += (targetX-currentX)*.12; currentY += (targetY-currentY)*.12;
    root.style.setProperty("--x", `${currentX}px`); root.style.setProperty("--y", `${currentY}px`);
    requestAnimationFrame(animateGlow);
  }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) animateGlow();

  // Layered snow animation, reduced for small screens.
  const canvas = $("snow-canvas"), ctx = canvas.getContext("2d");
  let width = 0, height = 0, flakes = [];
  function resizeSnow() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    width = innerWidth; height = innerHeight;
    canvas.width = width*dpr; canvas.height = height*dpr;
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count = width < 600 ? 42 : 85;
    flakes = Array.from({length:count}, () => ({
      x:Math.random()*width,y:Math.random()*height,r:.8+Math.random()*2.6,
      speed:.35+Math.random()*1.05,drift:(Math.random()-.5)*.45,alpha:.25+Math.random()*.55
    }));
  }
  function animateSnow() {
    ctx.clearRect(0,0,width,height);
    for (const f of flakes) {
      f.y += f.speed; f.x += f.drift + Math.sin(f.y*.012)*.18;
      if (f.y > height+8) { f.y=-8; f.x=Math.random()*width; }
      if (f.x > width+8) f.x=-8; if (f.x < -8) f.x=width+8;
      ctx.beginPath(); ctx.fillStyle=`rgba(245,250,255,${f.alpha})`; ctx.arc(f.x,f.y,f.r,0,Math.PI*2); ctx.fill();
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) requestAnimationFrame(animateSnow);
  }
  resizeSnow(); animateSnow(); window.addEventListener("resize", resizeSnow, {passive:true});

  // TV scoreboard mode: ?display=tv hides controls and centers the standings.
  if (new URLSearchParams(location.search).get("display") === "tv") {
    document.body.classList.add("tv-display");
    document.querySelectorAll(".topbar,.hero,.quick-stats,.section-block:not(#leaderboard),.device-note,.site-footer").forEach(el => el.classList.add("tv-hidden"));
    $("leaderboard").scrollIntoView();
  }
})();

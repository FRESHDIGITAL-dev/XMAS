(() => {
  "use strict";

  const GAME_KEY = "xmasfam_reindeer_ring_toss_preview_v1";
  const ADMIN_KEY = "xmasfam_reindeer_ring_toss_admin_v1";

  const $ = (selector, parent = document) =>
    parent.querySelector(selector);

  const $$ = (selector, parent = document) =>
    [...parent.querySelectorAll(selector)];

  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
      return fallback;
    }
  };

  const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);

  function updateScoreboard() {
    const game = read(GAME_KEY, { teams: [] });
    const admin = read(ADMIN_KEY, { matches: [], activeMatchId: "" });

    const teams = game.teams || [];
    const matches = admin.matches || [];

    // Current matchup
    const match = matches.find(m =>
      m.id === admin.activeMatchId
    );

    const teamA = match
      ? teams.find(t => t.id === match.a)
      : null;

    const teamB = match
      ? teams.find(t => t.id === match.b)
      : null;

    const matchup = $(".matchup");

    if (matchup) {
      const names = $$(".team h3", matchup);
      const scores = $$(".team .score", matchup);
      const label = $(".match-label", matchup);

      if (match && teamA && teamB) {
        if (names[0]) names[0].textContent = teamA.name;
        if (names[1]) names[1].textContent = teamB.name;

        if (scores[0]) scores[0].textContent = match.scoreA ?? 0;
        if (scores[1]) scores[1].textContent = match.scoreB ?? 0;

        if (label) label.textContent =
          `${match.round || "CURRENT MATCHUP"} · ${match.finished ? "FINISHED" : "LIVE"}`;
      } else {
        if (names[0]) names[0].textContent = "Waiting for teams";
        if (names[1]) names[1].textContent = "Waiting for matchup";
        if (scores[0]) scores[0].textContent = "—";
        if (scores[1]) scores[1].textContent = "—";
        if (label) label.textContent = "NO ACTIVE MATCH";
      }

      const timer = $(".timer", matchup);
      const timerLabel = $(".timer-label", matchup);

      if (timer) timer.textContent = "--:--";
      if (timerLabel) timerLabel.textContent = "TIMER CONTROLLED IN HOST ADMIN";
    }

    // Team leaderboard
    const panels = $$(".leaderboards .panel");
    const teamPanel = panels[0];

    const sortedTeams = [...teams].sort(
      (a, b) => (Number(b.score) || 0) - (Number(a.score) || 0)
    );

    if (teamPanel) {
      teamPanel.innerHTML = `
        <h2>TEAM LEADERBOARD</h2>
        ${sortedTeams.length
          ? sortedTeams.map((team, index) => `
            <div class="leader-row">
              <span>${index + 1}. ${safe(team.name)}</span>
              <strong>${Number(team.score) || 0}</strong>
            </div>
          `).join("")
          : '<div class="leader-row">No registered teams yet.</div>'
        }
      `;
    }

    // Individual player scores are not currently tracked by Admin.
    const playerPanel = panels[1];

    if (playerPanel) {
      playerPanel.innerHTML = `
        <h2>PLAYER LEADERBOARD</h2>
        <div class="leader-row">
          <span>Individual scores</span>
          <strong>Not tracked</strong>
        </div>
        <div class="leader-row">
          <span>Team scores are shown</span>
        </div>
      `;
    }

    // Tournament bracket is not currently stored by Admin.
    const bracket = $(".bracket");

    if (bracket) {
      bracket.innerHTML = `
        <div class="bracket-team">
          Tournament matchups will appear here when tracked by Admin.
        </div>
      `;
    }

    // Fastest finals time
    const record = $(".lower-columns .spotlight");

    if (record) {
      const fastest = game.fastestTime;
      const big = $(".big", record);
      const holder = $("strong", record);

      if (big) {
        big.textContent = fastest
          ? formatTime(fastest.seconds)
          : "—";
      }

      if (holder) {
        holder.textContent = fastest
          ? fastest.team
          : "No record recorded";
      }
    }

    // Player spotlight is unavailable until individual scores are tracked.
    const spotlights = $$(".lower-columns .spotlight");

    if (spotlights[1]) {
      const big = $(".big", spotlights[1]);
      const description = $("p", spotlights[1]);
      const holder = $("strong", spotlights[1]);

      if (big) big.textContent = "—";
      if (description) description.textContent = "Individual player scores";
      if (holder) holder.textContent = "Not tracked yet";
    }

    // Recent completed match results
    const recentSection = [...$$(".section")].find(section =>
      $("h2", section)?.textContent.includes("RECENT RESULTS")
    );

    if (recentSection) {
      const completed = matches
        .filter(m => m.finished)
        .slice()
        .reverse()
        .slice(0, 5);

      const results = completed.map(m => {
        const a = teams.find(t => t.id === m.a);
        const b = teams.find(t => t.id === m.b);
        const winner = teams.find(t => t.id === m.winner);

        return `
          <div class="recent-result">
            <span>${safe(a?.name || "Team A")} vs ${safe(b?.name || "Team B")}
              ${winner ? " · Winner: " + safe(winner.name) : ""}
            </span>
            <strong>${m.scoreA ?? 0} - ${m.scoreB ?? 0}</strong>
          </div>
        `;
      }).join("");

      const oldResults = $$(".recent-result", recentSection);

      oldResults.forEach(el => el.remove());

      recentSection.insertAdjacentHTML(
        "beforeend",
        completed.length
          ? results
          : '<div class="recent-result"><span>No completed matches yet.</span></div>'
      );
    }

    // Remove the old sample-data label.
    const mode = $(".mode");

    if (mode) mode.textContent = "LIVE EVENT SCOREBOARD";
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  // Update when Host Admin saves a score or changes a matchup.
  window.addEventListener("storage", event => {
    if (event.key === GAME_KEY || event.key === ADMIN_KEY) {
      updateScoreboard();
    }
  });

  // Also refresh periodically as a backup.
  updateScoreboard();
  window.setInterval(updateScoreboard, 1000);
})();

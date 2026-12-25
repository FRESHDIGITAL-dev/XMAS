(() => {
  "use strict";
  const STORAGE_KEY = "xmasfam_reindeer_ring_toss_preview_v1";
  const ADMIN_KEY = "xmasfam_reindeer_ring_toss_admin_v1";
  const $ = id => document.getElementById(id);
  const blankAdmin = () => ({ matches: [], activeMatchId: "", refCall: "", eventStats: { matches: 0 } });
  let game = loadGame();
  let admin = loadAdmin();
  let timerLength = 20, remaining = 20, interval = null;
  let mode = "detailed";

  function loadGame() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"teams":[]}'); }
    catch { return { teams: [] }; }
  }
  function loadAdmin() {
    try { return { ...blankAdmin(), ...JSON.parse(localStorage.getItem(ADMIN_KEY) || "{}") }; }
    catch { return blankAdmin(); }
  }
  function saveGame() { localStorage.setItem(STORAGE_KEY, JSON.stringify(game)); }
  function saveAdmin() { localStorage.setItem(ADMIN_KEY, JSON.stringify(admin)); }
  function currentMatch() { return admin.matches.find(m => m.id === admin.activeMatchId) || null; }
  function team(id) { return (game.teams || []).find(t => t.id === id); }
  function safe(text) { return String(text ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
  function id() { return "match-" + Date.now() + "-" + Math.random().toString(36).slice(2,7); }
  function freshMatch(a,b) {
    return { id:id(), a,b, scoreA:0,scoreB:0, statsA:{green:0,yellow:0,red:0,ribbon:0,drops:0},statsB:{green:0,yellow:0,red:0,ribbon:0,drops:0}, round:"Round 1 · Tosser", finished:false, winner:"", quickMode:false };
  }
  function refreshGame() { game = loadGame(); renderTeams(); renderStats(); renderScore(); }

  function renderTeams() {
    const teams = game.teams || [];
    $("teamCount").textContent = `${teams.length} registered team${teams.length===1?"":"s"}`;
    const options = '<option value="">Choose team</option>' + teams.map(t=>`<option value="${safe(t.id)}">${safe(t.name)}</option>`).join("");
    const oldA=$("teamA").value, oldB=$("teamB").value;
    $("teamA").innerHTML=options; $("teamB").innerHTML=options;
    if(teams.some(t=>t.id===oldA)) $("teamA").value=oldA;
    if(teams.some(t=>t.id===oldB)) $("teamB").value=oldB;
    renderStats();
  }
  function renderScore() {
    const m=currentMatch();
    if(!m){$("matchName").textContent="No matchup loaded";$("teamNameA").textContent="—";$("teamNameB").textContent="—";$("playersA").textContent="Select a matchup above";$("playersB").textContent="Select a matchup above";$("scoreA").textContent="0";$("scoreB").textContent="0";$("leadText").textContent="Load a matchup to begin scoring.";$("roundText").textContent="No round active";$("winnerSelect").innerHTML='<option value="">Choose winner</option>';return;}
    const a=team(m.a), b=team(m.b);
    $("matchName").textContent=`${a?.name||"Team A"} vs ${b?.name||"Team B"}`;
    $("teamNameA").textContent=a?.name||"Team A"; $("teamNameB").textContent=b?.name||"Team B";
    $("playersA").textContent=(a?.players||[]).join(" + "); $("playersB").textContent=(b?.players||[]).join(" + ");
    $("scoreA").textContent=m.scoreA; $("scoreB").textContent=m.scoreB;
    $("leadText").textContent=m.scoreA===m.scoreB?"The matchup is tied.":`${m.scoreA>m.scoreB?(a?.name||"Team A"):(b?.name||"Team B")} is leading.`;
    $("roundText").textContent=m.round;
    $("roundSelect").value=m.round;
    $("scoringTeam").options[0].text=`${a?.name||"Team A"}`;$("scoringTeam").options[1].text=`${b?.name||"Team B"}`;
    $("winnerSelect").innerHTML='<option value="">Choose winner</option>'+`<option value="${m.a}">${safe(a?.name||"Team A")}</option><option value="${m.b}">${safe(b?.name||"Team B")}</option>`;
    $("quickA").value=m.scoreA; $("quickB").value=m.scoreB;
    $("resultStatus").textContent=m.finished?`Result recorded: ${team(m.winner)?.name||"Winner"}.`:"No result recorded yet.";
    $("lastAction").textContent=m.finished?"This matchup has been marked complete.":"Ready to record points.";
  }
  function renderStats() {
    const teams=game.teams||[];
    const completed=admin.matches.filter(m=>m.finished);
    const rings=admin.matches.reduce((sum,m)=>sum+Object.values(m.statsA).slice(0,4).reduce((x,n)=>x+n,0)+Object.values(m.statsB).slice(0,4).reduce((x,n)=>x+n,0),0);
    const drops=admin.matches.reduce((sum,m)=>sum+(m.statsA.drops||0)+(m.statsB.drops||0),0);
    $("statMatches").textContent=completed.length;$("statWins").textContent=completed.length;$("statRings").textContent=rings;$("statDrops").textContent=drops;
    if(!teams.length){$("teamStats").innerHTML='<div class="empty-state">Team stats will appear once teams are registered.</div>';return;}
    $("teamStats").innerHTML=teams.map(t=>{
      const wins=completed.filter(m=>m.winner===t.id).length;
      const losses=completed.filter(m=>m.winner && m.winner!==t.id && (m.a===t.id||m.b===t.id)).length;
      const points=Number(t.score)||0;
      return `<div class="team-stat-row"><strong>${safe(t.name)}</strong><span>${points} pts</span><span>${wins} W</span><span>${losses} L</span></div>`;
    }).join("");
  }
  function persist() { saveGame(); saveAdmin(); renderScore(); renderStats(); }

  $("loadMatchBtn").addEventListener("click",()=>{
    const a=$("teamA").value,b=$("teamB").value;
    if(!a||!b){alert("Choose both teams first.");return;}
    if(a===b){alert("Choose two different teams.");return;}
    const existing=admin.matches.find(m=>!m.finished&&m.a===a&&m.b===b || !m.finished&&m.a===b&&m.b===a);
    const m=existing||freshMatch(a,b);
    if(!existing) admin.matches.push(m);
    admin.activeMatchId=m.id;
    $("roundSelect").value=m.round;
    persist();
  });
  $("roundSelect").addEventListener("change",()=>{const m=currentMatch();if(!m)return;m.round=$("roundSelect").value;persist();});
  document.querySelectorAll(".mode-btn").forEach(btn=>btn.addEventListener("click",()=>{
    mode=btn.dataset.mode;
    document.querySelectorAll(".mode-btn").forEach(b=>b.classList.toggle("active",b===btn));
    $("detailedMode").classList.toggle("hidden",mode!=="detailed");
    $("quickMode").classList.toggle("hidden",mode!=="quick");
  }));
  document.querySelectorAll(".ring-btn").forEach(btn=>btn.addEventListener("click",()=>{
    const m=currentMatch();if(!m){alert("Load a matchup first.");return;}if(m.finished){alert("This matchup is already complete.");return;}
    const side=$("scoringTeam").value, points=Number(btn.dataset.points), stats=side==="A"?m.statsA:m.statsB;
    if(btn.dataset.stat!=="drops") stats[btn.dataset.stat]=(stats[btn.dataset.stat]||0)+1;
    else stats.drops=(stats.drops||0)+1;
    const key=side==="A"?"scoreA":"scoreB";
    m[key]+=points;
    const t=team(side==="A"?m.a:m.b); if(t)t.score=(Number(t.score)||0)+points;
    $("lastAction").textContent=`${side==="A"?"Team A":"Team B"}: ${btn.querySelector("span").textContent} (${points>0?"+":""}${points})`;
    persist();
  }));
  $("applyQuickBtn").addEventListener("click",()=>{
    const m=currentMatch();if(!m){alert("Load a matchup first.");return;}if(m.finished){alert("This matchup is already complete.");return;}
    const a=Math.max(0,Math.round(Number($("quickA").value)||0)),b=Math.max(0,Math.round(Number($("quickB").value)||0));
    const da=a-m.scoreA,db=b-m.scoreB;
    m.scoreA=a;m.scoreB=b;
    const ta=team(m.a),tb=team(m.b);if(ta)ta.score=(Number(ta.score)||0)+da;if(tb)tb.score=(Number(tb.score)||0)+db;
    m.quickMode=true;
    $("lastAction").textContent="Quick totals applied to this matchup.";
    persist();
  });
  $("saveRefCall").addEventListener("click",()=>{admin.refCall=$("refCall").value;saveAdmin();$("refStatus").textContent=admin.refCall?`Saved: ${admin.refCall}`:"No Ref's Call selected.";});
  $("finishMatchBtn").addEventListener("click",()=>{
    const m=currentMatch();if(!m){alert("Load a matchup first.");return;}
    const winner=$("winnerSelect").value;if(!winner){alert("Choose the winning team first.");return;}
    if(m.finished){alert("This matchup has already been recorded.");return;}
    if((winner===m.a&&m.scoreA<m.scoreB)||(winner===m.b&&m.scoreB<m.scoreA)){if(!confirm("The selected winner has the lower score. Record this result anyway?"))return;}
    m.winner=winner;m.finished=true;persist();
  });

  function showTimer(){const min=Math.floor(remaining/60),sec=remaining%60;$("timerDisplay").textContent=`${String(min).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;}
  function stopTimer(){if(interval)clearInterval(interval);interval=null;}
  document.querySelectorAll(".preset").forEach(btn=>btn.addEventListener("click",()=>{stopTimer();timerLength=Number(btn.dataset.seconds);remaining=timerLength;document.querySelectorAll(".preset").forEach(b=>b.classList.toggle("active",b===btn));$("timerLabel").textContent="READY FOR NEXT TURN";showTimer();}));
  $("timerStart").addEventListener("click",()=>{if(interval)return;if(remaining<=0)remaining=timerLength;$("timerLabel").textContent="TIMER RUNNING";interval=setInterval(()=>{remaining=Math.max(0,remaining-1);showTimer();if(remaining===0){stopTimer();$("timerLabel").textContent="TIME!";}},1000);});
  $("timerPause").addEventListener("click",()=>{stopTimer();$("timerLabel").textContent="TIMER PAUSED";});
  $("timerReset").addEventListener("click",()=>{stopTimer();remaining=timerLength;showTimer();$("timerLabel").textContent="READY FOR NEXT TURN";});

  $("storageStatus").textContent="Local preview mode · data is stored in this browser only";
  $("refCall").value=admin.refCall||"";
  $("refStatus").textContent=admin.refCall?`Saved: ${admin.refCall}`:"No format selected.";
  renderTeams();renderScore();renderStats();showTimer();
  // Refresh the team list if registrations change in another tab of this same browser.
  window.addEventListener("storage",event=>{if(event.key===STORAGE_KEY)refreshGame();if(event.key===ADMIN_KEY){admin=loadAdmin();renderScore();renderStats();}});
})();
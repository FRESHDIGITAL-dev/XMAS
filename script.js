// --- SUPABASE CONNECTION ---
const SUPABASE_URL = "https://pdvgnznahgvlstpuyhon.supabase.co";

const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_4N3pkgOrBXk17QXlLu-zoA_5KSzPylM";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

console.log("XmasFam Supabase connected!");
// --- 0. FAMILY SIGNATURES & LOCK DATE ---
const familySignatures = [
  { name: "Santa 🎅", msg: "Ho Ho Ho! Merry Christmas to the whole fam!" },
  { name: "Mrs. Claus 🤶", msg: "Try my turkey! It's all the elves are talking about!" },
  { name: "Frosty ☃️", msg: "Sign the wall below to leave your holiday cheer!" }
];

// Locks automatically at midnight as December 26 ends (Dec 27, 2026 00:00:00)
const WALL_LOCK_DATE = new Date(2026, 11, 27, 0, 0, 0);
const isWallLocked = () => new Date() >= WALL_LOCK_DATE;

// --- 1. SNOWFLAKE MENU & VIEW SWITCHER ---
const snowflakeNav = document.getElementById("snowflakeNav");
const snowflakeBtn = document.getElementById("snowflakeBtn");
const menuLinks = document.querySelectorAll(".menu-link");
const viewPanels = document.querySelectorAll(".view-panel");

snowflakeBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  const isOpen = snowflakeNav.classList.toggle("open");
  snowflakeBtn.setAttribute("aria-expanded", isOpen);
});

// Close dropdown when clicking anywhere outside the menu
document.addEventListener("click", (e) => {
  if (!snowflakeNav.contains(e.target)) {
    snowflakeNav.classList.remove("open");
    snowflakeBtn.setAttribute("aria-expanded", "false");
  }
});

// Switch active stage panels or navigate to another page
menuLinks.forEach((link) => {
  link.addEventListener("click", (e) => {

    // External page links should navigate normally
    if (link.tagName === "A" && link.href) {
      return;
    }

    const targetId = link.getAttribute("data-view");

    menuLinks.forEach((btn) => btn.classList.remove("active"));
    link.classList.add("active");

    viewPanels.forEach((panel) => {
      panel.classList.toggle("active", panel.id === targetId);
    });

    snowflakeNav.classList.remove("open");
    snowflakeBtn.setAttribute("aria-expanded", "false");
  });
});
// --- 2. SMOOTH CURSOR GLOW TRACKING ---
const root = document.documentElement;
let targetX = window.innerWidth / 2;
let targetY = window.innerHeight / 2;
let currentX = targetX;
let currentY = targetY;

window.addEventListener("mousemove", (e) => {
  targetX = e.clientX;
  targetY = e.clientY;
});

window.addEventListener("touchmove", (e) => {
  if (e.touches.length > 0) {
    targetX = e.touches[0].clientX;
    targetY = e.touches[0].clientY;
  }
}, { passive: true });

function updateGlow() {
  currentX += (targetX - currentX) * 0.12;
  currentY += (targetY - currentY) * 0.12;

  root.style.setProperty("--x", `${currentX}px`);
  root.style.setProperty("--y", `${currentY}px`);
  requestAnimationFrame(updateGlow);
}
updateGlow();

// --- 3. LAYERED TRANSLUCENT SILVER-WHITE SNOWFLAKES ---
const canvas = document.getElementById("snow-canvas");
const ctx = canvas.getContext("2d");

let width = (canvas.width = window.innerWidth);
let height = (canvas.height = window.innerHeight);

window.addEventListener("resize", () => {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
});

const layers = [
  { count: 65, sizeMin: 1.2, sizeMax: 2.4, speedMin: 0.35, speedMax: 0.7, alpha: 0.35, drift: 0.3 },
  { count: 40, sizeMin: 2.5, sizeMax: 4.5, speedMin: 0.8,  speedMax: 1.4, alpha: 0.6,  drift: 0.6 },
  { count: 20, sizeMin: 4.8, sizeMax: 7.5, speedMin: 1.5,  speedMax: 2.3, alpha: 0.85, drift: 1.0 }
];

const snowflakes = [];

class Snowflake {
  constructor(layer) {
    this.layer = layer;
    this.reset(true);
  }

  reset(initial = false) {
    this.x = Math.random() * width;
    this.y = initial ? Math.random() * height : -15;
    this.radius = this.layer.sizeMin + Math.random() * (this.layer.sizeMax - this.layer.sizeMin);
    this.speedY = this.layer.speedMin + Math.random() * (this.layer.speedMax - this.layer.speedMin);
    this.angle = Math.random() * Math.PI * 2;
    this.spin = (Math.random() - 0.5) * 0.02;
    this.swaySpeed = 0.01 + Math.random() * 0.015;
    this.swayOffset = Math.random() * Math.PI * 2;
    this.isCrystal = this.radius > 4.2;
  }

  update() {
    this.y += this.speedY;
    this.swayOffset += this.swaySpeed;
    this.x += Math.sin(this.swayOffset) * this.layer.drift;
    this.angle += this.spin;

    if (this.y > height + 15) this.reset();
    if (this.x > width + 15) this.x = -15;
    if (this.x < -15) this.x = width + 15;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
    grad.addColorStop(0, `rgba(255, 255, 255, ${this.layer.alpha})`);
    grad.addColorStop(0.55, `rgba(226, 236, 245, ${this.layer.alpha * 0.75})`);
    grad.addColorStop(1, "rgba(200, 215, 230, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    if (this.isCrystal) {
      ctx.strokeStyle = `rgba(240, 248, 255, ${this.layer.alpha * 0.55})`;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 3; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(-this.radius * 1.1, 0);
        ctx.lineTo(this.radius * 1.1, 0);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}

layers.forEach((layer) => {
  for (let i = 0; i < layer.count; i++) {
    snowflakes.push(new Snowflake(layer));
  }
});

function animateSnow() {
  ctx.clearRect(0, 0, width, height);
  for (const flake of snowflakes) {
    flake.update();
    flake.draw();
  }
  requestAnimationFrame(animateSnow);
}
animateSnow();



// --- 4. SHARED XMAS WALL - SUPABASE ---

const wallStage = document.getElementById("wallStage");
const signForm = document.getElementById("signForm");
const signerName = document.getElementById("signerName");
const signerMsg = document.getElementById("signerMsg");

const floatingNotes = [];
const wallMessageNotes = new Map();

// Private ownership tokens stay in this visitor's browser
const OWNER_STORAGE_KEY = "xmasFamilyWallOwners";

function getOwnerTokens() {
  try {
    return JSON.parse(localStorage.getItem(OWNER_STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveOwnerToken(id, token) {
  const tokens = getOwnerTokens();
  tokens[id] = token;
  localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(tokens));
}

function removeOwnerToken(id) {
  const tokens = getOwnerTokens();
  delete tokens[id];
  localStorage.setItem(OWNER_STORAGE_KEY, JSON.stringify(tokens));
}

function generateOwnerToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Create an animated floating note
function createFloatingNote(name, msg, messageId = null) {
  const el = document.createElement("div");
  el.className = "wall-note";

  const nameEl = document.createElement("span");
  nameEl.className = "note-name";
  nameEl.textContent = name;

  const msgEl = document.createElement("span");
  msgEl.className = "note-msg";
  msgEl.textContent = msg;

  el.appendChild(nameEl);
  el.appendChild(msgEl);

  const ownerToken = messageId
    ? getOwnerTokens()[messageId]
    : null;

  // Show delete button only for messages owned by this browser
  if (messageId && ownerToken) {
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "wall-note-delete";
    deleteBtn.type = "button";
    deleteBtn.textContent = "×";
    deleteBtn.setAttribute("aria-label", "Delete your message");
    deleteBtn.title = "Delete your message";

    deleteBtn.addEventListener("click", async (e) => {
      e.stopPropagation();

      if (!confirm("Delete your Christmas Wall message?")) return;

      deleteBtn.disabled = true;

      const { data, error } = await supabaseClient.rpc(
        "delete_wall_message",
        {
          p_id: messageId,
          p_token: ownerToken
        }
      );

      if (error || data !== true) {
        alert("Unable to delete your message. Please try again.");
        deleteBtn.disabled = false;
        return;
      }

      removeOwnerToken(messageId);
      removeWallNote(messageId);
    });

    el.appendChild(deleteBtn);
  }

  wallStage.appendChild(el);

  const stageRect = wallStage.getBoundingClientRect();
  const noteRect = el.getBoundingClientRect();

  const maxX = Math.max(20, stageRect.width - noteRect.width - 20);
  const maxY = Math.max(10, stageRect.height - noteRect.height - 10);

  const noteObj = {
    el,
    x: Math.random() * maxX,
    y: Math.random() * maxY,
    vx: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35),
    vy: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.2)
  };

  floatingNotes.push(noteObj);

  if (messageId) {
    wallMessageNotes.set(messageId, noteObj);
  }

  return noteObj;
}

// Remove a shared wall message from the screen
function removeWallNote(id) {
  const note = wallMessageNotes.get(id);
  if (!note) return;

  note.el.remove();

  const index = floatingNotes.indexOf(note);
  if (index !== -1) floatingNotes.splice(index, 1);

  wallMessageNotes.delete(id);
}

// Animate all floating notes
function animateWallNotes() {
  const stageRect = wallStage.getBoundingClientRect();

  for (const note of floatingNotes) {
    const noteRect = note.el.getBoundingClientRect();

    note.x += note.vx;
    note.y += note.vy;

    if (note.x <= 8) {
      note.x = 8;
      note.vx *= -1;
    } else if (note.x + noteRect.width >= stageRect.width - 8) {
      note.x = Math.max(8, stageRect.width - noteRect.width - 8);
      note.vx *= -1;
    }

    if (note.y <= 4) {
      note.y = 4;
      note.vy *= -1;
    } else if (note.y + noteRect.height >= stageRect.height - 4) {
      note.y = Math.max(4, stageRect.height - noteRect.height - 4);
      note.vy *= -1;
    }

    note.el.style.transform =
      `translate3d(${note.x}px, ${note.y}px, 0)`;
  }

  requestAnimationFrame(animateWallNotes);
}

// Load shared messages from Supabase
async function loadSharedWall() {
  const { data, error } = await supabaseClient
    .from("xmas_wall")
    .select("id, name, msg, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Unable to load Christmas Wall:", error);
    return;
  }

  data.forEach(message => {
    if (!wallMessageNotes.has(message.id)) {
      createFloatingNote(
        message.name,
        message.msg,
        message.id
      );
    }
  });
}

// Load original family signatures
familySignatures.forEach(item => {
  createFloatingNote(item.name, item.msg);
});

animateWallNotes();

// Initial shared message load
loadSharedWall();

// Listen for messages added or deleted by other visitors
const wallSubscription = supabaseClient
  .channel("xmas-family-wall")
  .on(
    "postgres_changes",
    {
      event: "INSERT",
      schema: "public",
      table: "xmas_wall"
    },
    (payload) => {
      const message = payload.new;

      if (!wallMessageNotes.has(message.id)) {
        createFloatingNote(
          message.name,
          message.msg,
          message.id
        );
      }
    }
  )
  .on(
    "postgres_changes",
    {
      event: "DELETE",
      schema: "public",
      table: "xmas_wall"
    },
    (payload) => {
      removeWallNote(payload.old.id);
      removeOwnerToken(payload.old.id);
    }
  )
  .subscribe();

// Christmas Wall automatic lock
function applyWallLockState() {
  if (!isWallLocked()) return;

  const lockedBadge = document.createElement("div");
  lockedBadge.className = "wall-locked-badge";
  lockedBadge.textContent =
    "🎄 The 2026 Family Xmas Wall is now sealed ✨";

  if (signForm && signForm.parentNode) {
    signForm.replaceWith(lockedBadge);
  }
}

applyWallLockState();

// Submit a new shared message
if (signForm) {
  signForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (isWallLocked()) {
      applyWallLockState();
      return;
    }

    const name = signerName.value.trim();
    const msg = signerMsg.value.trim();

    if (!name || !msg) return;

    if (name.length > 40 || msg.length > 250) {
      alert("Name limit: 40 characters. Message limit: 250 characters.");
      return;
    }

    const submitButton = signForm.querySelector(
      'button[type="submit"], input[type="submit"]'
    );

    if (submitButton) submitButton.disabled = true;

    const token = generateOwnerToken();

    const { data, error } = await supabaseClient.rpc(
      "create_wall_message",
      {
        p_name: name,
        p_msg: msg,
        p_token: token
      }
    );

    if (error) {
      console.error("Wall submission failed:", error);
      alert("Your message could not be submitted. Please try again.");
      if (submitButton) submitButton.disabled = false;
      return;
    }

    const message = Array.isArray(data) ? data[0] : data;

    if (!message) {
      alert("Your message could not be confirmed. Please try again.");
      if (submitButton) submitButton.disabled = false;
      return;
    }

    // Save ownership token locally
    saveOwnerToken(message.id, token);

    // Rebuild note in case Realtime arrived before ownership was saved
    if (wallMessageNotes.has(message.id)) {
      removeWallNote(message.id);
    }

    // Display immediately with ownership controls enabled
    createFloatingNote(
      message.name,
      message.msg,
      message.id
    );

    // Clear the form
    signerName.value = "";
    signerMsg.value = "";

    if (submitButton) submitButton.disabled = false;
  });
}

// --- 5. XMAS MAD-LIB POEM / SONG BUILDER ---

// --- 5. XMAS MAD-LIB POEM / SONG BUILDER ---
const madlibForm = document.getElementById("madlibForm");
const madlibResult = document.getElementById("madlibResult");
const madlibResultTitle = document.getElementById("madlibResultTitle");
const madlibPoemText = document.getElementById("madlibPoemText");
const randomMadlibBtn = document.getElementById("randomMadlibBtn");
const copyPoemBtn = document.getElementById("copyPoemBtn");
const resetMadlibBtn = document.getElementById("resetMadlibBtn");

if (madlibForm) {
  const randomWordBank = {
    names: ["Uncle Lou", "Grandma", "Rudolph", "Cousin Vinny", "Frosty", "The Grinch"],
    adjs: ["greasy", "sparkly", "soggy", "feral", "turbo-charged", "wobbly"],
    foods: ["eggnog", "fruitcake", "mashed potatoes", "candy canes", "burnt gingerbread"],
    nouns: ["leaf blower", "disco ball", "rubber chicken", "velvet tracksuit", "air fryer"],
    verbs: ["breakdancing", "moonwalking", "yodeling", "sneezing", "beatboxing"],
    sounds: ["SKRRRT!", "KABOOM!", "HO-HO-SHEESH!", "SPLAT!", "DING-DONG!"]
  };

  randomMadlibBtn.addEventListener("click", () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    document.getElementById("mlName").value = pick(randomWordBank.names);
    document.getElementById("mlAdj").value = pick(randomWordBank.adjs);
    document.getElementById("mlFood").value = pick(randomWordBank.foods);
    document.getElementById("mlNoun").value = pick(randomWordBank.nouns);
    document.getElementById("mlVerb").value = pick(randomWordBank.verbs);
    document.getElementById("mlSound").value = pick(randomWordBank.sounds);
  });

  function esc(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return `<span class="hl">${div.innerHTML}</span>`;
  }

  madlibForm.addEventListener("submit", (e) => {
    e.preventDefault(); // Stops the page from reloading!

    const theme = document.getElementById("madlibTheme").value;
    const name = esc(document.getElementById("mlName").value.trim());
    const adj = esc(document.getElementById("mlAdj").value.trim());
    const food = esc(document.getElementById("mlFood").value.trim());
    const noun = esc(document.getElementById("mlNoun").value.trim());
    const verb = esc(document.getElementById("mlVerb").value.trim());
    const sound = esc(document.getElementById("mlSound").value.trim());

    let title = "";
    let verseHTML = "";

        if (theme === "rap") {
      title = "🎤 North Pole Cypher";
      verseHTML = `
        Yo, step in the sleigh, it's ${name} on the mic,<br>
        Feeling super ${adj} on a snowy winter night.<br>
        Pass the ${food} round the table, speakers go ${sound} non stop<br>
        Santa dropped a ${noun} when he slid down the block.<br>
        Whole fam ${verb} by the Christmas tree,<br>
        North Pole legends, yeah, that's THIS family!
      `;
    } else if (theme === "classic") {
      title = "📖 Twas the Night Before Xmas";
      verseHTML = `
        'Twas the night before Christmas, and all through the house,<br>
        Not a creature was ${verb}, not even a mouse.<br>
        When out on the roof there arose such a ${sound}<br>
        That ${name} jumped up with a ${adj} new ${noun}!<br>
        Santa tumbled down smelling strongly of ${food},<br>
        And shouted, "Merry Christmas—this party is good!"
      `;
    } else if (theme === "jingle") {
      title = "🔔 Jingle Bell Remix";
      verseHTML = `
        Dashing through the snow, in a ${adj} open sleigh,<br>
        ${name} is ${verb} all the way—${sound}<br>
        Bells on bobtails ring, making spirits bright,<br>
        What fun it is to eat ${food} and wave a ${noun} tonight!<br>
        Oh! Jingle bells, jingle bells, jingle all the way!
      `;
    } else if (theme === "rock") {
      title = "🎸 Christmas Rock 'n' Roll Anthem";
      verseHTML = `
        Plug in the amps, let the Christmas lights glow,<br>
        ${name} hits the stage in a ${adj} rock show!<br>
        The drums start pounding, the guitars make a ${sound} sound,<br>
        There's ${food} backstage and a ${noun} going round!<br>
        Everybody's ${verb}, let the whole world know,<br>
        It's a Christmas rock explosion, LET'S ROCK AND ROLL!<br><br>
        HEY! HEY! HEY! IT'S CHRISTMAS NIGHT!<br>
        TURN IT UP AND ROCK THE NIGHT!
      `;
    }
    madlibResultTitle.textContent = title;
    madlibPoemText.innerHTML = verseHTML;

    madlibForm.classList.add("hidden");
    madlibResult.classList.remove("hidden");
  });

  copyPoemBtn.addEventListener("click", () => {
    const plainText = `${madlibResultTitle.textContent}\n\n${madlibPoemText.innerText}`;
    navigator.clipboard.writeText(plainText).then(() => {
      const original = copyPoemBtn.textContent;
      copyPoemBtn.textContent = "✅ Copied!";
      setTimeout(() => (copyPoemBtn.textContent = original), 1800);
    });
  });

  resetMadlibBtn.addEventListener("click", () => {
    madlibResult.classList.add("hidden");
    madlibForm.classList.remove("hidden");
  });
}
// --- 6. RANDOM NON-TRADITIONAL CAMEOS (MAX 2 ON SCREEN) ---
const cameoGuests = [
  { name: "John McClane 🏢", msg: "What's your favorite Xmas movie, and why is it Die Hard?!" },
  { name: "Kevin McCallister 🏠", msg: "Merry Christmas, ya filthy animals! Don't touch my turkey." },
  { name: "The Elves 🧝🏻🧝🧝🏼‍♀️", msg: "Somethings brewing... it might be the turkey??!!" },
  { name: "Jack Skellington 💀", msg: "What's this?! Glowing red balls and flying reindeer?!" },
  { name: "Clark Griswold 💡", msg: "Hallelujah! I'll get the lights!" },
  { name: "The Grinch 🖤", msg: "You all deserve lumps of coal for gifts!" },
  { name: "Thurman Merman 🥪", msg: "Let me fix you some sandwiches!" },
  { name: "Buddy the Elf 🦃", msg: "I helped Mrs.Claus cook the turkey! Gimme a hug." },
  { name: "Krampus 👹", msg: "Forget the coal.. you're getting locked in the Elf Farts room." },
  { name: "Gizmo 🐾", msg: "Do NOT feed me Mrs. Claus's turkey after midnight!" }
];

const activeCameos = new Set();

function spawnRandomCameo() {
  // Enforce max 2 cameos on screen at once (and occasionally skip for natural pauses)
  if (activeCameos.size >= 2) return;

  // Pick a cameo not currently on screen
  const available = cameoGuests.filter((c) => !activeCameos.has(c.name));
  if (available.length === 0) return;

  const guest = available[Math.floor(Math.random() * available.length)];
  activeCameos.add(guest.name);

  // Create bubble & register it in your existing floatingNotes array
  const el = document.createElement("div");
  el.className = "wall-note cameo-note";
  el.style.opacity = "1";
el.style.display = "block";
el.style.zIndex = "9999";
el.style.position = "absolute";

  const nameEl = document.createElement("span");
  nameEl.className = "note-name";
  nameEl.textContent = guest.name;

  const msgEl = document.createElement("span");
  msgEl.className = "note-msg";
  msgEl.textContent = guest.msg;

  el.appendChild(nameEl);
  el.appendChild(msgEl);
  wallStage.appendChild(el);

  const stageRect = wallStage.getBoundingClientRect();
  const noteRect = el.getBoundingClientRect();
  const maxX = Math.max(20, stageRect.width - noteRect.width - 20);
  const maxY = Math.max(10, stageRect.height - noteRect.height - 10);

  const noteObj = {
    el,
    x: Math.random() * maxX,
    y: Math.random() * maxY,
    vx: (Math.random() < 0.5 ? -1 : 1) * (0.28 + Math.random() * 0.35),
    vy: (Math.random() < 0.5 ? -1 : 1) * (0.14 + Math.random() * 0.2)
  };
  floatingNotes.push(noteObj);

  // Fade in smoothly
  requestAnimationFrame(() => el.classList.add("visible"));

  // Fade out after 11 seconds, then remove from DOM & floatingNotes
  setTimeout(() => {
    el.classList.remove("visible");
    setTimeout(() => {
      el.remove();
      const idx = floatingNotes.indexOf(noteObj);
      if (idx > -1) floatingNotes.splice(idx, 1);
      activeCameos.delete(guest.name);
    }, 1500);
  }, 11000);
}

// Spawn first cameo after 3s, then check randomly every 6.5s
setTimeout(() => {
  console.log("CAMEO TEST RUNNING");
  spawnRandomCameo();
}, 3000);
setInterval(spawnRandomCameo, 6500);

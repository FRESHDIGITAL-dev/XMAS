
const SAVE_KEY = "xmasfam_story_save";

const nameEntry = document.getElementById("name-entry");
const savedGame = document.getElementById("saved-game");
const storyScene = document.getElementById("story-scene");

const playerInput = document.getElementById("playerName");
const welcome = document.getElementById("welcome");
const savedMessage = document.getElementById("saved-message");
const errorMessage = document.getElementById("story-error");

const startButton = document.getElementById("startButton");
const continueButton = document.getElementById("continueButton");
const replayButton = document.getElementById("replayButton");

const sceneAct = document.getElementById("scene-act");
const sceneNumber = document.getElementById("scene-number");
const sceneImage = document.getElementById("scene-image");
const sceneImages = document.getElementById("scene-images");
const sceneTitle = document.getElementById("scene-title");
const sceneText = document.getElementById("scene-text");
const sceneSpeaker = document.getElementById("scene-speaker");
const nextSceneButton = document.getElementById("nextSceneButton");
const backSceneButton = document.getElementById("backSceneButton");

// ==================================
// OPENING STORY SCENES
// ==================================

const openingScenes = [
  {
    act: "PROLOGUE",
    title: "Christmas Eve...",
    image: "images/story-intro-01.png",
    speaker: "NARRATOR",
    text: "Far beyond the ordinary world, beneath a sky filled with snow, stands the North Pole. Christmas is almost here. The lights are glowing, the sleigh is ready, and the workshop should be buzzing with activity..."
  },
  {
    act: "PROLOGUE",
    title: "Something is wrong...",
    image: "images/story-intro-02.png",
    speaker: "NARRATOR",
    text: "But this year, something isn't going according to plan. The toy production line is falling behind, the elves are in a panic, and Mrs. Claus has discovered a rather unusual problem..."
  },
  {
    act: "ACT 1",
    title: "The Workshop Emergency!",
    image: "images/story-intro-03.png",
    speaker: "MRS. CLAUS",
    text: "We need someone who can handle a little pressure. And by a little pressure... I mean a LOT of it. Get yourself to the workshop. We've got toys to make!"
  }
];
const act2Scenes = [
  {
    act: "ACT 2",
    title: "The Stable Is Empty!",
    image: "images/act2-intro-01.png",
    speaker: "NARRATOR",
    text: "With the workshop production back on track, you might think the worst was over. But there's no time to celebrate. Something is happening at the reindeer stables..."
  },
  {
    act: "ACT 2",
    title: "A Very Unusual Situation!",
    image: "images/act2-intro-02.png",
    speaker: "MRS. CLAUS",
    text: "We've got another problem! The reindeer have scattered, and Santa needs them ready for the big flight. We need you to bring them back!"
  },
  {
    act: "ACT 2",
    title: "The Rescue Mission!",
    image: "images/act2-intro-03.png",
    speaker: "NARRATOR",
    text: "The North Pole is counting on you once again. Find the missing reindeer and get them safely back to the stable. Christmas isn't going to save itself!"
  }
];

const act3Scenes = [
  {
    act: "ACT 3",
    title: "One Last Challenge...",
    image: "images/act3-intro-01.png",
    speaker: "NARRATOR",
    text: "The workshop is running. The reindeer are home. Christmas is almost ready to go. But there's one problem left. A mysterious challenge has appeared at the edge of the North Pole..."
  },
  {
    act: "ACT 3",
    title: "The North Pole Showdown!",
    image: "images/act3-intro-02.png",
    speaker: "MRS. CLAUS",
    text: "We've got trouble! Krampus and his enormous Yeti companion are blocking the final route. They're challenging us to a race! We need our fastest driver!"
  },
  {
    act: "ACT 3",
    title: "The Final Race!",
    image: "images/act3-intro-03.png",
    speaker: "SANTA",
    text: "You've saved the workshop and brought my reindeer home. Now it's time for one final mission. Get behind the reins, take the North Pole course, and bring Christmas home!"
  }
];

let currentScene = 0;
let currentStory = "opening";
let currentAdventure = null;
let typingTimer = null;
let typingComplete = false;
let currentDialogue = "";

// ==================================
// SAVE SYSTEM
// ==================================

function getSave() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

function saveAdventure(data) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function createSessionID() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return Date.now().toString(36) +
    Math.random().toString(36).slice(2);
}

function newAdventure(playerName) {
  return {
    playerName,
    sessionID: createSessionID(),
    currentAct: 1,
    completedActs: [],
    scores: {
      act1: 0,
      act2: 0,
      act3: 0
    },
    achievements: [],
    totalScore: 0,
    storyComplete: false,
    openingComplete: false
  };
}

// ==================================
// START ADVENTURE
// ==================================

function startAdventure() {
  const playerName = playerInput.value.trim();

  errorMessage.textContent = "";

  if (!playerName) {
    errorMessage.textContent = "Please enter your player name.";
    playerInput.focus();
    return;
  }

  currentAdventure = newAdventure(playerName);
  saveAdventure(currentAdventure);

  currentScene = 0;
  beginOpeningStory();
}

function beginOpeningStory() {
  nameEntry.hidden = true;
  savedGame.hidden = true;
  storyScene.hidden = false;

  showScene(currentScene);
}

// ==================================
// TYPEWRITER DIALOGUE
// ==================================

function typeDialogue(message) {
  clearInterval(typingTimer);

  currentDialogue = message;
  typingComplete = false;

  sceneText.textContent = "";
  nextSceneButton.textContent = "SKIP TEXT ▼";

  let position = 0;

  typingTimer = setInterval(() => {
    sceneText.textContent += message.charAt(position);
    position++;

    if (position >= message.length) {
      clearInterval(typingTimer);
      typingComplete = true;
      nextSceneButton.textContent = "CONTINUE ▶";
    }
  }, 28);
}

function revealDialogue() {
  clearInterval(typingTimer);

  sceneText.textContent = currentDialogue;
  typingComplete = true;

  nextSceneButton.textContent = "CONTINUE ▶";
}

// ==================================
// DISPLAY SCENE
// ==================================

function showScene(index) {
 const scenes =
  currentStory === "act3" ? act3Scenes :
  currentStory === "act2" ? act2Scenes :
  openingScenes;

const scene = scenes[index];
  sceneImages.classList.toggle("later-act",currentStory !== "opening");
backSceneButton.disabled = index === 0;
  if (!scene) return;

  sceneAct.textContent = scene.act;
  sceneNumber.textContent =
    "SCENE " + String(index + 1).padStart(2, "0");

  sceneTitle.textContent = scene.title;
  sceneSpeaker.textContent = scene.speaker;

  sceneImages.classList.add("fade-out");

  setTimeout(() => {
    sceneImage.classList.remove("visible");

    sceneImage.onload = () => {
      sceneImages.classList.remove("fade-out");

      requestAnimationFrame(() => {
        sceneImage.classList.add("visible");
      });
    };

    sceneImage.onerror = () => {
      sceneImages.classList.remove("fade-out");
    };

    sceneImage.src = scene.image;

    typeDialogue(scene.text);
  }, 450);
}

// ==================================
// ADVANCE STORY
// ==================================

function advanceStory() {
  if (!typingComplete) {
    revealDialogue();
    return;
  }

  const scenes =
  currentStory === "act3" ? act3Scenes :
  currentStory === "act2" ? act2Scenes :
  openingScenes;

  if (currentScene < scenes.length - 1) {
    currentScene++;
    showScene(currentScene);
  } else if (currentStory === "opening") {
    showActTransition(1);
  } else if (currentStory === "act2") {
    showActTransition(2);
  } else if (currentStory === "act3") {
  showActTransition(3);
}
}
// ==================================
// GO BACK ONE SCENE
// ==================================

function goBackStory() {
  if (currentScene > 0) {
    currentScene--;
    showScene(currentScene);
  }
}
// ==================================
// LAUNCH GAME
// ==================================

function launchAct(actNumber) {
  currentAdventure.currentAct = actNumber;
  currentAdventure.openingComplete = true;

  saveAdventure(currentAdventure);

  const gamePages = {
    1: "elf-farts.html",
    2: "reindeer-farts.html",
    3: "fart-racer.html"
  };

  const params = new URLSearchParams({
    story: "1",
    player: currentAdventure.playerName,
    session: currentAdventure.sessionID,
    act: actNumber
  });

  window.location.href =
    gamePages[actNumber] + "?" + params.toString();
}

function showActTransition(actNumber) {
  document.getElementById("story-scene").style.display = "none";
  document.getElementById("act-transition").style.display = "flex";

  const title = document.querySelector("#act-transition h1");
  const actLabel = document.querySelector(".transition-act");
  const mission = document.querySelector(".transition-mission");

if (actNumber === 1) {
  actLabel.textContent = "ACT 1";
  title.textContent = "THE ELF FART FACTORY";
  mission.textContent = "MISSION: SAVE CHRISTMAS PRODUCTION";
}

else if (actNumber === 2) {
  actLabel.textContent = "ACT 2";
  title.textContent = "REINDEER RESCUE";
  mission.textContent = "MISSION: BRING THE REINDEER HOME";
}

  else if (actNumber === 3) {
  actLabel.textContent = "ACT 3";
  title.textContent = "NORTH POLE FART-SLED RACE";
  mission.textContent = "MISSION: WIN THE FINAL RACE";
}
  
  document.querySelector(".transition-ready").textContent =
  "READY, " + currentAdventure.playerName.toUpperCase() + "?";
  document.getElementById("startActButton").onclick = () => {
    launchAct(actNumber);
  };
}

function showAct1Complete() {
  const result = JSON.parse(
    localStorage.getItem("xmasfam_act1_result") || "null"
  );

  if (!result || result.sessionID !== currentAdventure.sessionID) {
    errorMessage.textContent = "Act 1 results could not be found.";
    return;
  }

  // Update the saved adventure only once
  if (!currentAdventure.completedActs.includes(1)) {
    currentAdventure.completedActs.push(1);
    currentAdventure.scores.act1 = Number(result.score) || 0;

    if (!currentAdventure.achievements.includes("WORKSHOP SAVIOUR")) {
      currentAdventure.achievements.push("WORKSHOP SAVIOUR");
    }

    currentAdventure.totalScore =
      currentAdventure.scores.act1 +
      currentAdventure.scores.act2 +
      currentAdventure.scores.act3;

    currentAdventure.currentAct = 2;
    saveAdventure(currentAdventure);
  }

  nameEntry.hidden = true;
  savedGame.hidden = true;
  storyScene.hidden = true;

  document.getElementById("act-transition").style.display = "none";
  document.getElementById("act1-complete").style.display = "flex";

  document.getElementById("act1-player-message").textContent =
    currentAdventure.playerName + ", you saved Christmas production!";

  document.getElementById("act1-toys").textContent = result.toysBuilt;
  document.getElementById("act1-score").textContent = result.score;
}


// ==================================
// ACT 2 COMPLETION
// ==================================

function showAct2Complete() {
  const result = JSON.parse(
    localStorage.getItem("xmasfam_act2_result") || "null"
  );

  if (!result ||
      result.sessionID !== currentAdventure.sessionID ||
      result.won !== true ||
      result.reindeerRescued !== 9) {
    errorMessage.textContent = "Act 2 results could not be verified.";
    return;
  }

  // Update saved adventure only once
  if (!currentAdventure.completedActs.includes(2)) {
    currentAdventure.completedActs.push(2);

    currentAdventure.scores.act2 = Number(result.score) || 0;

    if (!currentAdventure.achievements.includes("FULL HERD")) {
      currentAdventure.achievements.push("FULL HERD");
    }

    currentAdventure.totalScore =
      currentAdventure.scores.act1 +
      currentAdventure.scores.act2 +
      currentAdventure.scores.act3;

    currentAdventure.currentAct = 3;

    saveAdventure(currentAdventure);
  }

  nameEntry.hidden = true;
  savedGame.hidden = true;
  storyScene.hidden = true;

  document.getElementById("act-transition").style.display = "none";
  document.getElementById("act1-complete").style.display = "none";
  document.getElementById("act2-complete").style.display = "flex";

  document.getElementById("act2-player-message").textContent =
    currentAdventure.playerName + ", you brought the whole herd home!";

  document.getElementById("act2-reindeer").textContent =
    result.reindeerRescued;

  document.getElementById("act2-mints").textContent =
    result.mintsCollected;

  document.getElementById("act2-time").textContent =
    result.runTime;

  document.getElementById("act2-score").textContent =
    result.score;
}

// ==================================
// ACT 3 FINAL COMPLETION
// ==================================
const finalEndingScenes = [
  {
    image: "images/act3-ending-01.png",
    title: "THE NORTH POLE IS SAVED!",
    text: "The final challenge is over! The workshop is running, the reindeer are ready, and the North Pole celebrates its newest hero!"
  },
  {
    image: "images/act3-ending-02.png",
    title: "A CHRISTMAS TO REMEMBER!",
    text: "Santa's sleigh takes to the skies. Gifts are delivered, bells are ringing, and Christmas magic fills the night. Thanks to you, Christmas is saved!"
  }
];

let finalEndingFrame = 0;

function showFinalEndingFrame(index) {
  finalEndingFrame = index;

  const frame = finalEndingScenes[index];

  document.getElementById("final-frame-number").textContent =
    "SCENE " + (index + 1) + " OF 2";

  document.getElementById("final-scene-image").src = frame.image;

  document.getElementById("final-scene-title").textContent =
    frame.title;

  document.getElementById("final-scene-text").textContent =
    frame.text;

  document.getElementById("final-back-button").disabled =
    index === 0;

  document.getElementById("final-next-button").textContent =
    index === 0 ? "NEXT SCENE ▶" : "ENDING COMPLETE";
}
const finalEndingScenes = [
  {
    image: "images/act3-ending-01.png",
    title: "THE NORTH POLE IS SAVED!",
    text: "The final challenge is over! The workshop is running, the reindeer are ready, and Christmas is back on track. The North Pole celebrates its newest hero!"
  },
  {
    image: "images/act3-ending-02.png",
    title: "A CHRISTMAS TO REMEMBER!",
    text: "Santa's sleigh takes to the skies. Gifts are delivered, the bells are ringing, and Christmas magic fills the night. Thanks to you, Christmas is saved!"
  }
];

let finalEndingFrame = 0;

function showFinalEndingFrame(index) {
  finalEndingFrame = index;

  const frame = finalEndingScenes[index];

  document.getElementById("final-frame-number").textContent =
    "SCENE " + (index + 1) + " OF 2";

  document.getElementById("final-scene-image").src = frame.image;
  document.getElementById("final-scene-title").textContent = frame.title;
  document.getElementById("final-scene-text").textContent = frame.text;

  document.getElementById("final-back-button").disabled = index === 0;

  document.getElementById("final-next-button").textContent =
    index === 0 ? "NEXT SCENE ▶" : "ENDING COMPLETE";
}
function showAct3Complete() {
  const result = JSON.parse(
    localStorage.getItem("xmasfam_act3_result") || "null"
  );

  if (!result ||
      result.sessionID !== currentAdventure.sessionID ||
      result.won !== true ||
      result.completed !== true) {
    errorMessage.textContent = "Act 3 results could not be verified.";
    return;
  }

 // Always refresh scores from the saved game results
currentAdventure.scores.act1 =
  Number(JSON.parse(localStorage.getItem("xmasfam_act1_result") || "{}").score) || 0;

currentAdventure.scores.act2 =
  Number(JSON.parse(localStorage.getItem("xmasfam_act2_result") || "{}").score) || 0;

currentAdventure.scores.act3 =
  Number(result.score) || 0;

// Recalculate total
currentAdventure.totalScore =
  currentAdventure.scores.act1 +
  currentAdventure.scores.act2 +
  currentAdventure.scores.act3;

if (!currentAdventure.completedActs.includes(3)) {
  currentAdventure.completedActs.push(3);
}

if (!currentAdventure.achievements.includes("NORTH POLE CHAMPION")) {
  currentAdventure.achievements.push("NORTH POLE CHAMPION");
}

currentAdventure.currentAct = 3;
currentAdventure.storyComplete = true;

saveAdventure(currentAdventure);

  nameEntry.hidden = true;
  savedGame.hidden = true;
  storyScene.hidden = true;

  document.getElementById("act-transition").style.display = "none";
  document.getElementById("act1-complete").style.display = "none";
  document.getElementById("act2-complete").style.display = "none";
  document.getElementById("act3-complete").style.display = "flex";

  document.getElementById("act3-player-message").textContent =
    currentAdventure.playerName + ", you saved Christmas!";

  document.getElementById("act3-racer").textContent =
    result.racer;

  document.getElementById("act3-place").textContent =
    result.place === 1 ? "1st Place" : "2nd Place";

  document.getElementById("act3-time").textContent =
    result.runTime;

  document.getElementById("act3-score").textContent =
    result.score;

  document.getElementById("final-act1-score").textContent =
    currentAdventure.scores.act1;

  document.getElementById("final-act2-score").textContent =
    currentAdventure.scores.act2;

  document.getElementById("final-act3-score").textContent =
    currentAdventure.scores.act3;

  document.getElementById("final-total-score").textContent =
    currentAdventure.totalScore;
  showFinalEndingFrame(0);
}

// ==================================
// CONTINUE SAVED ADVENTURE
// ==================================

function continueAdventure() {
  currentAdventure = getSave();

  if (!currentAdventure) {
    errorMessage.textContent = "No saved adventure found.";
    return;
  }

  if (!currentAdventure.openingComplete) {
    currentScene = 0;
    beginOpeningStory();
    return;
  }

  launchAct(currentAdventure.currentAct);
}

// ==================================
// REPLAY
// ==================================

function replayAdventure() {
  nameEntry.hidden = false;
  savedGame.hidden = true;
  storyScene.hidden = true;

  playerInput.value = "";
  playerInput.focus();
}

// ==================================
// INITIAL SCREEN
// ==================================


function loadStoryScreen() {
  currentAdventure = getSave();

  const params = new URLSearchParams(window.location.search);
  
  if (params.get("act3") === "complete") {
    if (currentAdventure &&
        params.get("session") === currentAdventure.sessionID) {
      showAct3Complete();
    } else {
      errorMessage.textContent =
        "Your saved adventure could not be found.";
    }
    return;
  }


  if (params.get("act2") === "complete") {
  if (currentAdventure &&
      params.get("session") === currentAdventure.sessionID) {
    showAct2Complete();
  } else {
    errorMessage.textContent = "Your saved adventure could not be found.";
  }
  return;
}
  if (params.get("act1") === "complete") {
    if (currentAdventure &&
        params.get("session") === currentAdventure.sessionID) {
      showAct1Complete();
    } else {
      errorMessage.textContent = "Your saved adventure could not be found.";
    }
    return;
  }

  if (currentAdventure && currentAdventure.playerName) {
    nameEntry.hidden = true;
    savedGame.hidden = false;

    savedMessage.textContent =
      "Welcome back, " + currentAdventure.playerName +
      "! Your adventure is waiting.";
  } else {
    nameEntry.hidden = false;
    savedGame.hidden = true;
  }
}


// ==================================
// BUTTONS
// ==================================

startButton.addEventListener("click", startAdventure);

continueButton.addEventListener("click", continueAdventure);

replayButton.addEventListener("click", replayAdventure);

nextSceneButton.addEventListener("click", advanceStory);

backSceneButton.addEventListener("click", goBackStory);

// Clicking the dialogue also advances it.
sceneText.addEventListener("click", advanceStory);
sceneImage.addEventListener("click", advanceStory);

playerInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    startAdventure();
  }
});

loadStoryScreen();
document.getElementById("continueAct2Button")
  .addEventListener("click", () => {
    currentStory = "act2";
    currentScene = 0;

    document.getElementById("act1-complete").style.display = "none";
    storyScene.hidden = false;
    storyScene.style.display = "block";

    showScene(currentScene);
  });
document.getElementById("continueAct3Button")
  .addEventListener("click", () => {
    currentStory = "act3";
    currentScene = 0;

    document.getElementById("act2-complete").style.display = "none";
    storyScene.hidden = false;
    storyScene.style.display = "block";

    showScene(currentScene);
  });
document.getElementById("final-back-button")
  .addEventListener("click", () => {
    if (finalEndingFrame > 0) {
      showFinalEndingFrame(finalEndingFrame - 1);
    }
  });

document.getElementById("final-next-button")
  .addEventListener("click", () => {
    if (finalEndingFrame < 1) {
      showFinalEndingFrame(finalEndingFrame + 1);
    }
  });
// FINAL ENDING NAVIGATION

document.getElementById("final-back-button")
  .addEventListener("click", () => {
    if (finalEndingFrame > 0) {
      showFinalEndingFrame(finalEndingFrame - 1);
    }
  });

document.getElementById("final-next-button")
  .addEventListener("click", () => {
    if (finalEndingFrame < finalEndingScenes.length - 1) {
      showFinalEndingFrame(finalEndingFrame + 1);
    }
  });

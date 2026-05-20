function getPlayerName() {
  return localStorage.getItem(LoveQuestConfig.playerNameKey) || "";
}

function savePlayerName(name) {
  const trimmed = (name || "").trim();
  if (trimmed) {
    localStorage.setItem(LoveQuestConfig.playerNameKey, trimmed);
  }
  return trimmed;
}

function promptPlayerName() {
  const existing = getPlayerName();
  const name = prompt("Your name ❤️", existing || "");
  if (name === null) return null;
  return savePlayerName(name);
}

function startBasicLevels() {
  if (!getPlayerName()) return;
  window.location.href = "levels.html";
}

function startAdvancedLevels() {
  const basicDone = parseInt(
    localStorage.getItem(LoveQuestConfig.basicProgressKey) || "0",
    10
  );

  if (basicDone < LoveQuestConfig.basicLevelCount) {
    const goAnyway = confirm(
      "Complete all basic levels first for the full journey ❤️\n\n" +
        "Open basic levels now?"
    );
    if (goAnyway) {
      window.location.href = "levels.html";
    }
    return;
  }

  if (!getPlayerName()) return;
  window.location.href = "advance-level.html";
}

function startGame() {
  startBasicLevels();
}

function resetProgress() {
  const sure = confirm(
    "Reset all progress? This cannot be undone."
  );
  if (!sure) return;

  localStorage.removeItem(LoveQuestConfig.basicProgressKey);
  localStorage.removeItem(LoveQuestConfig.advancedProgressKey);
  alert("Progress reset ❤️ Refresh the page.");
}

function formatAnswersForWhatsApp(levelData, collectedAnswers, playerName) {
  const lines = [
    "💖 *LoveQuest Answer* 💖",
    "",
    `👤 From: ${playerName || "Baby"}`,
    `📊 Level: ${levelData.level} — ${levelData.title}`,
    `🕐 ${new Date().toLocaleString("en-IN")}`,
    "",
    "───────────────"
  ];

  collectedAnswers.forEach((item, index) => {
    lines.push("");
    lines.push(`*Q${index + 1}:* ${item.question}`);

    if (item.type === "text") {
      lines.push(`*Answer:* ${item.value}`);
    } else if (item.type === "photo") {
      lines.push(`*Answer:* 📷 Photo — ${item.fileName}`);
    } else if (item.type === "video") {
      lines.push(`*Answer:* 🎬 Video — ${item.fileName}`);
    } else {
      lines.push(`*Answer:* 📎 File — ${item.fileName}`);
    }
  });

  lines.push("");
  lines.push("───────────────");
  lines.push("Sent with LoveQuest ❤️");

  return lines.join("\n");
}

function collectAnswersFromCard(card, questions) {
  const inputs = card.querySelectorAll("[data-question-index]");
  const collected = [];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const el = card.querySelector(`[data-question-index="${i}"]`);

    if (!el) {
      return { ok: false, error: `Missing field for question ${i + 1}` };
    }

    if (q.type === "text") {
      const value = el.value.trim();
      if (!value) {
        return { ok: false, error: `Please answer question ${i + 1} ❤️` };
      }
      collected.push({
        question: q.text,
        type: "text",
        value
      });
    } else {
      const file = el.files && el.files[0];
      if (!file) {
        return { ok: false, error: `Please upload for question ${i + 1} ❤️` };
      }

      const isVideo = file.type.startsWith("video/") || q.type === "video";
      const isPhoto = file.type.startsWith("image/") || q.type === "photo";

      if (q.type === "photo" && !isPhoto) {
        return { ok: false, error: `Question ${i + 1} needs a photo 📷` };
      }
      if (q.type === "video" && !isVideo) {
        return { ok: false, error: `Question ${i + 1} needs a video 🎬` };
      }

      collected.push({
        question: q.text,
        type: isVideo ? "video" : "photo",
        fileName: file.name,
        file,
        fileType: file.type
      });
    }
  }

  return { ok: true, answers: collected };
}

async function sendAnswersToWhatsApp(levelData, collectedAnswers, playerName) {
  if (typeof LoveQuestWhatsApp !== "undefined") {
    return LoveQuestWhatsApp.send(levelData, collectedAnswers, playerName);
  }

  const message = formatAnswersForWhatsApp(levelData, collectedAnswers, playerName);
  const phone = LoveQuestConfig.whatsappPhone;
  window.location.href =
    "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
  return { sent: true, method: "redirect" };
}

function renderLevels(containerId, levelsData, progressKey, totalLevels) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = "";

  levelsData.forEach((level, index) => {
    const card = document.createElement("div");
    card.className = index === 0 ? "level-card" : "level-card locked";
    card.id = `level-${level.level}`;

    let html = `
      <h2>🌸 Level ${level.level}</h2>
      <h3>${level.title}</h3>
    `;

    level.questions.forEach((q, i) => {
      html += `<div class="question"><p>${i + 1}. ${q.text}</p>`;

      if (q.type === "text") {
        html += `
          <textarea
            data-question-index="${i}"
            rows="3"
            placeholder="Write your answer ❤️"
          ></textarea>
        `;
      } else if (q.type === "photo") {
        html += `
          <input
            type="file"
            data-question-index="${i}"
            class="file-upload"
            accept="image/*"
          >
          <span class="hint">Upload a photo 📷</span>
        `;
      } else if (q.type === "video") {
        html += `
          <input
            type="file"
            data-question-index="${i}"
            class="file-upload"
            accept="video/*"
          >
          <span class="hint">Upload a video 🎬</span>
        `;
      } else {
        html += `
          <input
            type="file"
            data-question-index="${i}"
            class="file-upload"
            accept="image/*,video/*"
          >
          <span class="hint">Upload photo or video 📎</span>
        `;
      }

      html += `</div>`;
    });

    html += `
      <button
        type="button"
        class="submit-btn"
        data-level="${level.level}"
      >
        Submit & Send to WhatsApp 💕
      </button>
    `;

    card.innerHTML = html;
    container.appendChild(card);
  });

  container.querySelectorAll(".submit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const levelNum = parseInt(btn.getAttribute("data-level"), 10);
      completeLevel(levelNum, levelsData, progressKey, totalLevels);
    });
  });
}

function getModeFromProgressKey(progressKey) {
  return progressKey === LoveQuestConfig.advancedProgressKey
    ? "advanced"
    : "basic";
}

async function completeLevel(levelNum, levelsData, progressKey, totalLevels) {
  const levelData = levelsData.find((l) => l.level === levelNum);
  if (!levelData) return;

  const card = document.getElementById(`level-${levelNum}`);
  const playerName =
    localStorage.getItem(LoveQuestConfig.playerNameKey) || "Baby";
  const mode = getModeFromProgressKey(progressKey);

  const result = collectAnswersFromCard(card, levelData.questions);
  if (!result.ok) {
    alert(result.error);
    return;
  }

  const submitBtn = card.querySelector(".submit-btn");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving & sending... 💕";
  }

  const sendResult = await sendAnswersToWhatsApp(
    levelData,
    result.answers,
    playerName
  );

  if (submitBtn) {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit & Send to WhatsApp 💕";
  }

  if (!sendResult.sent) return;

  localStorage.setItem(progressKey, String(levelNum));

  const progressEl = document.getElementById("progress");
  if (progressEl) {
    progressEl.style.width = (levelNum / totalLevels) * 100 + "%";
  }

  let dbMsg = "";
  if (typeof LoveQuestAPI !== "undefined") {
    try {
      const dbResult = await LoveQuestAPI.saveSubmission(
        mode,
        levelData,
        result.answers,
        playerName
      );
      dbMsg = dbResult.localOnly
        ? " (saved on device — start XAMPP for MySQL)"
        : " (saved in database)";
    } catch (err) {
      dbMsg = " (backup saved on device)";
      console.warn("Database:", err.message);
    }
  }

  showToast(`Level ${levelNum} complete! Sent to +91 ${LoveQuestConfig.whatsappDisplay} ❤️${dbMsg}`);

  const nextLevel = document.getElementById(`level-${levelNum + 1}`);
  if (nextLevel) {
    nextLevel.classList.remove("locked");
    nextLevel.scrollIntoView({ behavior: "smooth" });
  }

  if (levelNum === totalLevels) {
    const reward = document.getElementById("reward");
    if (reward) reward.style.display = "block";
  }
}

function applyProgressLevel(saved, totalLevels) {
  if (!saved) return;

  for (let i = 1; i <= saved + 1; i++) {
    const lvl = document.getElementById(`level-${i}`);
    if (lvl) lvl.classList.remove("locked");
  }

  const progressEl = document.getElementById("progress");
  if (progressEl) {
    progressEl.style.width = (saved / totalLevels) * 100 + "%";
  }
}

function showToast(msg) {
  let t = document.getElementById("lq-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "lq-toast";
    t.className = "lq-toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 4500);
}

function loadSavedProgress(progressKey, totalLevels) {
  const localSaved = parseInt(localStorage.getItem(progressKey) || "0", 10);
  applyProgressLevel(localSaved, totalLevels);

  if (typeof LoveQuestAPI === "undefined" || !LoveQuestAPI.isEnabled()) return;

  const playerName = localStorage.getItem(LoveQuestConfig.playerNameKey);
  if (!playerName) return;

  const mode = getModeFromProgressKey(progressKey);

  LoveQuestAPI.loadProgress(mode, playerName).then((dbLevel) => {
    const best = Math.max(localSaved, dbLevel);
    if (best > localSaved) {
      localStorage.setItem(progressKey, String(best));
    }
    applyProgressLevel(best, totalLevels);

    if (best >= totalLevels) {
      const reward = document.getElementById("reward");
      if (reward) reward.style.display = "block";
    }
  });
}

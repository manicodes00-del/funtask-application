/**
 * LoveQuest API — PHP/JSP + MySQL + local backup
 */
const LoveQuestAPI = {
  getBaseUrl() {
    if (LoveQuestConfig.apiBase) return LoveQuestConfig.apiBase;
    if (window.location.protocol === "file:") return null;
    const path = window.location.pathname;
    const folder = path.substring(0, path.lastIndexOf("/") + 1);
    return window.location.origin + folder;
  },

  canUseServer() {
    return this.getBaseUrl() !== null;
  },

  getBackend() {
    return localStorage.getItem("lovequest_backend") || LoveQuestConfig.defaultBackend || "php";
  },

  setBackend(name) {
    if (name === "php" || name === "jsp") {
      localStorage.setItem("lovequest_backend", name);
    }
  },

  getEndpoints() {
    const base = this.getBaseUrl() || "";
    const backend = this.getBackend();

    if (backend === "jsp") {
      return {
        ping: base + "jsp/getProgress.jsp?player_name=_ping_&mode=basic",
        save: base + LoveQuestConfig.jsp.saveUrl,
        progress: base + LoveQuestConfig.jsp.progressUrl,
        exportXml: base + LoveQuestConfig.jsp.exportXmlUrl,
        init: base + "jsp/index.jsp"
      };
    }

    return {
      ping: base + "php/api/ping.php",
      save: base + LoveQuestConfig.php.saveUrl,
      progress: base + LoveQuestConfig.php.progressUrl,
      exportXml: base + LoveQuestConfig.php.exportXmlUrl,
      init: base + LoveQuestConfig.php.initUrl
    };
  },

  isEnabled() {
    return LoveQuestConfig.databaseEnabled !== false && this.canUseServer();
  },

  saveLocalBackup(mode, levelData, answers, playerName) {
    const key = "lovequest_backup_" + mode;
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    list.push({
      at: new Date().toISOString(),
      player: playerName,
      level: levelData.level,
      title: levelData.title,
      answers: answers.map((a) => ({
        question: a.question,
        type: a.type,
        value: a.value || null,
        fileName: a.fileName || null
      }))
    });
    localStorage.setItem(key, JSON.stringify(list));
  },

  async checkConnection() {
    if (!this.canUseServer()) {
      return {
        ok: false,
        reason: "file_protocol",
        message: "Open via XAMPP: http://localhost/.../index.html (not file://)"
      };
    }

    if (!this.isEnabled()) {
      return { ok: false, reason: "disabled" };
    }

    const urls = this.getEndpoints();
    const backend = this.getBackend();

    try {
      if (backend === "php") {
        const res = await fetch(urls.ping, { method: "GET" });
        const data = await res.json();
        return {
          ok: data.success === true,
          data,
          message: data.message || (data.success ? "Connected" : data.message)
        };
      }

      const res = await fetch(
        urls.progress + "?player_name=__ping__&mode=basic",
        { method: "GET" }
      );
      const text = await res.text();
      const data = JSON.parse(text);
      return { ok: data.success === true, data };
    } catch (e) {
      return { ok: false, reason: e.message, message: e.message };
    }
  },

  async saveSubmission(mode, levelData, collectedAnswers, playerName) {
    this.saveLocalBackup(mode, levelData, collectedAnswers, playerName);

    if (!this.isEnabled()) {
      return { success: true, skipped: true, localOnly: true };
    }

    const urls = this.getEndpoints();
    const formData = new FormData();

    formData.append("player_name", playerName);
    formData.append("mode", mode);
    formData.append("level", String(levelData.level));
    formData.append("level_title", levelData.title);

    collectedAnswers.forEach((item, index) => {
      formData.append("questions[]", item.question);
      formData.append("types[]", item.type);

      if (item.type === "text") {
        formData.append("text_answers[]", item.value);
      } else if (item.file) {
        formData.append("file_" + index, item.file, item.fileName);
      }
    });

    const res = await fetch(urls.save, { method: "POST", body: formData });
    const text = await res.text();
    let data;

    try {
      data = JSON.parse(text);
    } catch (e) {
      throw new Error("Server error. Start XAMPP and run php/init_db.php");
    }

    if (!data.success) {
      throw new Error(data.message || "Database save failed");
    }

    return data;
  },

  async loadProgress(mode, playerName) {
    if (!this.isEnabled() || !playerName) return 0;

    const urls = this.getEndpoints();

    try {
      const res = await fetch(
        urls.progress +
          "?player_name=" +
          encodeURIComponent(playerName) +
          "&mode=" +
          encodeURIComponent(mode)
      );
      const data = await res.json();
      if (data.success) return parseInt(data.current_level, 10) || 0;
    } catch (e) {
      console.warn("DB progress load failed:", e);
    }

    return 0;
  }
};

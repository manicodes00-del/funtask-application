/**
 * Reliable WhatsApp delivery to +91 9811093915
 * Uses clickable links (not blocked) + copy + mobile deep link
 */
const LoveQuestWhatsApp = {
  getPhone() {
    return LoveQuestConfig.whatsappPhone || "919811093915";
  },

  getDisplay() {
    return LoveQuestConfig.whatsappDisplay || "9811093915";
  },

  buildUrls(message) {
    const phone = this.getPhone();
    const text = encodeURIComponent(message);
    return {
      waMe: `https://wa.me/${phone}?text=${text}`,
      api: `https://api.whatsapp.com/send?phone=${phone}&text=${text}`,
      app: `whatsapp://send?phone=${phone}&text=${text}`
    };
  },

  isMobile() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  },

  copyMessage(message) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(message);
    }
    const ta = document.createElement("textarea");
    ta.value = message;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    return Promise.resolve();
  },

  removeModal() {
    const el = document.getElementById("wa-modal");
    if (el) el.remove();
  },

  showSendModal(message, onDone) {
    this.removeModal();
    const urls = this.buildUrls(message);
    const display = this.getDisplay();

    const modal = document.createElement("div");
    modal.id = "wa-modal";
    modal.className = "wa-modal";
    modal.innerHTML = `
      <div class="wa-modal-box">
        <button type="button" class="wa-close" aria-label="Close">&times;</button>
        <h3>💕 Send to WhatsApp</h3>
        <p class="wa-number">+91 ${display}</p>
        <p class="wa-hint">Tap the green button below. WhatsApp will open with your answers ready to send.</p>
        <a href="${urls.waMe}" target="_blank" rel="noopener" class="wa-btn-primary" id="waOpenBtn">
          Open WhatsApp & Send ❤️
        </a>
        <a href="${urls.api}" target="_blank" rel="noopener" class="wa-btn-alt">
          Alternative link
        </a>
        <button type="button" class="wa-btn-copy">Copy message text</button>
        <p class="wa-note">📷 Photos/videos: attach in WhatsApp using the 📎 clip after the text opens.</p>
        <button type="button" class="wa-btn-done">I sent it — Continue ✓</button>
      </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = "hidden";

    const close = () => {
      this.removeModal();
      document.body.style.overflow = "";
      if (onDone) onDone(true);
    };

    modal.querySelector(".wa-close").onclick = close;
    modal.querySelector(".wa-btn-done").onclick = close;
    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });

    modal.querySelector(".wa-btn-copy").onclick = async () => {
      await this.copyMessage(message);
      const btn = modal.querySelector(".wa-btn-copy");
      btn.textContent = "Copied! ✓";
      setTimeout(() => { btn.textContent = "Copy message text"; }, 2000);
    };

    if (this.isMobile()) {
      const primary = modal.querySelector("#waOpenBtn");
      primary.addEventListener("click", (e) => {
        e.preventDefault();
        window.location.href = urls.app;
        setTimeout(() => { window.location.href = urls.waMe; }, 800);
      });
    }
  },

  async send(levelData, collectedAnswers, playerName) {
    const message = formatAnswersForWhatsApp(levelData, collectedAnswers, playerName);

    if (navigator.share) {
      const mediaFiles = collectedAnswers.filter((a) => a.file).map((a) => a.file);
      if (mediaFiles.length > 0) {
        try {
          const shareData = {
            title: `LoveQuest Level ${levelData.level}`,
            text: message,
            files: mediaFiles
          };
          if (!navigator.canShare || navigator.canShare(shareData)) {
            await navigator.share(shareData);
            return { sent: true, method: "share" };
          }
        } catch (err) {
          if (err.name === "AbortError") {
            return { sent: false, method: "cancelled" };
          }
        }
      }
    }

    return new Promise((resolve) => {
      this.showSendModal(message, () => resolve({ sent: true, method: "modal" }));
    });
  }
};

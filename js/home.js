(function () {
  const nameInput = document.getElementById("nameInput");
  const saved = localStorage.getItem(LoveQuestConfig.playerNameKey);
  if (saved && nameInput) nameInput.value = saved;

  function saveName() {
    const n = (nameInput?.value || "").trim();
    if (n) localStorage.setItem(LoveQuestConfig.playerNameKey, n);
    return n;
  }

  document.getElementById("btnStart")?.addEventListener("click", () => {
    if (!saveName()) {
      nameInput?.focus();
      nameInput?.classList.add("shake");
      setTimeout(() => nameInput?.classList.remove("shake"), 500);
      return;
    }
    startGame();
  });

  document.getElementById("btnAdvanced")?.addEventListener("click", () => {
    if (!saveName()) {
      nameInput?.focus();
      return;
    }
    startAdvancedLevels();
  });

  nameInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("btnStart")?.click();
  });

  document.querySelector(".tag")?.addEventListener("click", (e) => {
    spawnHeart(e.clientX, e.clientY);
  });

  document.addEventListener("click", (e) => {
    if (e.target.closest(".card") || e.target.closest("button") || e.target.closest("input")) return;
    spawnHeart(e.clientX, e.clientY);
  });

  function spawnHeart(x, y) {
    const el = document.createElement("span");
    el.className = "pop-heart";
    el.textContent = ["❤️", "💕", "💖", "💘"][Math.floor(Math.random() * 4)];
    const dx = (Math.random() - 0.5) * 80;
    const dy = -60 - Math.random() * 40;
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.setProperty("--dx", dx + "px");
    el.style.setProperty("--dy", dy + "px");
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }

  const card = document.getElementById("mainCard");
  if (card) {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(600px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  }

  const canvas = document.getElementById("heartsCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener("resize", resize);

  for (let i = 0; i < 18; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      s: 14 + Math.random() * 16,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.2 - Math.random() * 0.5,
      emoji: ["❤️", "💕", "✨"][Math.floor(Math.random() * 3)]
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      ctx.globalAlpha = 0.35;
      ctx.font = p.s + "px serif";
      ctx.fillText(p.emoji, p.x, p.y);
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -30) p.y = canvas.height + 20;
      if (p.x < -30) p.x = canvas.width;
      if (p.x > canvas.width + 30) p.x = 0;
    });
    requestAnimationFrame(draw);
  }

  draw();
})();

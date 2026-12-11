/* ==========================================================================
   Pardus ETAP Arayüz Tanıtımı - İnteraktif Simülatör ve Sayfa Kontrolleri
   ========================================================================== */

(() => {
  "use strict";

  // --- Tema Yönetimi ---
  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("etap-theme");

  if (savedTheme === "light" || savedTheme === "dark") {
    root.setAttribute("data-theme", savedTheme);
  }

  themeToggle?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("etap-theme", next);
  });

  // --- Mobil Menü ---
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const mobileNav = document.getElementById("mobileNav");

  mobileMenuBtn?.addEventListener("click", () => {
    const isHidden = mobileNav.hasAttribute("hidden");
    if (isHidden) {
      mobileNav.removeAttribute("hidden");
      mobileMenuBtn.setAttribute("aria-expanded", "true");
    } else {
      mobileNav.setAttribute("hidden", "");
      mobileMenuBtn.setAttribute("aria-expanded", "false");
    }
  });

  mobileNav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileNav.setAttribute("hidden", "");
      mobileMenuBtn?.setAttribute("aria-expanded", "false");
    });
  });

  // --- Öğretmen Rehberi Sekmeleri ---
  const tabButtons = document.querySelectorAll(".guide-tabs .tab-btn");
  const tabContents = document.querySelectorAll(".guide-panel .tab-content");

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = `tab-${btn.dataset.tab}`;

      tabButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });

      tabContents.forEach((panel) => {
        const match = panel.id === targetId;
        panel.classList.toggle("active", match);
        if (match) {
          panel.removeAttribute("hidden");
        } else {
          panel.setAttribute("hidden", "");
        }
      });
    });
  });

  // --- ETAP Simülatörü Elemanları ---
  const board = document.getElementById("etapBoard");
  const desktop = document.getElementById("etapDesktop");
  const etaButtons = document.querySelectorAll(".eta-btn");
  const menuPopup = document.getElementById("etaMenuPopup");
  const penToolbar = document.getElementById("penToolbar");
  const etaCanvas = document.getElementById("etaCanvas");
  const etaKeyboard = document.getElementById("etaKeyboard");
  const curtainOverlay = document.getElementById("curtainOverlay");
  const curtainHandle = document.getElementById("curtainHandle");
  const blackoutOverlay = document.getElementById("blackoutOverlay");
  const lockOverlay = document.getElementById("lockOverlay");

  const workspace1 = document.getElementById("workspace1");
  const workspace2 = document.getElementById("workspace2");
  const workspaceBadge = document.getElementById("workspaceBadge");
  const activeAppLabel = document.getElementById("activeAppLabel");
  const simNoteInput = document.getElementById("simNoteInput");
  const simClock = document.getElementById("simClock");

  // Simülatör Saat Güncelleme
  function updateClock() {
    if (!simClock) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    simClock.textContent = `${hh}:${mm}`;
  }
  updateClock();
  setInterval(updateClock, 30000);

  // Durum Değişkenleri
  let currentWorkspace = 1;
  let penActive = false;
  let penColor = "#F59E0B";
  let penMode = "pen"; // pen | highlighter | eraser
  let isDrawing = false;
  let lastPoint = null;
  let curtainPercent = 48;

  function setButtonActive(toolName, isActive) {
    const btn = document.querySelector(`.eta-btn[data-tool="${toolName}"]`);
    if (btn) btn.classList.toggle("active", isActive);
  }

  function closeMenu() {
    menuPopup?.setAttribute("hidden", "");
    setButtonActive("menu", false);
  }

  // --- Canvas Kurulumu ve Çizim Mantığı ---
  const ctx = etaCanvas?.getContext("2d");

  function resizeCanvas() {
    if (!etaCanvas || !desktop) return;
    const rect = desktop.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Mevcut çizimi koru
    let snapshot = null;
    if (etaCanvas.width > 0 && etaCanvas.height > 0) {
      snapshot = etaCanvas.toDataURL();
    }

    etaCanvas.width = Math.floor(rect.width);
    etaCanvas.height = Math.floor(rect.height);

    if (snapshot) {
      const img = new Image();
      img.onload = () => ctx?.drawImage(img, 0, 0, etaCanvas.width, etaCanvas.height);
      img.src = snapshot;
    }
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function getCanvasPoint(e) {
    const rect = etaCanvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * etaCanvas.width,
      y: ((e.clientY - rect.top) / rect.height) * etaCanvas.height,
    };
  }

  function startDraw(e) {
    if (!penActive || !ctx) return;
    isDrawing = true;
    lastPoint = getCanvasPoint(e);
    etaCanvas.setPointerCapture?.(e.pointerId);
  }

  function drawMove(e) {
    if (!isDrawing || !penActive || !ctx || !lastPoint) return;
    const pt = getCanvasPoint(e);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (penMode === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = 22;
      ctx.strokeStyle = "rgba(0,0,0,1)";
    } else if (penMode === "highlighter") {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 18;
      ctx.strokeStyle = penColor;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = penColor;
    }

    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPoint = pt;
  }

  function endDraw(e) {
    if (!isDrawing) return;
    isDrawing = false;
    lastPoint = null;
    etaCanvas?.releasePointerCapture?.(e.pointerId);
  }

  etaCanvas?.addEventListener("pointerdown", startDraw);
  etaCanvas?.addEventListener("pointermove", drawMove);
  etaCanvas?.addEventListener("pointerup", endDraw);
  etaCanvas?.addEventListener("pointercancel", endDraw);

  // Kalem Renk ve Mod Kontrolleri
  document.querySelectorAll(".color-swatch").forEach((swatch) => {
    swatch.addEventListener("click", () => {
      document.querySelectorAll(".color-swatch").forEach((s) => s.classList.remove("active"));
      swatch.classList.add("active");
      penColor = swatch.dataset.color || "#F59E0B";
      if (penMode === "eraser") {
        setPenMode("pen");
      }
    });
  });

  function setPenMode(mode) {
    penMode = mode;
    document.querySelectorAll(".pen-mode-btn[data-mode]").forEach((b) => {
      b.classList.toggle("active", b.dataset.mode === mode);
    });
  }

  document.querySelectorAll(".pen-mode-btn[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => setPenMode(btn.dataset.mode));
  });

  document.getElementById("toggleWhiteboardBg")?.addEventListener("click", (e) => {
    const active = etaCanvas?.classList.toggle("whiteboard-bg");
    e.currentTarget.classList.toggle("active", Boolean(active));
  });

  document.getElementById("clearCanvasBtn")?.addEventListener("click", () => {
    if (ctx && etaCanvas) {
      ctx.clearRect(0, 0, etaCanvas.width, etaCanvas.height);
    }
  });

  function togglePen(forceState) {
    penActive = typeof forceState === "boolean" ? forceState : !penActive;
    setButtonActive("pen", penActive);
    etaCanvas?.classList.toggle("drawing-active", penActive);
    if (penActive) {
      resizeCanvas();
      penToolbar?.removeAttribute("hidden");
      closeMenu();
    } else {
      penToolbar?.setAttribute("hidden", "");
    }
  }

  // --- ETA Sanal Klavye (Türkçe Q) ---
  const kbLayout = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "Ğ", "Ü"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ş", "İ"],
    ["Z", "X", "C", "V", "B", "N", "M", "Ö", "Ç", "Sil"],
    ["Boşluk", "Enter"],
  ];

  function buildKeyboard() {
    const kbRows = document.getElementById("kbRows");
    if (!kbRows) return;
    kbRows.innerHTML = "";

    kbLayout.forEach((row) => {
      const rowEl = document.createElement("div");
      rowEl.className = "kb-row";

      row.forEach((key) => {
        const keyBtn = document.createElement("button");
        keyBtn.type = "button";
        keyBtn.className = "kb-key";
        keyBtn.textContent = key;

        if (key === "Boşluk") keyBtn.classList.add("wide");
        if (key === "Sil" || key === "Enter") keyBtn.classList.add("fn");

        keyBtn.addEventListener("click", () => handleKeyPress(key));
        rowEl.appendChild(keyBtn);
      });

      kbRows.appendChild(rowEl);
    });
  }

  function handleKeyPress(key) {
    if (!simNoteInput) return;
    if (key === "Sil") {
      simNoteInput.value = simNoteInput.value.slice(0, -1);
    } else if (key === "Boşluk") {
      simNoteInput.value += " ";
    } else if (key === "Enter") {
      toggleKeyboard(false);
    } else {
      simNoteInput.value += key.toLocaleLowerCase("tr-TR");
    }
  }

  function toggleKeyboard(forceState) {
    if (!etaKeyboard) return;
    const shouldShow = typeof forceState === "boolean" ? forceState : etaKeyboard.hasAttribute("hidden");
    if (shouldShow) {
      etaKeyboard.removeAttribute("hidden");
      setButtonActive("keyboard", true);
      closeMenu();
    } else {
      etaKeyboard.setAttribute("hidden", "");
      setButtonActive("keyboard", false);
    }
  }

  buildKeyboard();

  simNoteInput?.addEventListener("click", () => toggleKeyboard(true));
  document.getElementById("openKbFromInput")?.addEventListener("click", () => toggleKeyboard(true));
  document.getElementById("kbCloseBtn")?.addEventListener("click", () => toggleKeyboard(false));
  document.getElementById("kbClearInput")?.addEventListener("click", () => {
    if (simNoteInput) simNoteInput.value = "";
  });

  // --- Kısmi Perde Kontrolü ---
  function updateCurtainHeight(percent) {
    curtainPercent = Math.max(15, Math.min(92, percent));
    if (curtainOverlay) {
      curtainOverlay.style.height = `${curtainPercent}%`;
    }
  }

  function toggleCurtain(forceState) {
    if (!curtainOverlay) return;
    const shouldShow = typeof forceState === "boolean" ? forceState : curtainOverlay.hasAttribute("hidden");
    if (shouldShow) {
      updateCurtainHeight(curtainPercent);
      curtainOverlay.removeAttribute("hidden");
      setButtonActive("curtain", true);
      closeMenu();
    } else {
      curtainOverlay.setAttribute("hidden", "");
      setButtonActive("curtain", false);
    }
  }

  document.getElementById("curtainUpBtn")?.addEventListener("click", () => updateCurtainHeight(curtainPercent - 12));
  document.getElementById("curtainDownBtn")?.addEventListener("click", () => updateCurtainHeight(curtainPercent + 12));
  document.getElementById("curtainCloseBtn")?.addEventListener("click", () => toggleCurtain(false));

  let draggingCurtain = false;
  curtainHandle?.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    draggingCurtain = true;
    curtainHandle.setPointerCapture?.(e.pointerId);
  });

  window.addEventListener("pointermove", (e) => {
    if (!draggingCurtain || !desktop) return;
    const rect = desktop.getBoundingClientRect();
    const pct = ((e.clientY - rect.top) / rect.height) * 100;
    updateCurtainHeight(pct);
  });

  window.addEventListener("pointerup", () => {
    draggingCurtain = false;
  });

  // --- ETA Panel Ana Düğme İşleyicisi ---
  setButtonActive("menu", false);

  etaButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const tool = btn.dataset.tool;

      if (tool === "menu") {
        const open = menuPopup?.hasAttribute("hidden");
        if (open) {
          menuPopup?.removeAttribute("hidden");
          setButtonActive("menu", true);
        } else {
          closeMenu();
        }
      } else if (tool === "pen") {
        togglePen();
      } else if (tool === "keyboard") {
        toggleKeyboard();
      } else if (tool === "curtain") {
        toggleCurtain();
      } else if (tool === "blackout") {
        blackoutOverlay?.removeAttribute("hidden");
        closeMenu();
      } else if (tool === "workspace") {
        currentWorkspace = currentWorkspace === 1 ? 2 : 1;
        workspace1?.classList.toggle("hidden", currentWorkspace !== 1);
        workspace2?.classList.toggle("hidden", currentWorkspace !== 2);
        if (workspaceBadge) workspaceBadge.textContent = `Tahta ${currentWorkspace}`;
        if (activeAppLabel) {
          activeAppLabel.textContent =
            currentWorkspace === 1 ? "Masaüstü 1 • Ders Sunumu" : "Masaüstü 2 • Beyaz Tahta";
        }
        closeMenu();
      } else if (tool === "lock") {
        lockOverlay?.removeAttribute("hidden");
        closeMenu();
      }
    });
  });

  // ETA Menü Uygulama Seçimi
  document.querySelectorAll(".eta-app-item").forEach((item) => {
    item.addEventListener("click", () => {
      const appName = item.dataset.launch;
      if (activeAppLabel && appName) {
        activeAppLabel.textContent = `Masaüstü ${currentWorkspace} • ${appName}`;
      }
      closeMenu();
    });
  });

  // Karartma ve Kilit Çıkışı
  document.getElementById("exitBlackoutBtn")?.addEventListener("click", () => {
    blackoutOverlay?.setAttribute("hidden", "");
  });

  document.getElementById("unlockBoardBtn")?.addEventListener("click", () => {
    lockOverlay?.setAttribute("hidden", "");
  });

  // Panel Yönü ve Sıfırlama
  document.getElementById("togglePanelSideBtn")?.addEventListener("click", () => {
    if (!board) return;
    const current = board.getAttribute("data-panel-side");
    board.setAttribute("data-panel-side", current === "left" ? "right" : "left");
  });

  document.getElementById("resetSimBtn")?.addEventListener("click", () => {
    closeMenu();
    togglePen(false);
    toggleKeyboard(false);
    toggleCurtain(false);
    blackoutOverlay?.setAttribute("hidden", "");
    lockOverlay?.setAttribute("hidden", "");
    etaCanvas?.classList.remove("whiteboard-bg");
    document.getElementById("toggleWhiteboardBg")?.classList.remove("active");
    if (ctx && etaCanvas) ctx.clearRect(0, 0, etaCanvas.width, etaCanvas.height);

    currentWorkspace = 1;
    workspace1?.classList.remove("hidden");
    workspace2?.classList.add("hidden");
    if (workspaceBadge) workspaceBadge.textContent = "Tahta 1";
    if (activeAppLabel) activeAppLabel.textContent = "Masaüstü 1 • Ders Sunumu";
    if (simNoteInput) simNoteInput.value = "Ders Notu: ";
  });
})();

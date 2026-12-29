const desktop = document.getElementById("desktop");
const clockEl = document.getElementById("clock");

let topZ = 10;

function focusWindow(win) {
  if (!win) return;
  topZ += 1;
  win.style.zIndex = topZ;
}

function openApp(appName) {
  const win = document.getElementById(`win-${appName}`);
  if (!win) return;
  win.classList.remove("hidden");
  focusWindow(win);
}

// Open windows from desktop icons
document.querySelectorAll("[data-app]").forEach((btn) => {
  btn.addEventListener("click", () => openApp(btn.dataset.app));
});

// Close windows with the X button
document.querySelectorAll("[data-close]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const win = document.getElementById(btn.dataset.close);
    if (win) win.classList.add("hidden");
  });
});

// Focus stacking + drag windows by their title bar
document.querySelectorAll(".window").forEach((win) => {
  win.addEventListener("mousedown", () => focusWindow(win));

  const bar = win.querySelector(".title-bar");
  if (!bar) return;

  bar.addEventListener("mousedown", (e) => {
    if (e.target.closest("[data-close]")) return;
    focusWindow(win);

    const rect = win.getBoundingClientRect();
    const deskRect = desktop.getBoundingClientRect();
    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;

    function onMove(ev) {
      let nextLeft = ev.clientX - deskRect.left - offsetX;
      let nextTop = ev.clientY - deskRect.top - offsetY;

      const maxLeft = Math.max(0, desktop.clientWidth - win.offsetWidth);
      const maxTop = Math.max(0, desktop.clientHeight - win.offsetHeight);

      nextLeft = Math.min(Math.max(0, nextLeft), maxLeft);
      nextTop = Math.min(Math.max(0, nextTop), maxTop);

      win.style.left = `${nextLeft}px`;
      win.style.top = `${nextTop}px`;
    }

    function onUp() {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
    }

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  });
});

// Live taskbar clock
function updateClock() {
  if (!clockEl) return;
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}
updateClock();
setInterval(updateClock, 1000);

// Notes (localStorage autosave)
const notesArea = document.getElementById("notes-area");
const NOTES_KEY = "winteros_notes_v1";

if (notesArea) {
  notesArea.value = localStorage.getItem(NOTES_KEY) || "";
  notesArea.addEventListener("input", () => {
    localStorage.setItem(NOTES_KEY, notesArea.value);
  });
}

// Theme switching
document.querySelectorAll("[data-theme]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const theme = btn.dataset.theme;
    document.body.classList.toggle("theme-midnight", theme === "midnight");
  });
});


// Calculator
// Calculator
const calcDisplay = document.getElementById("calc-display");

document.querySelectorAll(".calc-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!calcDisplay) return;
    const val = btn.dataset.val;

    if (val === "C") {
      calcDisplay.value = "";
    } else if (val === "DEL") {
      calcDisplay.value = calcDisplay.value.slice(0, -1);
    } else if (val === "=") {
      const expr = calcDisplay.value.trim();
      if (!/^[0-9+\-*/().\s]+$/.test(expr)) {
        calcDisplay.value = "Error";
        return;
      }
      try {
        const result = Function(`"use strict"; return (${expr})`)();
        calcDisplay.value = Number.isFinite(result) ? String(result) : "Error";
      } catch {
        calcDisplay.value = "Error";
      }
    } else {
      calcDisplay.value += val;
    }
  });
});
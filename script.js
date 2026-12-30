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


// TerminalFS (persisted in localStorage)
const termOutput = document.getElementById("term-output");
const termInput = document.getElementById("term-input");
const FS_KEY = "winteros_fs_v1";

const DEFAULT_FS = {
  "readme.txt": "Welcome to WinterOS v1.0. Type 'help' to see commands.",
  "notes.txt": "Drafting literature review + prepping for boards.",
  "todo.txt": "Finish TerminalFS, verify Calc.exe, push final build.",
};

function loadFS() {
  try {
    const saved = JSON.parse(localStorage.getItem(FS_KEY));
    return saved && typeof saved === "object" ? saved : { ...DEFAULT_FS };
  } catch {
    return { ...DEFAULT_FS };
  }
}

function saveFS(fs) {
  localStorage.setItem(FS_KEY, JSON.stringify(fs));
}

let virtualFS = loadFS();

function printTerm(text, cls = "") {
  if (!termOutput) return;
  const p = document.createElement("p");
  if (cls) p.className = cls;
  p.textContent = text;
  termOutput.appendChild(p);
  termOutput.scrollTop = termOutput.scrollHeight;
}

function runCommand(rawCmd) {
  const cmd = rawCmd.trim();
  if (!cmd) return;

  printTerm(`winter@os:~$ ${cmd}`, "term-cmd");
  const [name, ...args] = cmd.split(/\s+/);
  const lower = name.toLowerCase();

  if (lower === "help") {
    printTerm(
      "commands: help, clear, date, ls, cat <file>, touch <file>, rm <file>, theme <winter|midnight>, resetfs"
    );
  } else if (lower === "clear") {
    if (termOutput) termOutput.innerHTML = "";
  } else if (lower === "date") {
    printTerm(new Date().toString());
  } else if (lower === "ls") {
    const files = Object.keys(virtualFS);
    printTerm(files.length ? files.join("  ") : "(empty)");
  } else if (lower === "cat") {
    const file = args[0];
    if (!file) return printTerm("usage: cat <filename>");
    if (!(file in virtualFS)) return printTerm(`cat: ${file}: No such file`);
    printTerm(virtualFS[file]);
  } else if (lower === "touch") {
    const file = args[0];
    if (!file) return printTerm("usage: touch <filename>");
    if (!(file in virtualFS)) {
      virtualFS[file] = args.slice(1).join(" ") || "";
      saveFS(virtualFS);
    }
    printTerm(`created ${file}`);
  } else if (lower === "rm") {
    const file = args[0];
    if (!file) return printTerm("usage: rm <filename>");
    if (!(file in virtualFS)) return printTerm(`rm: ${file}: No such file`);
    delete virtualFS[file];
    saveFS(virtualFS);
    printTerm(`removed ${file}`);
  } else if (lower === "theme") {
    const mode = (args[0] || "").toLowerCase();
    if (mode === "midnight") {
      document.body.classList.add("theme-midnight");
      printTerm("theme -> midnight");
    } else if (mode === "winter") {
      document.body.classList.remove("theme-midnight");
      printTerm("theme -> winter");
    } else {
      printTerm("usage: theme <winter|midnight>");
    }
  } else if (lower === "resetfs") {
    virtualFS = { ...DEFAULT_FS };
    saveFS(virtualFS);
    printTerm("filesystem reset to defaults");
  } else {
    printTerm(`command not found: ${name}`);
  }
}

if (termInput) {
  printTerm("WinterOS TerminalFS ready. Type 'help'.");
  termInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const val = termInput.value;
      termInput.value = "";
      runCommand(val);
    }
  });
}
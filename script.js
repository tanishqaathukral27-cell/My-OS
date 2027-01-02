const desktop = document.getElementById("desktop");
const clockEl = document.getElementById("clock");

let topZ = 10;

const MPA_ROUTES = {
  mp3: "mp3.html",
  music: "mp3.html",
  youtube: "youtube/youtube.html",
};

function focusWindow(win) {
  if (!win) return;
  topZ += 1;
  win.style.zIndex = topZ;
}

function openApp(appName) {
  const key = (appName || "").trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(MPA_ROUTES, key)) {
    window.location.href = MPA_ROUTES[key];
    return;
  }

  const win = document.getElementById(`win-${appName}`);
  if (!win) return;
  win.classList.remove("hidden");
  focusWindow(win);
}

// Open windows / MPA apps from desktop icons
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

// IndexedDB photo store
const DB_NAME = "winteros_gallery_db";
const STORE_NAME = "photos";

function openPhotoDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function savePhoto(dataUrl, label = "photo") {
  const db = await openPhotoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).add({ dataUrl, label, createdAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllPhotos() {
  const db = await openPhotoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result || []).reverse());
    req.onerror = () => reject(req.error);
  });
}

async function deletePhoto(id) {
  const db = await openPhotoDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Camera App
const camVideo = document.getElementById("cam-video");
const camCanvas = document.getElementById("cam-canvas");
const camFilter = document.getElementById("cam-filter");
const camSnapBtn = document.getElementById("cam-snap");
const camStopBtn = document.getElementById("cam-stop");
const camStatus = document.getElementById("cam-status");
let camStream = null;

function setCamStatus(msg) {
  if (camStatus) camStatus.textContent = msg;
}

async function startCamera() {
  if (camStream || !camVideo) return;
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    camVideo.srcObject = camStream;
    setCamStatus("Camera live.");
  } catch (err) {
    setCamStatus(`Camera unavailable: ${err.message}`);
  }
}

function stopCamera() {
  if (!camStream) return;
  camStream.getTracks().forEach((t) => t.stop());
  camStream = null;
  if (camVideo) camVideo.srcObject = null;
  setCamStatus("Camera stopped.");
}

document.querySelectorAll('[data-app="camera"]').forEach((btn) => {
  btn.addEventListener("click", startCamera);
});
document.querySelectorAll('[data-close="win-camera"]').forEach((btn) => {
  btn.addEventListener("click", stopCamera);
});
if (camStopBtn) camStopBtn.addEventListener("click", stopCamera);

if (camFilter && camVideo) {
  camFilter.addEventListener("change", () => {
    camVideo.style.filter = camFilter.value;
  });
}

if (camSnapBtn && camVideo && camCanvas) {
  camSnapBtn.addEventListener("click", async () => {
    if (!camStream || !camVideo.videoWidth) return;
    camCanvas.width = camVideo.videoWidth;
    camCanvas.height = camVideo.videoHeight;
    const ctx = camCanvas.getContext("2d");
    ctx.filter = camFilter ? camFilter.value : "none";
    ctx.drawImage(camVideo, 0, 0, camCanvas.width, camCanvas.height);

    const dataUrl = camCanvas.toDataURL("image/png");
    await savePhoto(dataUrl, "capture");
    setCamStatus("Saved to Gallery.");
    renderGallery();
  });
}

const galleryGrid = document.getElementById("gallery-grid");
const galleryCount = document.getElementById("gallery-count");
const galleryRefresh = document.getElementById("gallery-refresh");

async function renderGallery() {
  if (!galleryGrid) return;
  const photos = await getAllPhotos();
  if (galleryCount) {
    galleryCount.textContent = `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`;
  }
  galleryGrid.innerHTML = "";

  photos.forEach((photo) => {
    const card = document.createElement("div");
    card.className = "gallery-card";

    const img = document.createElement("img");
    img.src = photo.dataUrl;
    img.alt = photo.label || "Saved photo";

    const actions = document.createElement("div");
    actions.className = "gallery-card-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      loadImageIntoEditor(photo.dataUrl);
      openApp("editor");
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", async () => {
      await deletePhoto(photo.id);
      renderGallery();
    });

    actions.append(editBtn, delBtn);
    card.append(img, actions);
    galleryGrid.appendChild(card);
  });
}

document.querySelectorAll('[data-app="gallery"]').forEach((btn) => {
  btn.addEventListener("click", renderGallery);
});
if (galleryRefresh) galleryRefresh.addEventListener("click", renderGallery);

// Image Editor App
const edCanvas = document.getElementById("ed-canvas");
const edPreset = document.getElementById("ed-preset");
const edBright = document.getElementById("ed-bright");
const edContrast = document.getElementById("ed-contrast");
const edSat = document.getElementById("ed-sat");
const edRotBtn = document.getElementById("ed-rot");
const edFlipBtn = document.getElementById("ed-flip");
const edResetBtn = document.getElementById("ed-reset");
const edSaveBtn = document.getElementById("ed-save");
const edDlBtn = document.getElementById("ed-dl");

let sourceImg = null;
let editorState = { rotation: 0, flipX: false };

function buildFilterString() {
  const b = edBright ? Number(edBright.value) : 100;
  const c = edContrast ? Number(edContrast.value) : 100;
  const s = edSat ? Number(edSat.value) : 100;
  const preset = edPreset ? edPreset.value : "none";

  const parts = [`brightness(${b}%)`, `contrast(${c}%)`, `saturate(${s}%)`];
  if (preset === "caramel") parts.push("sepia(0.75) contrast(1.1)");
  if (preset === "noir") parts.push("grayscale(1) contrast(1.2)");
  if (preset === "wine") parts.push("hue-rotate(-25deg) saturate(1.35)");
  return parts.join(" ");
}

function renderEditor() {
  if (!edCanvas || !sourceImg) return;
  const ctx = edCanvas.getContext("2d");
  const swap = editorState.rotation % 180 !== 0;
  const baseW = sourceImg.naturalWidth || sourceImg.width;
  const baseH = sourceImg.naturalHeight || sourceImg.height;

  edCanvas.width = swap ? baseH : baseW;
  edCanvas.height = swap ? baseW : baseH;

  ctx.save();
  ctx.filter = buildFilterString();
  ctx.translate(edCanvas.width / 2, edCanvas.height / 2);
  ctx.rotate((editorState.rotation * Math.PI) / 180);
  ctx.scale(editorState.flipX ? -1 : 1, 1);
  ctx.drawImage(sourceImg, -baseW / 2, -baseH / 2, baseW, baseH);
  ctx.restore();
}

function loadImageIntoEditor(dataUrl) {
  const img = new Image();
  img.onload = () => {
    sourceImg = img;
    editorState = { rotation: 0, flipX: false };
    if (edPreset) edPreset.value = "none";
    if (edBright) edBright.value = 100;
    if (edContrast) edContrast.value = 100;
    if (edSat) edSat.value = 100;
    renderEditor();
  };
  img.src = dataUrl;
}

[edPreset, edBright, edContrast, edSat].forEach((el) => {
  if (el) el.addEventListener("input", renderEditor);
});

if (edRotBtn) {
  edRotBtn.addEventListener("click", () => {
    editorState.rotation = (editorState.rotation + 90) % 360;
    renderEditor();
  });
}
if (edFlipBtn) {
  edFlipBtn.addEventListener("click", () => {
    editorState.flipX = !editorState.flipX;
    renderEditor();
  });
}
if (edResetBtn) {
  edResetBtn.addEventListener("click", () => {
    editorState = { rotation: 0, flipX: false };
    if (edPreset) edPreset.value = "none";
    if (edBright) edBright.value = 100;
    if (edContrast) edContrast.value = 100;
    if (edSat) edSat.value = 100;
    renderEditor();
  });
}
if (edSaveBtn && edCanvas) {
  edSaveBtn.addEventListener("click", async () => {
    if (!sourceImg) return;
    await savePhoto(edCanvas.toDataURL("image/png"), "edited");
    renderGallery();
    openApp("gallery");
  });
}
if (edDlBtn && edCanvas) {
  edDlBtn.addEventListener("click", () => {
    if (!sourceImg) return;
    const a = document.createElement("a");
    a.href = edCanvas.toDataURL("image/png");
    a.download = `winteros-edit-${Date.now()}.png`;
    a.click();
  });
}

renderGallery();
// Weather window (Open-Meteo, JS-driven icon)
const weatherInput = document.getElementById("weather-city");
const weatherBtn = document.getElementById("citysearch");
const weatherStatus = document.getElementById("weather-status");
const weatherIcon = document.querySelector("#win-weather .weather-icon");
const weatherTemp = document.querySelector("#win-weather .temp");
const weatherCity = document.querySelector("#win-weather .city");
const weatherHumidity = document.querySelector("#win-weather .humidity");

function iconFromCode(code) {
  if (code === 0) return "☀️";
  if (code <= 2) return "🌤️";
  if (code === 3) return "☁️";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 51 && code <= 67) return "🌧️";
  if (code >= 71 && code <= 77) return "❄️";
  if (code >= 80 && code <= 82) return "🌦️";
  if (code >= 95) return "⛈️";
  return "🌡️";
}

async function fetchWeather(cityName) {
  const query = (cityName || "").trim();
  if (!query || !weatherStatus) return;

  weatherStatus.textContent = "Loading...";
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1`
    );
    const geo = await geoRes.json();
    const place = geo.results?.[0];
    if (!place) {
      weatherStatus.textContent = "City not found.";
      return;
    }

    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code`
    );
    const wx = await wxRes.json();
    const cur = wx.current;

    if (weatherIcon) weatherIcon.textContent = iconFromCode(cur.weather_code);
    if (weatherTemp) weatherTemp.textContent = `${Math.round(cur.temperature_2m)}℃`;
    if (weatherCity) weatherCity.textContent = place.name;
    if (weatherHumidity) weatherHumidity.textContent = `${cur.relative_humidity_2m}%`;
    weatherStatus.textContent = "Updated.";
  } catch (err) {
    weatherStatus.textContent = `Error: ${err.message}`;
  }
}

weatherBtn?.addEventListener("click", () => fetchWeather(weatherInput?.value));
weatherInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") fetchWeather(weatherInput.value);
});

// To do list
const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const todoList = document.getElementById("todo-list");

const TODO_KEY = "winteros_todo_v1";

function saveTodos() {
  localStorage.setItem(TODO_KEY, JSON.stringify(todos));
}

function loadTodos() {
  try {
    const saved = JSON.parse(localStorage.getItem(TODO_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

let todos = loadTodos();

todoForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = (todoInput?.value || "").trim();
  if (!text) return;

  todos.push({
    id: Date.now(),
    text,
    done: false,
  });

  todoInput.value = "";
  todoInput.focus();
  saveTodos();
  renderTodos();
});

function renderTodos() {
  if (!todoList) return;
  todoList.innerHTML = "";

  todos.forEach((todo) => {
    const li = document.createElement("li");
    li.className = todo.done ? "todo-item done" : "todo-item";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = todo.done;
    cb.addEventListener("change", () => {
      todo.done = cb.checked;
      saveTodos();
      renderTodos();
    });

    const span = document.createElement("span");
    span.textContent = todo.text;

    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Delete";
    del.addEventListener("click", () => {
      todos = todos.filter((t) => t.id !== todo.id);
      saveTodos();
      renderTodos();
    });

    li.append(cb, span, del);
    todoList.appendChild(li);
  });
}

renderTodos();



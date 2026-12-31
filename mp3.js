const closeBtn = document.querySelector(".close-corner");

const songs = [
  { title: "Legion", src: "music/songs/1.mp3" },
  { title: "Trap", src: "music/songs/2.mp3" },
  { title: "They mad", src: "music/songs/3.mp3" },
  { title: "Rich the kid", src: "music/songs/4.mp3" },
  { title: "Destiny", src: "music/songs/5.mp3" },
  { title: "The safety dance", src: "music/songs/6.mp3" }
];

let songIndex = 0;
const audioElement = new Audio(songs[songIndex].src);
const masterPlay = document.getElementById("masterplay");
const forwardBtn = document.getElementById("forward");
const backwardBtn = document.getElementById("backward");
const rangeBar = document.getElementById("range");
const songItems = Array.from(document.querySelectorAll(".songItem"));

function syncPlayIcons() {
  const isPlaying = !audioElement.paused;
  if (masterPlay) {
    masterPlay.alt = isPlaying ? "pause" : "play";
  }
  songItems.forEach((item, idx) => {
    const icon = item.querySelector(".iconplay");
    if (icon) {
      icon.alt = isPlaying && idx === songIndex ? "pause" : "play";
    }
  });
}

function playSong(index, restart = false) {
  if (index !== songIndex) {
    songIndex = (index + songs.length) % songs.length;
    audioElement.src = songs[songIndex].src;
    audioElement.currentTime = 0;
  } else if (restart) {
    audioElement.currentTime = 0;
  }

  audioElement.play().catch((err) => console.error("Playback failed:", err));
  syncPlayIcons();
}

closeBtn?.addEventListener("click", (event) => {
  event.preventDefault();
  audioElement.pause();
  audioElement.currentTime = 0;
  window.location.href = closeBtn.getAttribute("href");
});

masterPlay?.addEventListener("click", () => {
  if (audioElement.paused) {
    playSong(songIndex);
  } else {
    audioElement.pause();
    syncPlayIcons();
  }
});

forwardBtn?.addEventListener("click", () => {
  playSong(songIndex + 1, true);
});

backwardBtn?.addEventListener("click", () => {
  playSong(songIndex - 1, true);
});

songItems.forEach((item, idx) => {
  const handleSelect = (event) => {
    event.stopPropagation();
    if (idx === songIndex && !audioElement.paused) {
      audioElement.pause();
      syncPlayIcons();
    } else {
      playSong(idx, idx === songIndex);
    }
  };

  item.addEventListener("click", handleSelect);
  item.querySelector(".iconplay")?.addEventListener("click", handleSelect);
});

audioElement.addEventListener("timeupdate", () => {
  if (!Number.isFinite(audioElement.duration) || audioElement.duration === 0 || !rangeBar) return;
  rangeBar.value = (audioElement.currentTime / audioElement.duration) * 100;
});

audioElement.addEventListener("ended", () => {
  playSong(songIndex + 1, true);
});

rangeBar?.addEventListener("input", () => {
  if (!Number.isFinite(audioElement.duration) || audioElement.duration === 0) return;
  audioElement.currentTime = (Number(rangeBar.value) / 100) * audioElement.duration;
});
"use strict";

// Accessible tabs: mouse, touch, and the standard arrow/Home/End keyboard controls.
document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  const activate = (tab, focus = false) => {
    tabs.forEach((other) => {
      const selected = other === tab;
      other.setAttribute("aria-selected", String(selected));
      other.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(other.getAttribute("aria-controls"));
      panel.hidden = !selected;
      if (!selected) panel.querySelectorAll("video").forEach((video) => video.pause());
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (event) => {
      let next;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(tabs[next], true);
    });
  });
});

const previews = Array.from(document.querySelectorAll(".teaser-clip"));
const playback = document.getElementById("teaser-playback");
let explicitlyPaused = false;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const updatePlayback = () => {
  const playing = previews.some((video) => !video.paused);
  playback.setAttribute("aria-pressed", String(playing));
  playback.querySelector(".playback-icon").textContent = playing ? "Ⅱ" : "▶";
  playback.querySelector(".playback-label").textContent = playing ? "Pause previews" : "Play previews";
};
previews.forEach((video) => {
  video.addEventListener("play", updatePlayback);
  video.addEventListener("pause", updatePlayback);
});
playback.addEventListener("click", async () => {
  if (previews.some((video) => !video.paused)) {
    explicitlyPaused = true;
    previews.forEach((video) => video.pause());
  } else {
    explicitlyPaused = false;
    await Promise.allSettled(previews.map((video) => video.play()));
  }
  updatePlayback();
});

// Previews remain silent. Respect reduced motion, data saving, and explicit pauses.
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target: video, isIntersecting }) => {
      if (!isIntersecting) video.pause();
      else if (!reducedMotion.matches && !navigator.connection?.saveData && !explicitlyPaused) {
        video.play().catch(() => { /* The native controls remain available. */ });
      }
    });
  }, { threshold: 0.3 });
  previews.forEach((video) => observer.observe(video));
}

// Keep audio/video attention on the selected demonstration.
const demonstrations = Array.from(document.querySelectorAll(".demo-card video"));
demonstrations.forEach((video) => {
  video.addEventListener("play", () => {
    demonstrations.forEach((other) => { if (other !== video) other.pause(); });
  });
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) document.querySelectorAll("video").forEach((video) => video.pause());
});

const dialog = document.getElementById("figure-dialog");
if (typeof dialog.showModal === "function") {
  document.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      const original = document.getElementById(button.dataset.zoom);
      const enlarged = dialog.querySelector("img");
      enlarged.src = original.src;
      enlarged.alt = original.alt;
      dialog.showModal();
      document.body.classList.add("dialog-open");
    });
  });
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => document.body.classList.remove("dialog-open"));
}

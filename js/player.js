/* Beat Vault Afrika - shared audio player.
   One <audio> element + a fixed mini player. Any element with
   data-play="<beat-id>" starts that beat. */
window.BV = window.BV || {};

(function (BV) {
  var audio = null;
  var bar = null;
  var current = null;
  var seeking = false;

  function ensureAudio() {
    if (audio) return audio;
    audio = new Audio();
    audio.preload = "metadata";
    audio.addEventListener("timeupdate", paint);
    audio.addEventListener("loadedmetadata", paint);
    audio.addEventListener("ended", function () {
      paint();
      syncButtons();
    });
    audio.addEventListener("play", syncButtons);
    audio.addEventListener("pause", syncButtons);
    return audio;
  }

  function ensureBar() {
    if (bar) return bar;

    bar = document.createElement("div");
    bar.className = "player-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Beat preview player");
    bar.innerHTML =
      '<div class="player-cover c1" data-role="cover"></div>' +
      '<div class="player-meta">' +
      '<strong data-role="title">-</strong>' +
      '<span data-role="artist">-</span>' +
      "</div>" +
      '<button class="player-btn" data-role="toggle" aria-label="Play or pause">&#9654;</button>' +
      '<div class="player-progress" data-role="progress" role="slider" aria-label="Seek" tabindex="0">' +
      "<span data-role=\"fill\"></span>" +
      "</div>" +
      '<span class="player-time" data-role="time">0:00</span>' +
      '<button class="player-close" data-role="close" aria-label="Close player">&times;</button>';

    document.body.appendChild(bar);
    document.body.classList.add("has-player");

    bar.querySelector('[data-role="toggle"]').addEventListener("click", function () {
      if (!audio) return;
      if (audio.paused) audio.play().catch(function () {});
      else audio.pause();
    });

    bar.querySelector('[data-role="close"]').addEventListener("click", function () {
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
      current = null;
      bar.classList.remove("active");
      document.body.classList.remove("has-player");
      syncButtons();
    });

    var progress = bar.querySelector('[data-role="progress"]');
    progress.addEventListener("click", function (event) {
      if (!audio || !audio.duration) return;
      var rect = progress.getBoundingClientRect();
      var ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      audio.currentTime = ratio * audio.duration;
      paint();
    });
    progress.addEventListener("keydown", function (event) {
      if (!audio || !audio.duration) return;
      if (event.key === "ArrowRight") audio.currentTime = Math.min(audio.duration, audio.currentTime + 5);
      if (event.key === "ArrowLeft") audio.currentTime = Math.max(0, audio.currentTime - 5);
    });

    return bar;
  }

  function time(seconds) {
    if (!isFinite(seconds) || seconds < 0) seconds = 0;
    var m = Math.floor(seconds / 60);
    var s = Math.floor(seconds % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function paint() {
    if (!bar || !audio) return;
    var fill = bar.querySelector('[data-role="fill"]');
    var timeEl = bar.querySelector('[data-role="time"]');
    var toggle = bar.querySelector('[data-role="toggle"]');
    var duration = audio.duration || 0;
    var ratio = duration ? (audio.currentTime / duration) * 100 : 0;
    fill.style.width = ratio + "%";
    timeEl.textContent = time(audio.currentTime) + " / " + time(duration);
    toggle.innerHTML = audio.paused ? "&#9654;" : "&#10074;&#10074;";
  }

  function syncButtons() {
    var playing = audio && !audio.paused ? current : null;
    var nodes = document.querySelectorAll("[data-play]");
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var isPlaying = node.getAttribute("data-play") === playing;
      node.classList.toggle("is-playing", isPlaying);
      node.setAttribute("aria-pressed", isPlaying ? "true" : "false");
      if (node.dataset.rest == null) node.dataset.rest = node.textContent.trim();
      var rest = node.dataset.rest;
      if (rest === "Preview") {
        node.textContent = isPlaying ? "Pause" : "Preview";
      } else if (rest === "\u25B6 Play Demo") {
        node.textContent = isPlaying ? "\u275A\u275A Pause" : rest;
      } else if (rest === "\u25B6") {
        node.textContent = isPlaying ? "\u275A\u275A" : rest;
      }
    }
  }

  function play(beat) {
    if (!beat || !beat.audio) return;
    ensureBar();
    var el = ensureAudio();

    if (current === beat.id) {
      if (el.paused) el.play().catch(function () {});
      else el.pause();
      return;
    }

    current = beat.id;
    el.src = beat.audio;
    bar.classList.add("active");
    bar.querySelector('[data-role="title"]').textContent = beat.title;
    bar.querySelector('[data-role="artist"]').textContent = beat.producer + " \u2022 " + beat.genre;
    bar.querySelector('[data-role="cover"]').className = "player-cover " + (beat.cover || "c1");
    el.play().catch(function () {
      bar.querySelector('[data-role="artist"]').textContent = "Preview unavailable";
    });
    paint();
    syncButtons();
  }

  BV.player = {
    play: play,
    current: function () { return current; },
    stop: function () {
      if (audio) audio.pause();
    }
  };

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest ? event.target.closest("[data-play]") : null;
    if (!trigger) return;
    var beat = BV.catalog.byId(trigger.getAttribute("data-play"));
    if (!beat) return;
    event.preventDefault();
    play(beat);
  });
})(window.BV);

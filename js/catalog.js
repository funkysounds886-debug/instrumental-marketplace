/* Beat Vault Afrika - catalog loader
   Loads data/beats.json once and exposes small helpers. */
window.BV = window.BV || {};

(function (BV) {
  var state = { beats: [], producers: [], byId: {}, ready: null };

  function load() {
    if (state.ready) return state.ready;

    state.ready = fetch("data/beats.json", { cache: "no-cache" })
      .then(function (res) {
        if (!res.ok) throw new Error("Could not load beat catalog (" + res.status + ")");
        return res.json();
      })
      .then(function (data) {
        state.beats = Array.isArray(data.beats) ? data.beats : [];
        state.producers = Array.isArray(data.producers) ? data.producers : [];
        state.byId = {};
        state.beats.forEach(function (beat) {
          state.byId[beat.id] = beat;
        });
        return state.beats;
      })
      .catch(function (err) {
        console.error(err);
        state.beats = [];
        return [];
      });

    return state.ready;
  }

  function money(value) {
    var n = Number(value) || 0;
    return "$" + (n % 1 === 0 ? n.toFixed(0) : n.toFixed(2));
  }

  function param(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initials(name) {
    return String(name || "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (part) { return part[0].toUpperCase(); })
      .join("");
  }

  BV.catalog = {
    load: load,
    all: function () { return state.beats.slice(); },
    producers: function () { return state.producers.slice(); },
    byId: function (id) { return state.byId[id] || null; },
    byGenre: function (genre) {
      if (!genre || genre === "All") return state.beats.slice();
      return state.beats.filter(function (b) {
        return b.genre.toLowerCase() === String(genre).toLowerCase();
      });
    },
    money: money,
    param: param,
    esc: esc,
    initials: initials
  };
})(window.BV);

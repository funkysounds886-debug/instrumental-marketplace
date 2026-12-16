/* Beat Vault Afrika - page wiring.
   Every page sets <body data-page="home|beat|checkout|upload|dashboard">. */
window.BV = window.BV || {};

(function (BV) {
  var esc = BV.catalog.esc;
  var money = BV.catalog.money;

  /* ---------------- shared UI ---------------- */

  function toast(message, type) {
    var wrap = document.querySelector(".toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "toast-wrap";
      document.body.appendChild(wrap);
    }
    var node = document.createElement("div");
    node.className = "toast" + (type ? " " + type : "");
    node.textContent = message;
    wrap.appendChild(node);
    setTimeout(function () {
      node.style.opacity = "0";
      node.style.transition = "opacity .25s ease";
      setTimeout(function () { node.remove(); }, 260);
    }, 4200);
  }

  BV.toast = toast;

  function wireNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".main-nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (event) {
      if (event.target.tagName === "A") nav.classList.remove("open");
    });
  }

  function wireLogin() {
    var login = document.querySelector('[data-action="login"]');
    if (!login) return;
    login.addEventListener("click", function (event) {
      event.preventDefault();
      if (BV.backend && BV.backend.enabled) {
        var email = window.prompt("Enter your email for a magic sign-in link:");
        if (!email || !email.trim()) return;
        BV.backend.signInWithEmail(email.trim()).then(function () {
          toast("Check " + email.trim() + " for your sign-in link.", "success");
        }).catch(function () {
          toast("Could not send the sign-in email. Please try again.", "error");
        });
      } else {
        toast("Accounts arrive with the free Supabase backend - not connected yet.");
      }
    });
  }

  function wireFollows() {
    var buttons = document.querySelectorAll("[data-follow]");
    for (var i = 0; i < buttons.length; i++) {
      (function (button) {
        var slug = button.getAttribute("data-follow");
        if (!slug) return;
        var sync = function () {
          var following = BV.store.isFollowing(slug);
          button.textContent = following ? "Following" : (button.getAttribute("data-follow-label") || "Follow");
          button.classList.toggle("active", following);
        };
        sync();
        button.addEventListener("click", function (event) {
          event.preventDefault();
          var following = BV.store.toggleFollow(slug);
          sync();
          toast(following ? "Following " + slug.replace(/-/g, " ") : "Unfollowed " + slug.replace(/-/g, " "), "success");
        });
      })(buttons[i]);
    }
  }

  /* ---------------- home ---------------- */

  function beatRow(beat) {
    return (
      '<article class="beat-row">' +
      '<div class="beat-row-cover ' + esc(beat.cover) + '">' +
      '<button class="play-overlay" data-play="' + esc(beat.id) + '" aria-label="Play ' + esc(beat.title) + '">&#9654;</button>' +
      "</div>" +
      '<div class="beat-row-info"><strong>' + esc(beat.title) + "</strong><span>" + esc(beat.producer) + "</span></div>" +
      '<div class="beat-row-meta"><span>' + esc(beat.bpm) + " BPM</span><span>" + esc(beat.duration) + "</span></div>" +
      '<div class="beat-row-actions">' +
      '<button class="preview-btn" data-play="' + esc(beat.id) + '">Preview</button>' +
      '<a href="beat-detail.html?id=' + encodeURIComponent(beat.id) + '" class="primary-btn small">' + money(beat.price) + "</a>" +
      "</div>" +
      "</article>"
    );
  }

  function trendRow(beat) {
    return (
      '<li class="trend-item-hover">' +
      '<div class="trend-cover ' + esc(beat.cover) + '"></div>' +
      '<div class="trend-copy"><strong>' + esc(beat.title) + "</strong><span>" + esc(beat.producer) + "</span></div>" +
      '<button class="play-dot" data-play="' + esc(beat.id) + '" aria-label="Play ' + esc(beat.title) + '">&#9654;</button>' +
      "</li>"
    );
  }

  function featureCard(beat) {
    return (
      '<article class="large-feature">' +
      '<div class="feature-cover ' + esc(beat.cover) + '"></div>' +
      '<div class="feature-overlay"></div>' +
      '<div class="feature-meta"><div>' +
      '<div class="music-label">' + esc(beat.featureLabel || "FEATURED") + "</div>" +
      "<h4>" + esc(beat.title) + "</h4></div>" +
      '<button class="play-btn-large" data-play="' + esc(beat.id) + '" aria-label="Play ' + esc(beat.title) + '">&#9654;</button>' +
      "</div></article>"
    );
  }

  function renderNowPlaying(beat) {
    var card = document.querySelector(".now-playing-card");
    if (!card || !beat) return;
    var title = card.querySelector("h2");
    var artist = card.querySelector(".now-playing-top span");
    var play = card.querySelector(".play-btn");
    var details = card.querySelectorAll(".now-playing-actions a");
    if (title) title.textContent = beat.title;
    if (artist) artist.textContent = beat.producer;
    if (play) play.setAttribute("data-play", beat.id);
    if (details[0]) details[0].href = "beat-detail.html?id=" + encodeURIComponent(beat.id);
    if (details[1]) {
      details[1].href = "beat-detail.html?id=" + encodeURIComponent(beat.id);
      details[1].textContent = money(beat.price) + " License";
    }
  }

  function initHome(beats) {
    var trending = beats.filter(function (b) { return b.trending; });
    var featured = beats.filter(function (b) { return b.featureLabel; }).slice(0, 2);

    renderNowPlaying(beats[0]);

    var featureStack = document.getElementById("featureStack");
    if (featureStack && featured.length) {
      featureStack.innerHTML = featured.map(featureCard).join("");
    }

    var trendingList = document.getElementById("trendingList");
    if (trendingList) {
      trendingList.innerHTML = trending.slice(0, 4).map(trendRow).join("");
    }

    var list = document.getElementById("beatList");
    function paint(genre) {
      if (!list) return;
      var rows = BV.catalog.byGenre(genre);
      list.innerHTML = rows.length
        ? rows.map(beatRow).join("")
        : '<div class="empty-state">No beats in this genre yet. Check back soon.</div>';
    }
    paint("All");

    var chips = document.querySelectorAll(".chip[data-genre]");
    for (var i = 0; i < chips.length; i++) {
      (function (chip) {
        chip.addEventListener("click", function () {
          for (var j = 0; j < chips.length; j++) chips[j].classList.remove("active");
          chip.classList.add("active");
          paint(chip.getAttribute("data-genre"));
        });
      })(chips[i]);
    }
  }

  /* ---------------- beat detail ---------------- */

  function initBeat() {
    var beat = BV.catalog.byId(BV.catalog.param("id")) || BV.catalog.all()[0];
    if (!beat) return;

    document.title = beat.title + " | Beat Vault Afrika";
    var h1 = document.querySelector(".detail-copy h1");
    var artist = document.querySelector(".artist-name");
    var description = document.querySelector(".beat-description");
    var label = document.querySelector(".detail-copy .music-label");
    var art = document.querySelector(".detail-art");
    var play = document.querySelector(".detail-actions .play-btn-large");
    var buy = document.querySelector(".detail-actions .primary-btn");
    var stats = document.querySelectorAll(".detail-stats strong");

    if (h1) h1.textContent = beat.title;
    if (artist) artist.textContent = "by " + beat.producerName;
    if (description) description.textContent = beat.description;
    if (label) {
      label.textContent = beat.genre.toUpperCase() + " \u2022 " + beat.bpm + " BPM \u2022 Licensed by " + beat.producer;
    }
    if (art) art.className = "detail-art " + beat.cover;
    if (play) play.setAttribute("data-play", beat.id);
    if (buy) buy.href = "checkout.html?id=" + encodeURIComponent(beat.id) + "&license=unlimited";
    if (stats[0]) stats[0].textContent = beat.duration;
    if (stats[1]) stats[1].textContent = beat.bpm;
    if (stats[2]) stats[2].textContent = beat.plays;

    var cards = document.querySelectorAll(".license-card");
    if (cards[0]) cards[0].querySelector("a").href = beat.audio;
    if (cards[0]) cards[0].querySelector("a").setAttribute("download", "");
    if (cards[1]) cards[1].querySelector("a").href = "checkout.html?id=" + encodeURIComponent(beat.id) + "&license=unlimited";
    if (cards[2]) cards[2].querySelector("a").href = "checkout.html?id=" + encodeURIComponent(beat.id) + "&license=bundle";

    var metaTitle = document.querySelector(".meta-panel h3");
    var profileName = document.querySelector(".profile-box strong");
    var profileBio = document.querySelector(".profile-box p");
    var avatar = document.querySelector(".producer-avatar.medium");
    if (metaTitle) metaTitle.textContent = beat.producerName;
    if (profileName) profileName.textContent = beat.producerName;
    if (profileBio) profileBio.textContent = beat.genre + " \u2022 " + beat.bpm + " BPM";
    if (avatar) avatar.textContent = BV.catalog.initials(beat.producerName);

    var follow = document.querySelector(".meta-panel .follow-btn");
    if (follow) follow.setAttribute("data-follow", beat.producerSlug);
  }

  /* ---------------- checkout ---------------- */

  var LICENSES = {
    unlimited: { name: "Unlimited", price: 8 },
    bundle: { name: "Bundle (5 beats)", price: 30 }
  };

  function initCheckout() {
    var beat = BV.catalog.byId(BV.catalog.param("id")) || BV.catalog.all()[0];
    var key = BV.catalog.param("license") || "unlimited";
    var license = LICENSES[key] || LICENSES.unlimited;
    var price = license.price;
    var fee = Math.round(price * 0.05 * 100) / 100;
    var total = price + fee;
    var payout = Math.round(price * 0.95 * 100) / 100;

    if (!beat) {
      toast("Could not load the beat for checkout.", "error");
      return;
    }

    var orderItem = document.querySelector(".order-item");
    if (orderItem) {
      orderItem.querySelector(".mini-cover").className = "mini-cover " + beat.cover;
      orderItem.querySelector("strong").textContent = beat.title;
      orderItem.querySelector("span").textContent = beat.producerName;
    }

    var rows = document.querySelectorAll(".order-meta > div");
    if (rows[0]) rows[0].querySelector("strong").textContent = license.name;
    if (rows[1]) rows[1].querySelector("strong").textContent = money(price);
    if (rows[2]) rows[2].querySelector("strong").textContent = money(fee);
    if (rows[3]) rows[3].querySelector("strong").textContent = money(total);

    var support = document.querySelector(".support-note strong");
    if (support) support.textContent = Math.round((payout / price) * 100) + "% goes to " + beat.producerName;

    var form = document.querySelector(".checkout-form");
    var button = document.querySelector(".order-panel .primary-btn");
    var page = document.querySelector(".checkout-page");
    var back = document.querySelector(".order-panel .ghost-btn");

    if (button) button.textContent = "Complete Purchase \u2022 " + money(total);
    if (back) back.href = "beat-detail.html?id=" + encodeURIComponent(beat.id);

    if (!form) return;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (button && button.disabled) return; /* already purchased - Enter key etc. */
      var name = form.querySelector('[name="full-name"]');
      var email = form.querySelector('[name="email"]');
      var project = form.querySelector('[name="project"]');
      var country = form.querySelector('[name="country"]');
      var payment = form.querySelector('[name="payment"]');

      var bad = null;
      [name, email, project, country, payment].forEach(function (field) {
        if (!field) return;
        field.classList.remove("field-error");
        if (!String(field.value).trim()) bad = bad || field;
      });
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        email.classList.add("field-error");
        bad = bad || email;
      }
      if (bad) {
        bad.classList.add("field-error");
        bad.focus();
        toast("Please complete the highlighted field.", "error");
        return;
      }

      var order = {
        id: BV.store.uid("order"),
        beatId: beat.id,
        title: beat.title,
        producer: beat.producerName,
        producerSlug: beat.producerSlug,
        genre: beat.genre,
        license: license.name,
        price: price,
        fee: fee,
        total: total,
        producerPayout: payout,
        buyer: String(name.value).trim(),
        email: String(email.value).trim(),
        project: String(project.value).trim(),
        country: country.value,
        payment: payment.value,
        status: "paid",
        createdAt: new Date().toISOString()
      };
      BV.store.addOrder(order);
      if (BV.backend && BV.backend.saveOrder) BV.backend.saveOrder(order);

      var receipt = document.createElement("div");
      receipt.className = "success-panel";
      receipt.innerHTML =
        "<h3>Order complete (demo)</h3>" +
        "<p>Reference <strong>" + esc(order.id) + "</strong></p>" +
        "<p>" + esc(order.license) + " license for <strong>" + esc(order.title) + "</strong> by " + esc(order.producer) + ".</p>" +
        "<p>Paid <strong>" + money(order.total) + "</strong> \u2022 producer receives " + money(order.producerPayout) + " (95%).</p>" +
        '<p class="form-note">No money was charged. Connect a payment provider (Paystack or Stripe) to take real payments.</p>' +
        '<a class="primary-btn full" href="producer-dashboard.html">View in dashboard</a>' +
        '<a class="ghost-btn full" href="index.html" style="margin-top:10px">Back to beats</a>';
      page.appendChild(receipt);
      button.disabled = true;
      button.textContent = "Purchased";
      toast("Order saved. Thank you!", "success");
      receipt.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  /* ---------------- upload ---------------- */

  function initUpload() {
    var form = document.querySelector(".upload-panel");
    if (!form) return;
    var page = document.querySelector(".page-shell");

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var fields = {
        title: form.querySelector('[name="title"]'),
        producer: form.querySelector('[name="producer"]'),
        genre: form.querySelector('[name="genre"]'),
        bpm: form.querySelector('[name="bpm"]'),
        description: form.querySelector('[name="description"]'),
        file: form.querySelector('[name="file"]'),
        license: form.querySelector('[name="license"]')
      };

      var bad = null;
      Object.keys(fields).forEach(function (key) {
        var field = fields[key];
        if (!field) return;
        field.classList.remove("field-error");
        if (key === "description") return;
        if (key === "file") {
          if (!field.files || !field.files.length) bad = bad || field;
          return;
        }
        if (!String(field.value).trim()) bad = bad || field;
      });
      if (fields.bpm && fields.bpm.value && (Number(fields.bpm.value) < 40 || Number(fields.bpm.value) > 300)) {
        fields.bpm.classList.add("field-error");
        bad = bad || fields.bpm;
      }
      if (bad) {
        bad.classList.add("field-error");
        bad.focus();
        toast("Please complete the highlighted field.", "error");
        return;
      }

      var file = fields.file.files[0];
      var upload = {
        id: BV.store.uid("beat"),
        title: fields.title.value.trim(),
        producer: fields.producer.value.trim(),
        genre: fields.genre.value,
        bpm: Number(fields.bpm.value),
        description: fields.description.value.trim(),
        license: fields.license.value,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        createdAt: new Date().toISOString(),
        status: "pending review"
      };
      function finishUpload() {
        BV.store.addUpload(upload);
        var note;
        if (upload.audioPath) {
          note = "Audio uploaded to the server. Every beat is reviewed before it goes live.";
        } else if (BV.backend && BV.backend.enabled) {
          note = "Submission details saved, but the audio file did not upload. Please try again or contact support.";
        } else {
          note = "This demo stores the details in your browser. Audio uploads need the free Supabase backend - the file is not uploaded anywhere yet.";
        }
        var panel = document.createElement("div");
        panel.className = "success-panel";
        panel.innerHTML =
          "<h3>Beat submitted</h3>" +
          "<p><strong>" + esc(upload.title) + "</strong> \u2022 " + esc(upload.genre) + " \u2022 " + esc(upload.bpm) + " BPM</p>" +
          "<p>File received: " + esc(upload.fileName) + " (" + Math.round(upload.fileSize / 1024) + " KB).</p>" +
          '<p class="form-note">' + esc(note) + "</p>" +
          '<a class="primary-btn full" href="producer-dashboard.html">Open dashboard</a>';
        form.style.display = "none";
        page.appendChild(panel);
        toast("Beat submitted for review.", "success");
        panel.scrollIntoView({ behavior: "smooth", block: "center" });
      }

      if (BV.backend && BV.backend.enabled) {
        var submitBtn = form.querySelector('[type="submit"]');
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Uploading\u2026"; }
        BV.backend.currentUser()
          .then(function (user) { return BV.backend.uploadBeatFile(file, user && user.id); })
          .then(function (storagePath) { upload.audioPath = storagePath; })
          .catch(function () { /* metadata still saved below; panel explains */ })
          .then(function () { return BV.backend.saveUpload(upload); })
          .then(finishUpload, finishUpload);
      } else {
        if (BV.backend && BV.backend.saveUpload) BV.backend.saveUpload(upload);
        finishUpload();
      }
    });
  }

  /* ---------------- dashboard ---------------- */

  var SAMPLE_ORDERS = [
    { title: "Midnight Heat", genre: "Afrobeats", license: "Unlimited", total: 8.4, producerPayout: 7.6, createdAt: "2026-12-02T10:00:00Z", status: "paid", sample: true },
    { title: "Voices in the City", genre: "Amapiano", license: "Unlimited", total: 8.4, producerPayout: 7.6, createdAt: "2026-12-05T10:00:00Z", status: "paid", sample: true },
    { title: "Sunday Prayer", genre: "Gospel", license: "Bundle (5 beats)", total: 31.5, producerPayout: 28.5, createdAt: "2026-12-09T10:00:00Z", status: "paid", sample: true }
  ];

  function initDashboard() {
    var orders = BV.store.orders();
    var uploads = BV.store.uploads();
    var usingSample = orders.length === 0;
    var rows = usingSample ? SAMPLE_ORDERS : orders;

    var earnings = rows.reduce(function (sum, o) { return sum + Number(o.producerPayout || 0); }, 0);
    var licensed = rows.length;
    var downloads = BV.catalog.all().reduce(function (sum, b) {
      return sum + (parseFloat(String(b.plays).replace(/[^\d.]/g, "")) || 0) * (String(b.plays).indexOf("k") >= 0 ? 1000 : 1);
    }, 0);

    var stats = document.querySelectorAll(".stats-grid .stat-box strong");
    if (stats[0]) stats[0].textContent = money(earnings);
    if (stats[1]) stats[1].textContent = String(licensed);
    if (stats[2]) stats[2].textContent = downloads >= 1000 ? (downloads / 1000).toFixed(1) + "k" : String(downloads);
    if (stats[3]) stats[3].textContent = "95%";

    var tbody = document.querySelector(".beats-table tbody");
    if (tbody) {
      tbody.innerHTML = rows.map(function (o) {
        var date = o.createdAt ? new Date(o.createdAt) : null;
        var when = date && !isNaN(date) ? date.toLocaleDateString() : "-";
        return (
          "<tr>" +
          "<td>" + esc(o.title) + (o.sample ? ' <span class="badge">sample</span>' : "") + "</td>" +
          "<td>" + esc(o.genre || "-") + "</td>" +
          "<td>" + esc(o.license || "-") + "</td>" +
          '<td class="num">' + money(o.total) + "</td>" +
          '<td class="num">' + money(o.producerPayout) + "</td>" +
          '<td><span class="status-pill ' + (o.status === "paid" ? "paid" : "") + '">' + esc(o.status || "paid") + "</span></td>" +
          "<td>" + esc(when) + "</td>" +
          "</tr>"
        );
      }).join("");
    }

    var tableHead = document.querySelector(".beats-table thead tr");
    if (tableHead) {
      tableHead.innerHTML = "<th>Beat</th><th>Genre</th><th>License</th><th class=\"num\">Total</th><th class=\"num\">Payout</th><th>Status</th><th>Date</th>";
    }

    if (usingSample) {
      var note = document.createElement("p");
      note.className = "form-note";
      note.textContent = "Showing sample sales. Buy a beat on this device to see real orders here.";
      var panel = document.querySelector(".panel-box");
      if (panel) panel.appendChild(note);
    }

    if (uploads.length) {
      var extra = document.createElement("div");
      extra.className = "panel-box";
      extra.style.marginTop = "20px";
      extra.innerHTML =
        '<div class="section-head narrow"><div><span class="section-kicker">Your uploads</span><h3>Submitted beats</h3></div></div>' +
        '<div class="table-wrap"><table class="beats-table"><thead><tr><th>Beat</th><th>Genre</th><th>BPM</th><th>License</th><th>Status</th></tr></thead><tbody>' +
        uploads.map(function (u) {
          return "<tr><td>" + esc(u.title) + "</td><td>" + esc(u.genre) + "</td><td>" + esc(u.bpm) + "</td><td>" + esc(u.license) + "</td><td><span class=\"status-pill\">" + esc(u.status) + "</span></td></tr>";
        }).join("") +
        "</tbody></table></div>";
      document.querySelector(".dashboard-page").appendChild(extra);
    }

    var insights = document.querySelector(".mini-list");
    if (insights) {
      var byGenre = {};
      rows.forEach(function (o) {
        if (!o.genre) return;
        byGenre[o.genre] = (byGenre[o.genre] || 0) + 1;
      });
      var best = Object.keys(byGenre).sort(function (a, b) { return byGenre[b] - byGenre[a]; })[0];
      var top = BV.catalog.all().slice().sort(function (a, b) { return b.licenses - a.licenses; })[0];
      insights.innerHTML =
        "<li>Best-selling genre: " + esc(best || "No sales yet") + "</li>" +
        "<li>Top buyer market: " + esc(rows[0] && rows[0].country ? rows[0].country : "Nigeria") + "</li>" +
        "<li>Most licensed beat: " + esc(top ? top.title : "-") + "</li>" +
        "<li>Creator payout: 95% of every sale</li>";
    }
  }

  /* ---------------- boot ---------------- */

  document.addEventListener("DOMContentLoaded", function () {
    var page = document.body.getAttribute("data-page") || "home";
    wireNav();
    wireLogin();

    BV.catalog.load().then(function (beats) {
      if (page === "home") initHome(beats);
      if (page === "beat") initBeat();
      if (page === "checkout") initCheckout();
      if (page === "upload") initUpload();
      if (page === "dashboard") initDashboard();
      wireFollows();
    });
  });
})(window.BV);

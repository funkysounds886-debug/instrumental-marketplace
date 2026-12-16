/* Beat Vault Afrika - optional Supabase backend bridge.
 *
 * With no configuration this file does nothing and the site stays fully
 * local. Fill js/config.js to enable accounts, uploads and server orders.
 */
window.BV = window.BV || {};

(function (BV) {
  var cfg = window.BV_SUPABASE || {};
  var enabled = Boolean(cfg.url && cfg.anonKey);
  var sdkPromise = null;
  var client = null;

  function loadSdk() {
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      if (window.supabase && window.supabase.createClient) {
        resolve(window.supabase);
        return;
      }
      var script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js";
      script.async = true;
      script.onload = function () {
        if (window.supabase && window.supabase.createClient) resolve(window.supabase);
        else reject(new Error("supabase-js failed to initialise"));
      };
      script.onerror = function () { reject(new Error("Could not load supabase-js")); };
      document.head.appendChild(script);
    });
    return sdkPromise;
  }

  function getClient() {
    if (!enabled) return Promise.resolve(null);
    if (client) return Promise.resolve(client);
    return loadSdk().then(function (sdk) {
      client = sdk.createClient(cfg.url, cfg.anonKey);
      return client;
    });
  }

  function insert(table, row) {
    if (!enabled) return Promise.resolve(null);
    return getClient()
      .then(function (db) {
        if (!db) return null;
        return db.from(table).insert(row).select().maybeSingle();
      })
      .then(function (res) {
        if (res && res.error) throw res.error;
        return res ? res.data : null;
      })
      .catch(function (err) {
        console.warn("[backend] " + table + " insert failed", err.message || err);
        return null;
      });
  }

  BV.backend = {
    enabled: enabled,

    ready: function () { return getClient(); },

    saveOrder: function (order) {
      /* No beat_id: local beat ids are slugs ("midnight-heat"), while the
         Supabase column is a uuid FK. title + producer_slug carry the
         reference until beats live in the database too. */
      return insert("orders", {
        local_id: order.id,
        title: order.title,
        producer_slug: order.producerSlug,
        genre: order.genre,
        license: order.license,
        price: order.price,
        fee: order.fee,
        total: order.total,
        producer_payout: order.producerPayout,
        buyer_name: order.buyer,
        buyer_email: order.email,
        project: order.project,
        country: order.country,
        payment_method: order.payment,
        status: order.status
      });
    },

    saveUpload: function (upload) {
      return insert("beat_uploads", {
        local_id: upload.id,
        title: upload.title,
        producer_name: upload.producer,
        genre: upload.genre,
        bpm: upload.bpm,
        description: upload.description,
        license: upload.license,
        file_name: upload.fileName,
        file_size: upload.fileSize,
        file_type: upload.fileType,
        audio_path: upload.audioPath || null,
        /* schema check allows pending|approved|rejected; the local UI
           label is "pending review" */
        status: "pending"
      });
    },

    signInWithEmail: function (email) {
      if (!enabled) return Promise.reject(new Error("Backend not configured"));
      return getClient().then(function (db) {
        return db.auth.signInWithOtp({
          email: email,
          options: { emailRedirectTo: window.location.origin + window.location.pathname }
        });
      });
    },

    signOut: function () {
      if (!enabled) return Promise.resolve();
      return getClient().then(function (db) { return db.auth.signOut(); });
    },

    currentUser: function () {
      if (!enabled) return Promise.resolve(null);
      return getClient().then(function (db) {
        return db.auth.getUser().then(function (res) {
          return res && res.data ? res.data.user : null;
        });
      });
    },

    uploadBeatFile: function (file, userId) {
      if (!enabled) return Promise.reject(new Error("Backend not configured"));
      var path = String(userId || "anonymous") + "/" + Date.now() + "-" + file.name.replace(/[^\w.\-]+/g, "_");
      return getClient().then(function (db) {
        return db.storage.from("beat-audio").upload(path, file, { cacheControl: "3600", upsert: false });
      }).then(function (res) {
        if (res.error) throw res.error;
        return res.data.path;
      });
    }
  };
})(window.BV);

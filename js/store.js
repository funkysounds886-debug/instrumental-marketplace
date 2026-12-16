/* Beat Vault Afrika - local storage helpers.
   Works with no backend. Orders/uploads/follows live in the browser only.
   When Supabase is connected, js/backend.js mirrors these records server-side. */
window.BV = window.BV || {};

(function (BV) {
  var KEYS = {
    orders: "bv.orders.v1",
    uploads: "bv.uploads.v1",
    follows: "bv.follows.v1"
  };

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (err) {
      console.warn("storage read failed", key, err);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.warn("storage write failed", key, err);
      return false;
    }
  }

  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  BV.store = {
    uid: uid,

    orders: function () {
      return read(KEYS.orders, []);
    },

    addOrder: function (order) {
      var all = BV.store.orders();
      all.unshift(order);
      write(KEYS.orders, all.slice(0, 200));
      return order;
    },

    uploads: function () {
      return read(KEYS.uploads, []);
    },

    addUpload: function (upload) {
      var all = BV.store.uploads();
      all.unshift(upload);
      write(KEYS.uploads, all.slice(0, 100));
      return upload;
    },

    follows: function () {
      return read(KEYS.follows, []);
    },

    isFollowing: function (slug) {
      return BV.store.follows().indexOf(slug) !== -1;
    },

    toggleFollow: function (slug) {
      var all = BV.store.follows();
      var index = all.indexOf(slug);
      if (index >= 0) all.splice(index, 1);
      else all.push(slug);
      write(KEYS.follows, all);
      return index < 0;
    },

    earnings: function () {
      return BV.store.orders().reduce(function (sum, order) {
        return sum + Number(order.producerPayout || 0);
      }, 0);
    }
  };
})(window.BV);

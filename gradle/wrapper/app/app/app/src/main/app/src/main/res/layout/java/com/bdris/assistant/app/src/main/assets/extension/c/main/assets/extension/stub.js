(function () {
  var hasApp = typeof window.App !== "undefined" && window.App !== null;

  function readStore() {
    if (hasApp && typeof App.load === "function") {
      try {
        return JSON.parse(App.load() || "{}");
      } catch (e) {
        return {};
      }
    }
    return {};
  }

  function writeStore(obj) {
    if (hasApp && typeof App.save === "function") {
      App.save(JSON.stringify(obj || {}));
    }
  }

  var queue = [];
  var waiting = false;

  function next() {
    if (waiting || !queue.length) return;
    waiting = true;
    var item = queue.shift();
    window.__done = function (res) {
      waiting = false;
      try {
        item.resolve(res);
      } finally {
        next();
      }
    };
    if (hasApp && typeof App.send === "function") {
      App.send(JSON.stringify(item.msg));
    } else {
      window.__done(null);
    }
  }

  function sendMsg(msg, cb) {
    var p = new Promise(function (resolve) {
      queue.push({ msg: msg, resolve: resolve });
      next();
    });
    if (typeof cb === "function") p.then(cb);
    return p;
  }

  window.chrome = window.chrome || {};
  window.chrome.tabs = {
    query: function (_q, cb) {
      var u = hasApp && typeof App.url === "function" ? App.url() : location.href;
      var res = [{ id: 1, url: u, active: true }];
      if (typeof cb === "function") cb(res);
      return Promise.resolve(res);
    },
    sendMessage: function (_tabId, msg, cb) {
      return sendMsg(msg, cb);
    }
  };

  window.chrome.runtime = {
    sendMessage: function (msg, cb) {
      return sendMsg(msg, cb);
    },
    lastError: null
  };

  window.chrome.storage = {
    local: {
      get: function (keys, cb) {
        var all = readStore();
        var out = {};
        if (keys == null) {
          out = all;
        } else if (typeof keys === "string") {
          if (Object.prototype.hasOwnProperty.call(all, keys)) out[keys] = all[keys];
        } else if (Array.isArray(keys)) {
          keys.forEach(function (k) {
            if (Object.prototype.hasOwnProperty.call(all, k)) out[k] = all[k];
          });
        } else if (typeof keys === "object") {
          Object.keys(keys).forEach(function (k) {
            out[k] = Object.prototype.hasOwnProperty.call(all, k) ? all[k] : keys[k];
          });
        }
        if (typeof cb === "function") cb(out);
        return Promise.resolve(out);
      },
      set: function (items, cb) {
        var all = readStore();
        if (items && typeof items === "object") {
          Object.keys(items).forEach(function (k) {
            all[k] = items[k];
          });
          writeStore(all);
        }
        if (typeof cb === "function") cb();
        return Promise.resolve();
      },
      remove: function (keys, cb) {
        var all = readStore();
        var list = Array.isArray(keys) ? keys : [keys];
        list.forEach(function (k) {
          delete all[k];
        });
        writeStore(all);
        if (typeof cb === "function") cb();
        return Promise.resolve();
      },
      clear: function (cb) {
        writeStore({});
        if (typeof cb === "function") cb();
        return Promise.resolve();
      }
    }
  };
})();

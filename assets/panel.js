/*! alnour-site panel v1.8.0 | 2026-11-18 */
(function () {
  "use strict";

  /* Account check: only digests are shipped, values are never written here. */
  var USER_DIGEST = "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918";
  var PASS_DIGEST = "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4";

  var MAX_FAILS = 3;
  var LOCK_MS = 5 * 60 * 1000;
  var STORE_KEY = "nl_panel_guard";

  var form = document.getElementById("login-form");
  var userInput = document.getElementById("user-field");
  var passInput = document.getElementById("pass-field");
  var submitBtn = document.getElementById("login-submit");
  var message = document.getElementById("panel-msg");
  var loginView = document.getElementById("login-view");
  var dashView = document.getElementById("dash-view");
  var logoutBtn = document.getElementById("logout");

  if (!form || !userInput || !passInput) return;

  /* ---------- sha-256 (no dependencies, runs offline) ---------- */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function digestHex(text) {
    var bytes = new TextEncoder().encode(text);
    var len = bytes.length;
    var blocks = Math.ceil((len + 9) / 64);
    var buf = new Uint8Array(blocks * 64);
    var view = new DataView(buf.buffer);
    var i, t;

    buf.set(bytes);
    buf[len] = 0x80;
    view.setUint32(buf.length - 8, Math.floor(len / 536870912));
    view.setUint32(buf.length - 4, (len * 8) >>> 0);

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Uint32Array(64);

    for (i = 0; i < blocks; i++) {
      var off = i * 64;
      for (t = 0; t < 16; t++) w[t] = view.getUint32(off + t * 4);
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }

      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];

      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }

      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    var out = "";
    for (i = 0; i < 8; i++) out += ("00000000" + H[i].toString(16)).slice(-8);
    return out;
  }

  /* ---------- attempt guard ---------- */
  function readGuard() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return { fails: 0, until: 0 };
      var state = JSON.parse(raw);
      return { fails: Number(state.fails) || 0, until: Number(state.until) || 0 };
    } catch (err) {
      return { fails: 0, until: 0 };
    }
  }

  function writeGuard(state) {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (err) { /* private mode: guard stays in memory for this page only */ }
  }

  var guard = readGuard();
  var ticker = null;

  function setMessage(text) {
    if (message) message.textContent = text || "";
  }

  function lockRemaining() {
    return Math.max(0, guard.until - Date.now());
  }

  function formatRemaining(ms) {
    var total = Math.ceil(ms / 1000);
    var min = Math.floor(total / 60);
    var sec = total % 60;
    return min + ":" + (sec < 10 ? "0" + sec : String(sec));
  }

  function applyLockState() {
    var left = lockRemaining();

    if (left > 0) {
      userInput.disabled = true;
      passInput.disabled = true;
      if (submitBtn) submitBtn.disabled = true;
      setMessage("تم إيقاف تسجيل الدخول مؤقتًا بعد محاولات فاشلة. جرّب تاني بعد " + formatRemaining(left) + ".");
      if (!ticker) {
        ticker = window.setInterval(function () {
          if (lockRemaining() > 0) {
            setMessage("تم إيقاف تسجيل الدخول مؤقتًا بعد محاولات فاشلة. جرّب تاني بعد " + formatRemaining(lockRemaining()) + ".");
          } else {
            window.clearInterval(ticker);
            ticker = null;
            guard = { fails: 0, until: 0 };
            writeGuard(guard);
            userInput.disabled = false;
            passInput.disabled = false;
            if (submitBtn) submitBtn.disabled = false;
            setMessage("");
          }
        }, 1000);
      }
    } else {
      userInput.disabled = false;
      passInput.disabled = false;
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function showDashboard() {
    if (loginView) loginView.hidden = true;
    if (dashView) dashView.hidden = false;
    var stamp = document.getElementById("session-stamp");
    if (stamp) {
      stamp.textContent = new Date().toLocaleString("ar-EG", {
        day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit"
      });
    }
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (lockRemaining() > 0) {
      applyLockState();
      return;
    }

    var user = userInput.value.trim();
    var pass = passInput.value;

    var ok = user.length > 0 && pass.length > 0 &&
             digestHex(user) === USER_DIGEST &&
             digestHex(pass) === PASS_DIGEST;

    if (ok) {
      guard = { fails: 0, until: 0 };
      writeGuard(guard);
      setMessage("");
      form.reset();
      showDashboard();
      return;
    }

    guard.fails = (guard.fails || 0) + 1;

    if (guard.fails >= MAX_FAILS) {
      guard.fails = 0;
      guard.until = Date.now() + LOCK_MS;
      writeGuard(guard);
      form.reset();
      applyLockState();
      return;
    }

    writeGuard(guard);
    form.reset();
    setMessage("اسم المستخدم أو كلمة المرور غير صحيحة.");
  });

  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      if (dashView) dashView.hidden = true;
      if (loginView) loginView.hidden = false;
      setMessage("");
      applyLockState();
    });
  }

  applyLockState();
})();

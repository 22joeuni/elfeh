/* بوابة التيستر — التيستر والأدمن والأونر بس. الحساب هو نفس حساب لوحة الأدمن (سوبابيز Auth) */
(function () {
  'use strict';
  var SB = 'https://pafrvbjcejxhthtafgsy.supabase.co';
  var KEY = 'sb_publishable_I22c_OOIwS0slj7kNybYiA_IExDOsES';
  var SKEY = 'ee_tester_session';
  var ALLOWED = { owner: 1, editor: 1, tester: 1 };   /* الأدمن = editor */

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; }
  }
  function saveSession(s) {
    try { if (s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); } catch (e) {}
  }

  function api(path, opts) {
    opts = opts || {};
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (opts.token) h.Authorization = 'Bearer ' + opts.token;
    else h.Authorization = 'Bearer ' + KEY;
    return fetch(SB + path, { method: opts.method || 'GET', headers: h, body: opts.body, cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, body: j }; }); });
  }

  function profile(token, uid) {
    return api('/rest/v1/profiles?select=role,blocked&id=eq.' + encodeURIComponent(uid), { token: token })
      .then(function (r) {
        var row = (r.ok && Array.isArray(r.body) && r.body[0]) || null;
        return row ? { role: row.role, blocked: !!row.blocked } : null;
      })
      .catch(function () { return null; });
  }

  function decide(sess, prof) {
    if (!sess) return { ok: false, reason: 'signed_out' };
    if (!prof) return { ok: false, reason: 'no_profile', email: sess.email };
    if (prof.blocked) return { ok: false, reason: 'blocked', email: sess.email, role: prof.role };
    if (!ALLOWED[prof.role]) return { ok: false, reason: 'role', email: sess.email, role: prof.role };
    return { ok: true, email: sess.email, role: prof.role };
  }

  /* يرجّع {ok:true, email, role} أو {ok:false, reason, email?, role?} */
  function check() {
    var sess = getSession();
    if (!sess || !sess.token || !sess.uid) return Promise.resolve(decide(null));
    return profile(sess.token, sess.uid).then(function (prof) {
      if (prof) return decide(sess, prof);
      /* التوكن غالبًا انتهى — بنجرب نجدده */
      if (!sess.refresh) return Promise.resolve(decide(null));
      return api('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', body: JSON.stringify({ refresh_token: sess.refresh })
      }).then(function (r) {
        if (!r.ok || !r.body || !r.body.access_token) { saveSession(null); return decide(null); }
        var fresh = { token: r.body.access_token, refresh: r.body.refresh_token, uid: r.body.user.id, email: r.body.user.email };
        saveSession(fresh);
        return profile(fresh.token, fresh.uid).then(function (p) { return decide(fresh, p); });
      }).catch(function () { return decide(null); });
    });
  }

  function signIn(email, password) {
    return api('/auth/v1/token?grant_type=password', {
      method: 'POST', body: JSON.stringify({ email: email, password: password })
    }).then(function (r) {
      if (!r.ok || !r.body || !r.body.access_token) {
        var msg = (r.body && (r.body.error_description || r.body.msg || r.body.error)) || 'الإيميل أو الباسورد غلط';
        return { ok: false, reason: 'signin', message: msg };
      }
      var sess = { token: r.body.access_token, refresh: r.body.refresh_token, uid: r.body.user.id, email: r.body.user.email };
      saveSession(sess);
      return profile(sess.token, sess.uid).then(function (p) { return decide(sess, p); });
    }).catch(function () {
      return { ok: false, reason: 'network', message: 'مفيش نت. جرب تاني.' };
    });
  }

  function signOut() { saveSession(null); }

  var CSS =
    '<style>' +
    '.gate{max-width:430px;margin:0 auto;padding:22px 18px 30px;color:#14201F;font-family:system-ui,"Segoe UI",Tahoma,sans-serif}' +
    '.gate .lock{width:64px;height:64px;border-radius:18px;background:#D2232A;display:flex;align-items:center;justify-content:center;font-size:32px;margin:0 auto 14px;box-shadow:0 4px 0 rgba(20,32,31,.35)}' +
    '.gate h1{font-size:24px;margin:0 0 8px;text-align:center;font-weight:900}' +
    '.gate p{margin:0 0 14px;text-align:center;color:#6A5A3E;font-size:14px;font-weight:700;line-height:1.6}' +
    '.gate .box{background:#FBF3E0;border:2.5px solid #14201F;border-radius:16px;padding:14px;box-shadow:0 4px 0 rgba(20,32,31,.35)}' +
    '.gate label{display:block;font-size:13px;font-weight:900;margin:0 0 5px}' +
    '.gate input{width:100%;box-sizing:border-box;padding:12px;border:2.5px solid #14201F;border-radius:12px;font-size:16px;margin-bottom:10px;background:#FFFDF7;font-family:inherit}' +
    '.gate button{width:100%;padding:14px;border-radius:14px;border:2.5px solid #14201F;background:#D2232A;color:#fff;font-size:17px;font-weight:900;font-family:inherit;box-shadow:0 4px 0 rgba(20,32,31,.4)}' +
    '.gate button:active{transform:translateY(2px);box-shadow:0 2px 0 rgba(20,32,31,.4)}' +
    '.gate .err{color:#D2232A;font-weight:900;font-size:13px;min-height:18px;margin:4px 0 10px;text-align:center}' +
    '.gate .who{text-align:center;font-size:12.5px;color:#6A5A3E;font-weight:800;margin-top:12px}' +
    '.gate .out{width:auto;display:inline-block;padding:8px 14px;font-size:13px;background:#EFE0BE;color:#14201F;margin-top:10px}' +
    '</style>';

  function lockedHtml(res) {
    var msg = '';
    if (res && res.reason === 'role') msg = 'الحساب ده (' + (res.role || '') + ') مش من التيسترز.';
    else if (res && res.reason === 'blocked') msg = 'الحساب ده متوقف.';
    else if (res && res.reason === 'no_profile') msg = 'مفيش صلاحية للحساب ده.';
    return CSS +
      '<div class="gate">' +
      '<div class="lock">🔒</div>' +
      '<h1>دي نسخة التيستر</h1>' +
      '<p>النسخة دي للتجربة بس — التيستر والأدمن والأونر هم اللي يقدروا يفتحوها. لو بتلعب، افتح النسخة العادية.</p>' +
      '<div class="box">' +
      '<label>الإيميل</label><input id="g-em" type="email" dir="ltr" autocomplete="username" placeholder="name@efeh.joe">' +
      '<label>الباسورد</label><input id="g-pw" type="password" dir="ltr" autocomplete="current-password">' +
      '<div class="err" id="g-err">' + (msg ? esc(msg) : '') + '</div>' +
      '<button type="button" id="g-in">دخول</button>' +
      '</div>' +
      '<p class="who">نفس إيميل وباسورد لوحة الأدمن.</p>' +
      '</div>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* بيربط فورم الدخول ويرجّع callback بالنتيجة */
  function wire(onResult) {
    var em = document.getElementById('g-em');
    var pw = document.getElementById('g-pw');
    var btn = document.getElementById('g-in');
    var err = document.getElementById('g-err');
    if (!btn) return;
    function go() {
      var e = (em.value || '').trim(), p = pw.value || '';
      if (!e || !p) { err.textContent = 'اكتب الإيميل والباسورد.'; return; }
      btn.disabled = true; btn.textContent = 'بيدخل…'; err.textContent = '';
      signIn(e, p).then(function (res) {
        btn.disabled = false; btn.textContent = 'دخول';
        if (res.ok) { if (onResult) onResult(res); return; }
        err.textContent = res.reason === 'signin'
          ? 'الإيميل أو الباسورد غلط.'
          : res.reason === 'role' ? 'الحساب ده مش من التيسترز.'
          : res.reason === 'blocked' ? 'الحساب ده متوقف.'
          : 'مش عارف أدخّلك. جرب تاني.';
      });
    }
    btn.addEventListener('click', go);
    pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
  }

  window.GATE = {
    check: check, signIn: signIn, signOut: signOut,
    lockedHtml: lockedHtml, wire: wire, esc: esc
  };
})();

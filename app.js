/* Календарь настроения: календарь, статистика, свои отметки.

   Где хранятся записи (у каждого человека — только его собственные):
   - без входа — только в этом браузере (localStorage);
   - после входа — в аккаунте (Supabase, таблица mood_diaries; правила доступа в базе
     дают каждому только его строку);
   - в Telegram — в облаке Telegram под Telegram-аккаунтом (tg.js). */
(() => {
  'use strict';

  /* =====================================================================
     Helpers and constants
     ===================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseKey = k => {
    const [y, m, d] = k.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const avg = a => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
  const f1 = x => x.toFixed(1).replace('.', ',');
  // bedtime as minutes, where 00:00–11:59 counts as "after midnight" (the next day)
  const bedMinutes = s => {
    const [h, m] = s.split(':').map(Number);
    return h * 60 + m + (h < 12 ? 1440 : 0);
  };
  const fmtTime = v => {
    v = Math.round(v) % 1440;
    return pad(Math.floor(v / 60)) + ':' + pad(v % 60);
  };
  const fmtHours = x => {
    const t = Math.round(x * 60);
    return Math.floor(t / 60) + ' ч' + (t % 60 ? ' ' + (t % 60) + ' мин' : '');
  };
  const plural = (n, one, few, many) => {
    const a = n % 10,
      b = n % 100;
    if (a === 1 && b !== 11) return one;
    if (a >= 2 && a <= 4 && (b < 12 || b > 14)) return few;
    return many;
  };

  const MOODS = ['Ужасно', 'Плохо', 'Нормально', 'Хорошо', 'Отлично'];
  const MON = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь'
  ];
  const MONG = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря'
  ];
  const WDF = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
  const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  // ideas offered to a new person; nothing is added until they tap it
  const SUGGESTED = [
    'Работа',
    'Учёба',
    'Спорт',
    'Друзья',
    'Семья',
    'Прогулка',
    'Отдых',
    'Хобби',
    'Чтение',
    'Игры',
    'Свидание',
    'Путешествие',
    'Медитация',
    'Уборка',
    'Стресс',
    'Болезнь',
    'Алкоголь',
    'Плохая погода'
  ];
  const FIELDS = [
    ['e', 'Энергия', 'Шкала от 1 до 5'],
    ['s', 'Сколько спал', 'Часы и минуты сна'],
    ['b', 'Во сколько лёг', 'Время отбоя']
  ];
  const STORE = 'moodcal.v2';
  const MAX_TAGS = 80;
  const MAX_TAG_LEN = 24;
  const MAX_NOTE = 4000;

  const TODAY = new Date();
  TODAY.setHours(0, 0, 0, 0);
  const TODAY_KEY = key(TODAY);

  /* =====================================================================
     State: { v, u (last change, ms), owner, days: { 'YYYY-MM-DD': day }, tags: [], fields }
     day: { m: mood 1–5, e?: energy 1–5, s?: sleep hours, b?: 'HH:MM' bedtime,
            t?: [tags], n?: note, x?: special day }
     owner: whose diary this copy is ('' — nobody signed in, 'sb:<id>', 'tg:<id>')
     ===================================================================== */
  const blank = () => ({
    v: 2,
    u: 0,
    owner: '',
    days: {},
    tags: [],
    fields: { e: true, s: true, b: true }
  });
  // Only plain strings and numbers are read from saved or imported data: anything else
  // (objects, arrays, values with a tricky toString) is dropped instead of being converted.
  const num = x => (typeof x === 'number' || typeof x === 'string' ? Number(x) : NaN);
  const str = x => (typeof x === 'string' ? x : typeof x === 'number' ? String(x) : '');
  const cleanTag = t => str(t).replace(/\s+/g, ' ').trim().slice(0, MAX_TAG_LEN);

  // a real calendar date between 1970 and today (no 2026-02-31, no year 0001)
  const isRealDate = k =>
    /^(19[7-9]\d|2\d{3})-\d\d-\d\d$/.test(k) && key(parseKey(k)) === k && parseKey(k) <= TODAY;

  function cleanDay(v) {
    if (!v || typeof v !== 'object') return null;
    const m = num(v.m),
      e = num(v.e),
      sl = num(v.s);
    if (!(m >= 1 && m <= 5)) return null;
    const o = { m: Math.round(m) };
    if (e >= 1 && e <= 5) o.e = Math.round(e);
    if (sl > 0 && sl <= 24) o.s = sl;
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(str(v.b))) o.b = v.b;
    if (Array.isArray(v.t)) {
      const t = [...new Set(v.t.map(cleanTag).filter(Boolean))].slice(0, MAX_TAGS);
      if (t.length) o.t = t;
    }
    const n = str(v.n).slice(0, MAX_NOTE);
    if (n) o.n = n;
    if (v.x === true) o.x = true;
    return o;
  }

  function normalize(raw) {
    const s = blank();
    if (!raw || typeof raw !== 'object') return s;
    s.u = num(raw.u) || 0;
    s.owner = typeof raw.owner === 'string' ? raw.owner : '';
    const days =
      raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days) ? raw.days : {};
    for (const [k, v] of Object.entries(days)) {
      if (!isRealDate(k)) continue;
      const d = cleanDay(v);
      if (d) s.days[k] = d;
    }
    if (Array.isArray(raw.tags))
      s.tags = [...new Set(raw.tags.map(cleanTag).filter(Boolean))].slice(0, MAX_TAGS);
    if (raw.fields && typeof raw.fields === 'object')
      for (const [f] of FIELDS) if (raw.fields[f] === false) s.fields[f] = false;
    return s;
  }

  function loadLocal() {
    try {
      return normalize(JSON.parse(localStorage.getItem(STORE) || 'null'));
    } catch (e) {
      return blank();
    }
  }
  function saveLocal() {
    try {
      localStorage.setItem(STORE, JSON.stringify(S));
    } catch (e) {
      /* private mode or full storage */
    }
  }
  // what goes to the server: everything except whose copy this is
  const cloudCopy = () => {
    const { owner, ...rest } = S;
    return rest;
  };
  const hasData = s => Object.keys(s.days).length > 0 || s.tags.length > 0;

  let S = loadLocal();

  function commit() {
    S.u = Date.now();
    saveLocal();
    renderAll();
    queuePush();
  }

  /* =====================================================================
     Sync: one backend at a time (Supabase account or Telegram cloud)
     backend: { id, pull() → raw data | null (nothing saved yet), push(data), savedText }
     ===================================================================== */
  let backend = null,
    linked = false, // the server copy has been read, so writing to it is safe
    pushTimer = 0,
    dirty = false,
    lastPull = 0;

  function setStatus(text, bad = false, retry = false) {
    const el = $('#st');
    el.className = 'status' + (bad ? ' bad' : '');
    el.textContent = text + ' ';
    if (retry) {
      const b = document.createElement('button');
      b.textContent = 'Повторить';
      b.onclick = () => (linked ? pushNow() : pull());
      el.appendChild(b);
    }
  }
  function localStatus() {
    if (sb)
      setStatus(
        'Записи сейчас хранятся только в этом браузере. Войди, чтобы не потерять их и видеть на всех устройствах.'
      );
    else setStatus('Записи хранятся только в этом браузере.');
  }

  // the server copy and this browser's copy become one
  function adopt(raw, owner) {
    const cloud = raw ? normalize(raw) : null;
    if (S.owner === owner) {
      if (cloud && cloud.u > S.u) S = cloud;
    } else if (!S.owner && hasData(S)) {
      // entries made before signing in go into the account
      if (cloud) S = mergeInto(cloud, S);
    } else {
      // someone else's copy (or nothing): never show it to this account
      S = cloud || blank();
    }
    S.owner = owner;
  }
  function mergeInto(base, extra) {
    const out = normalize(base);
    for (const [k, v] of Object.entries(extra.days)) if (!out.days[k]) out.days[k] = v;
    for (const t of extra.tags) if (!out.tags.includes(t)) out.tags.push(t);
    out.u = Date.now();
    return out;
  }

  async function pull() {
    if (!backend) return;
    const b = backend;
    lastPull = Date.now();
    setStatus('Загружаю дневник…');
    let raw;
    try {
      raw = await b.pull();
    } catch (e) {
      if (b === backend) setStatus('Нет связи с сервером — записи пока только здесь.', true, true);
      return;
    }
    if (b !== backend) return; // signed out meanwhile
    adopt(raw, b.id);
    linked = true;
    saveLocal();
    renderAll();
    await pushNow();
  }
  function queuePush() {
    if (!backend) return localStatus();
    if (!linked) return;
    dirty = true;
    setStatus('Сохраняю…');
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushNow, 1000);
  }
  async function pushNow() {
    clearTimeout(pushTimer);
    if (!backend || !linked) return;
    const b = backend;
    dirty = false;
    setStatus('Сохраняю…');
    try {
      await b.push(cloudCopy());
      if (b === backend && !dirty) setStatus(b.savedText);
    } catch (e) {
      dirty = true;
      if (b === backend) setStatus('Не удалось сохранить — записи пока только здесь.', true, true);
    }
  }
  function useBackend(b) {
    backend = b;
    linked = false;
    if (b) pull();
  }

  // a change made on another device shows up when coming back to this tab
  document.addEventListener('visibilitychange', () => {
    if (!backend) return;
    if (document.visibilityState === 'hidden' && dirty) pushNow();
    if (document.visibilityState === 'visible' && !dirty && Date.now() - lastPull > 60000) pull();
  });
  addEventListener('pagehide', () => {
    if (backend && dirty) pushNow();
  });

  /* ---------- Telegram cloud ---------- */
  const TG = window.MOOD_TG || null;
  if (TG) {
    TG.ready.then(() => {
      useBackend({
        id: 'tg:' + TG.userId(),
        savedText:
          'Сохранено в облаке Telegram — дневник виден только тебе, на всех твоих устройствах.',
        async pull() {
          const raw = await TG.cloudGet();
          if (raw === null) throw new Error('no cloud');
          return raw ? JSON.parse(raw) : null;
        },
        push: data => TG.cloudSet(JSON.stringify(data))
      });
    });
  }

  /* ---------- Supabase account ---------- */
  const CFG = window.MOOD_CONFIG || {};
  const TABLE = 'mood_diaries';
  let sb = null,
    user = null,
    authTab = 'in';
  const acctBtn = $('#acct');

  const supaBackend = u => ({
    id: 'sb:' + u.id,
    savedText: 'Сохранено в аккаунте — дневник виден только тебе.',
    async pull() {
      const { data, error } = await sb.from(TABLE).select('data').eq('user_id', u.id).maybeSingle();
      if (error) throw error;
      return data ? data.data : null;
    },
    async push(data) {
      const { error } = await sb
        .from(TABLE)
        .upsert({ user_id: u.id, data, updated_at: new Date().toISOString() });
      if (error) throw error;
    }
  });

  function loadScript(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  async function startAccounts() {
    if (TG || !CFG.supabaseUrl || !CFG.supabaseKey) return localStatus();
    try {
      await loadScript('vendor/supabase-2.119.0.js');
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
    } catch (e) {
      sb = null;
      return localStatus();
    }
    acctBtn.hidden = false;
    renderAcctBtn();
    localStatus();
    sb.auth.onAuthStateChange((event, session) => {
      // Supabase asks not to call it from inside this callback: continue on the next tick
      setTimeout(() => onAuth(event, session), 0);
    });
  }

  function onAuth(event, session) {
    const prev = user;
    user = session ? session.user : null;
    renderAcctBtn();
    if (event === 'PASSWORD_RECOVERY') return openAccount('recover');
    if (user && (!prev || prev.id !== user.id)) useBackend(supaBackend(user));
    if (!user) {
      useBackend(null);
      // the copy of a signed-out account does not stay in this browser
      if (S.owner.startsWith('sb:')) {
        S = blank();
        saveLocal();
        renderAll();
      }
      localStatus();
    }
    if (
      $('#am').classList.contains('open') &&
      $('#amBox').dataset.mode !== 'recover' &&
      !prev !== !user
    )
      openAccount();
  }

  function renderAcctBtn() {
    acctBtn.textContent = user ? (user.email || '?')[0].toUpperCase() : 'Войти';
    acctBtn.classList.toggle('in', !!user);
    acctBtn.title = user ? 'Аккаунт: ' + user.email : 'Войти, чтобы сохранять дневник в аккаунте';
    acctBtn.setAttribute('aria-label', user ? 'Аккаунт ' + user.email : 'Войти');
  }

  const GOOGLE_G = `
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0
        6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6
        6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/>
      <path fill="#FBBC05" d="M10.6 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6l-7.9-6.1A24
        24 0 0 0 0 24c0 3.9.9 7.5 2.7 10.7l7.9-6.1z"/>
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5
        2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/>
    </svg>`;

  const sheetHead = title => `
    <div class="hd">
      <div class="grab" aria-hidden="true"></div>
      <div class="hdb"><button class="btn" data-act="close">Закрыть</button></div>
    </div>
    <h3>${title}</h3>`;

  function accountHtml() {
    return `
      ${sheetHead('Аккаунт')}
      <p>Ты вошёл как <b>${esc(user.email)}</b>.</p>
      <p class="note">
        Дневник сохраняется в аккаунте и открывается на любом устройстве, где ты войдёшь.
        Другие люди его не видят.
      </p>
      <p class="msg" id="amMsg"></p>
      <div class="acts">
        <button class="btn" data-act="sync">Обновить</button>
        <button class="btn" data-act="signout">Выйти</button>
      </div>
      <p class="note">
        После выхода копия дневника удаляется из этого браузера, но остаётся в аккаунте.
      </p>
      <p class="note">
        Удаление аккаунта навсегда стирает почту и дневник с сервера.
        <a href="privacy.html">Что мы храним</a>
      </p>
      <button class="btn danger" data-act="delacct">Удалить аккаунт</button>`;
  }

  function signInHtml() {
    const up = authTab === 'up';
    const google = CFG.googleSignIn
      ? `<button class="btn google" data-act="google">${GOOGLE_G}<span>Войти через Google</span></button>
         <div class="or">или по почте</div>`
      : '';
    return `
      ${sheetHead(up ? 'Создать аккаунт' : 'Войти')}
      <p class="note">
        Со входом дневник не потеряется и будет одинаковым на телефоне и компьютере.
        Видишь его только ты.
      </p>
      ${google}
      <div class="tabs2">
        <button data-act="tab-in" class="${up ? '' : 'on'}">Вход</button>
        <button data-act="tab-up" class="${up ? 'on' : ''}">Регистрация</button>
      </div>
      <form class="auth" id="authForm">
        <input name="email" type="email" required autocomplete="email" placeholder="Почта" />
        <input name="password" type="password" minlength="6" required
          autocomplete="${up ? 'new-password' : 'current-password'}"
          placeholder="Пароль${up ? ' (от 6 символов)' : ''}" />
        <button class="btn pri" type="submit">${up ? 'Создать аккаунт' : 'Войти'}</button>
      </form>
      ${up ? '' : '<button class="linkbtn" data-act="forgot">Забыл пароль</button>'}
      <p class="msg" id="amMsg"></p>
      <p class="note">
        Записи, сделанные в этом браузере до входа, перенесутся в аккаунт.
        <a href="privacy.html">Что мы храним</a>
      </p>`;
  }

  function recoverHtml() {
    return `
      ${sheetHead('Новый пароль')}
      <form class="auth" id="authForm">
        <input name="password" type="password" minlength="6" required
          autocomplete="new-password" placeholder="Новый пароль (от 6 символов)" />
        <button class="btn pri" type="submit">Сохранить пароль</button>
      </form>
      <p class="msg" id="amMsg"></p>`;
  }

  function openAccount(mode) {
    if (!sb) return;
    const box = $('#amBox');
    box.dataset.mode = mode || '';
    box.innerHTML = mode === 'recover' ? recoverHtml() : user ? accountHtml() : signInHtml();
    openSheet($('#am'));
  }
  const amSay = (text, cls = '') => {
    const m = $('#amMsg');
    if (m) {
      m.className = 'msg ' + cls;
      m.textContent = text;
    }
  };
  const here = () => location.origin + location.pathname;

  async function authSubmit(form) {
    const btn = $('button[type=submit]', form);
    const password = form.password.value;
    const email = form.email ? form.email.value.trim() : '';
    const recover = $('#amBox').dataset.mode === 'recover';
    btn.disabled = true;
    amSay('Секунду…');
    let res;
    try {
      if (recover) res = await sb.auth.updateUser({ password });
      else if (authTab === 'up')
        res = await sb.auth.signUp({ email, password, options: { emailRedirectTo: here() } });
      else res = await sb.auth.signInWithPassword({ email, password });
    } catch (err) {
      res = { error: err };
    }
    btn.disabled = false;
    if (res.error) return amSay(authError(res.error), 'bad');
    if (recover) {
      amSay('Пароль изменён.', 'ok');
      return setTimeout(() => openAccount(), 900);
    }
    if (authTab === 'up' && !(res.data && res.data.session))
      amSay('Почти готово — открой ссылку из письма, которое мы отправили, и войди.', 'ok');
    // on success onAuth() redraws this window
  }
  function authError(err) {
    const m = String((err && err.message) || '');
    if (/invalid login/i.test(m)) return 'Неверная почта или пароль.';
    if (/already registered/i.test(m)) return 'Такая почта уже зарегистрирована — попробуй войти.';
    if (/not confirmed/i.test(m)) return 'Сначала подтверди почту по ссылке из письма.';
    if (/rate limit|too many/i.test(m)) return 'Слишком много попыток. Подожди немного.';
    return m || 'Что-то пошло не так. Попробуй ещё раз.';
  }

  $('#am').addEventListener('click', async e => {
    if (e.target.id === 'am') return closeSheet($('#am'));
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'close') closeSheet($('#am'));
    if (act === 'tab-in' || act === 'tab-up') {
      authTab = act === 'tab-up' ? 'up' : 'in';
      openAccount();
    }
    if (act === 'google') {
      amSay('Открываю Google…');
      const { error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: here() }
      });
      if (error) amSay(authError(error), 'bad');
    }
    if (act === 'forgot') {
      const email = $('#authForm').email.value.trim();
      if (!email) return amSay('Сначала впиши почту выше.', 'bad');
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here() });
      amSay(
        error ? authError(error) : 'Если такой аккаунт есть, ссылка для сброса уже в пути.',
        error ? 'bad' : 'ok'
      );
    }
    if (act === 'sync') {
      await pull();
      amSay('Готово.', 'ok');
    }
    if (act === 'delacct') {
      if (b.dataset.armed !== '1') {
        b.dataset.armed = '1';
        b.textContent = 'Точно удалить аккаунт? Нажми ещё раз';
        return;
      }
      b.disabled = true;
      amSay('Удаляю…');
      const { error } = await sb.rpc('delete_my_account');
      if (error) {
        b.disabled = false;
        return amSay(authError(error), 'bad');
      }
      S = blank();
      saveLocal();
      renderAll();
      await sb.auth.signOut({ scope: 'local' });
      return;
    }
    if (act === 'signout') {
      if (dirty) await pushNow();
      await sb.auth.signOut();
    }
  });
  $('#am').addEventListener('submit', e => {
    e.preventDefault();
    authSubmit(e.target);
  });
  acctBtn.addEventListener('click', () => openAccount());

  /* =====================================================================
     Calendar
     ===================================================================== */
  let view = { y: TODAY.getFullYear(), m: TODAY.getMonth() },
    per = 'm',
    list = [],
    rng = [TODAY, TODAY];

  function renderCalendar() {
    const { y, m } = view;
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const n = new Date(y, m + 1, 0).getDate();
    $('#mt').textContent = `${MON[m]} ${y}`;
    let h = '<span></span>'.repeat(offset);
    for (let d = 1; d <= n; d++) {
      const dt = new Date(y, m, d),
        k = key(dt),
        e = S.days[k];
      const cls = ['d', e ? 'm' + e.m : '', e && e.x ? 'sp' : '', k === TODAY_KEY ? 'today' : ''];
      const label = `${d} ${MONG[m]}${e ? ', ' + MOODS[e.m - 1] : ''}${e && e.x ? ', особенный день' : ''}`;
      h += `<button class="${cls.join(' ')}" data-k="${k}" ${dt > TODAY ? 'disabled' : ''}
        aria-label="${label}">${d}${e && e.n ? '<i></i>' : ''}</button>`;
    }
    $('#cal').innerHTML = h;
    $('#next').disabled = new Date(y, m + 1, 1) > TODAY;
  }

  $('#leg').innerHTML =
    MOODS.map((m, i) => `<span><b style="background:var(--m${i + 1})"></b>${m}</span>`).join('') +
    '<span>• — есть заметка</span><span><span class="star">★</span> — особенный день</span>';

  /* =====================================================================
     Statistics
     ===================================================================== */
  function range() {
    const cap = d => (d > TODAY ? TODAY : d);
    if (per === 'm') return [new Date(view.y, view.m, 1), cap(new Date(view.y, view.m + 1, 0))];
    if (per === '90') {
      const a = new Date(TODAY);
      a.setDate(a.getDate() - 89);
      return [a, TODAY];
    }
    if (per === 'y') return [new Date(view.y, 0, 1), cap(new Date(view.y, 11, 31))];
    const ks = Object.keys(S.days).sort();
    return [ks.length ? parseKey(ks[0]) : TODAY, TODAY];
  }
  function tagStats(entries, base) {
    const by = {};
    entries.forEach(e => (e.t || []).forEach(t => (by[t] = by[t] || []).push(e.m)));
    return Object.entries(by)
      .map(([t, a]) => ({ t, n: a.length, a: avg(a), d: avg(a) - base }))
      .sort((x, y) => y.d - x.d);
  }
  function corr(pairs) {
    if (pairs.length < 5) return null;
    const mx = avg(pairs.map(p => p[0])),
      my = avg(pairs.map(p => p[1]));
    let a = 0,
      b = 0,
      c = 0;
    pairs.forEach(([x, y]) => {
      a += (x - mx) * (y - my);
      b += (x - mx) ** 2;
      c += (y - my) ** 2;
    });
    return b && c ? a / Math.sqrt(b * c) : null;
  }
  const corrWords = r =>
    r == null
      ? 'мало данных'
      : Math.abs(r) < 0.2
        ? 'почти нет связи'
        : (r > 0 ? 'прямая' : 'обратная') + (Math.abs(r) > 0.5 ? ', сильная' : ', умеренная');
  function streak() {
    const d = new Date(TODAY);
    if (!S.days[key(d)]) d.setDate(d.getDate() - 1);
    let n = 0;
    while (S.days[key(d)]) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }
  const bar = (label, width, color, value, cls = '') => `
    <div class="row ${cls}">
      <span>${label}</span>
      <div class="bar"><span style="width:${Math.max(2, Math.min(100, width))}%;background:${color}"></span></div>
      <span class="v">${value}</span>
    </div>`;
  // a bar for an average mood (1–5), or an empty one
  const moodBar = (label, v, cls = '') =>
    isNaN(v)
      ? bar(label, 0, 'transparent', '—', cls)
      : bar(label, ((v - 1) / 4) * 100, `var(--m${Math.round(v)})`, f1(v), cls);
  const emptyP = text => `<p class="empty">${text}</p>`;
  // the entry of the day `shift` days away from k
  const nearDay = (k, shift) => {
    const d = parseKey(k);
    d.setDate(d.getDate() + shift);
    return S.days[key(d)];
  };
  // entries whose mood is replaced by the next day's mood (sleep/bedtime affect tomorrow)
  const withNextMood = a => a.map(e => ({ ...e, m: nearDay(e.k, 1)?.m })).filter(e => e.m);

  function renderStats() {
    rng = range();
    const [a, b] = rng,
      ka = key(a),
      kb = key(b);
    list = Object.keys(S.days)
      .filter(k => k >= ka && k <= kb)
      .sort()
      .map(k => ({ k, ...S.days[k] }));
    const moods = list.map(e => e.m),
      av = avg(moods);
    const ts = tagStats(list, av);
    const best = ts.find(x => x.n >= 3 && x.d >= 0.3);
    const worst = [...ts].reverse().find(x => x.n >= 3 && x.d <= -0.3);
    const week = [0, 1, 2, 3, 4, 5, 6].map(i =>
      avg(list.filter(e => (parseKey(e.k).getDay() + 6) % 7 === i).map(e => e.m))
    );
    let bestWd = -1;
    week.forEach((v, i) => {
      if (!isNaN(v) && (bestWd < 0 || v > week[bestWd])) bestWd = i;
    });

    $('#find').textContent =
      list.length < 3
        ? 'Отмечай настроение каждый день — через несколько записей здесь появятся выводы.'
        : best
          ? `В дни с «${best.t}» настроение выше на ${f1(best.d)}`
          : worst
            ? `Дни с «${worst.t}» проходят хуже — на ${f1(-worst.d)} ниже среднего`
            : `Среднее настроение — ${f1(av)}, чаще всего «${MOODS[Math.round(av) - 1]}»`;

    const days = Math.round((b - a) / 864e5) + 1;
    const withBed = list.filter(e => e.b);
    const kpis = [
      [
        'Среднее',
        isNaN(av) ? '—' : f1(av),
        isNaN(av) ? '' : MOODS[Math.round(av) - 1].toLowerCase()
      ],
      ['Записей', list.length, `из ${days} дн.`],
      ['Серия', streak(), 'дн. подряд'],
      ['Лучший день', bestWd < 0 ? '—' : WD[bestWd], bestWd < 0 ? '' : f1(week[bestWd])],
      ['Особенных', '★ ' + list.filter(e => e.x).length, 'за период']
    ];
    if (S.fields.b)
      kpis.push([
        'Отбой',
        withBed.length ? fmtTime(avg(withBed.map(e => bedMinutes(e.b)))) : '—',
        'в среднем'
      ]);
    $('#kpis').innerHTML = kpis
      .map(
        ([l, v, s]) =>
          `<div class="k"><small>${l}</small><strong>${esc(v)}</strong><em>${esc(s)}</em></div>`
      )
      .join('');

    const noEntries = emptyP('Нет записей за период.');
    const cnt = [1, 2, 3, 4, 5].map(i => moods.filter(x => x === i).length);
    const mx = Math.max(1, ...cnt);
    $('#dist').innerHTML = list.length
      ? [5, 4, 3, 2, 1]
          .map(i => bar(MOODS[i - 1], (cnt[i - 1] / mx) * 100, `var(--m${i})`, cnt[i - 1]))
          .join('')
      : noEntries;
    $('#wk').innerHTML = list.length ? week.map((v, i) => moodBar(WD[i], v)).join('') : noEntries;
    $('#tg').innerHTML = ts.length
      ? ts
          .map(
            x => `
        <div class="row ${x.n < 3 ? 'dim' : ''}">
          <span>${esc(x.t)}</span>
          <span class="sub">${x.n} × · ср. ${f1(x.a)}</span>
          <span class="v ${x.d >= 0 ? 'pos' : 'neg'}">${x.d >= 0 ? '+' : '−'}${f1(Math.abs(x.d))}</span>
        </div>`
          )
          .join('')
      : emptyP('Добавляй свои отметки к дням — увидишь, что поднимает настроение.');

    renderSleep(withBed);
    renderSpecial();
    drawTrend();
  }

  function renderSleep(withBed) {
    const F = S.fields;
    $('#slPanel').hidden = !F.s && !F.e;
    $('#btPanel').hidden = !F.b;
    const slept = list.filter(e => e.s != null),
      sleptNext = withNextMood(slept);
    const energy = list.filter(e => e.e);
    const sleepBuckets = [
      ['меньше 6 ч', e => e.s < 6],
      ['6–8 ч', e => e.s >= 6 && e.s < 8],
      ['8+ ч', e => e.s >= 8]
    ];
    let h = '';
    if (F.s) {
      h += sleptNext.length
        ? sleepBuckets
            .map(([l, f]) => moodBar('Сон ' + l, avg(sleptNext.filter(f).map(e => e.m))))
            .join('')
        : emptyP('Нужен сон и запись на следующий день — тогда сравним.');
      h +=
        '<p class="note">Сон, записанный на день, сравнивается с настроением следующего дня.</p>';
    }
    const facts = [];
    if (F.s)
      facts.push('Средний сон: ' + (slept.length ? fmtHours(avg(slept.map(e => +e.s))) : '—'));
    if (F.e)
      facts.push(
        'средняя энергия: ' + (energy.length ? f1(avg(energy.map(e => e.e))) + ' из 5' : '—')
      );
    h += `<p class="note">${facts.join(' · ')}</p>`;
    const links = [];
    if (F.s)
      links.push('Связь сна и настроения: ' + corrWords(corr(sleptNext.map(e => [+e.s, e.m]))));
    if (F.e) links.push('энергии и настроения: ' + corrWords(corr(energy.map(e => [e.e, e.m]))));
    h += `<p class="note">${links.join('. ')}.</p>`;
    $('#sl').innerHTML = h;

    if (!F.b) return;
    const bedNext = withNextMood(withBed);
    const bedBuckets = [
      ['до 23:00', v => v < 1380],
      ['23:00–00:59', v => v >= 1380 && v < 1500],
      ['01:00–02:59', v => v >= 1500 && v < 1620],
      ['3:00 и позже', v => v >= 1620]
    ];
    const r = corr(bedNext.map(e => [bedMinutes(e.b), e.m]));
    $('#bt').innerHTML = bedNext.length
      ? bedBuckets
          .map(([l, f]) => {
            const g = bedNext.filter(e => f(bedMinutes(e.b)));
            return moodBar(l, avg(g.map(e => e.m)), g.length < 3 ? 'dim' : '');
          })
          .join('') +
        `<p class="note">Настроение на следующий день по времени отбоя. Связь отбоя и настроения:
          ${corrWords(r)}${r != null && r < -0.2 ? ' — чем позже ложишься, тем хуже следующий день' : ''}.</p>`
      : emptyP('Указывай, во сколько лёг, — увидишь, как это влияет на день.');
  }

  function renderSpecial() {
    const sp = list.filter(e => e.x),
      other = list.filter(e => !e.x);
    if (!sp.length) {
      $('#spd').innerHTML = emptyP(
        'Отмечай звездой самые лучшие дни — здесь будет видно, что их объединяет.'
      );
      return;
    }
    const tc = {};
    sp.forEach(e => (e.t || []).forEach(t => (tc[t] = (tc[t] || 0) + 1)));
    const top = Object.entries(tc)
      .sort((x, y) => y[1] - x[1])
      .slice(0, 4);
    const before = a => a.map(e => nearDay(e.k, -1)).filter(Boolean);
    const ps = before(sp),
      po = before(other);
    const sleepAvg = a => {
      const g = a.filter(e => e.s != null);
      return g.length ? fmtHours(avg(g.map(e => +e.s))) : '—';
    };
    const bedAvg = a => {
      const g = a.filter(e => e.b);
      return g.length ? fmtTime(avg(g.map(e => bedMinutes(e.b)))) : '—';
    };
    let note = top.length ? 'Отметки, которые чаще всего бывают в такие дни. ' : '';
    if (S.fields.s)
      note += `Сон в ночь перед особенным днём: ${sleepAvg(ps)} (в остальные ${sleepAvg(po)}). `;
    if (S.fields.b) note += `Отбой накануне: ${bedAvg(ps)} (в остальные ${bedAvg(po)}).`;
    $('#spd').innerHTML =
      `<p style="margin:0 0 8px"><strong>${sp.length}</strong> из ${list.length} записей —
        ${Math.round((sp.length / list.length) * 100)}%</p>` +
      top.map(([t, n]) => bar(esc(t), (n / sp.length) * 100, 'var(--gold)', n)).join('') +
      (note ? `<p class="note">${note}</p>` : '');
  }

  const svg = $('#tsvg');
  function drawTrend() {
    const W = svg.clientWidth,
      H = svg.clientHeight;
    if (!W) return;
    if (!list.length) {
      svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="var(--mut)"
        font-size="15">Нет записей за этот период</text>`;
      return;
    }
    const [a, b] = rng,
      n = Math.max(1, Math.round((b - a) / 864e5));
    const L = 30,
      R = 14,
      P = 18;
    const X = k => L + ((W - L - R) * ((parseKey(k) - a) / 864e5)) / n;
    const Y = m => P + ((H - 2 * P) * (5 - m)) / 4;
    let g = '';
    for (let i = 1; i <= 5; i++)
      g += `<line x1="${L}" x2="${W - R}" y1="${Y(i)}" y2="${Y(i)}" stroke="var(--line)"/>
        <text x="${L - 10}" y="${Y(i) + 4}" text-anchor="end" font-size="12" fill="var(--mut)">${i}</text>`;
    // 7-day moving average
    const ma = list.map(e => {
      const from = parseKey(e.k) - 6 * 864e5;
      const win = list.filter(o => parseKey(o.k) >= from && o.k <= e.k).map(o => o.m);
      return [X(e.k), Y(avg(win))];
    });
    if (ma.length > 1)
      g += `<path d="M${ma.map(p => p.join(',')).join('L')}" fill="none" stroke="var(--ink)"
        stroke-width="2" stroke-linejoin="round" opacity=".7"/>`;
    const r = W < 520 || list.length > 120 ? 3 : 5;
    g += list
      .map(e => `<circle cx="${X(e.k)}" cy="${Y(e.m)}" r="${r}" fill="var(--m${e.m})"/>`)
      .join('');
    svg.innerHTML = g;
  }
  new ResizeObserver(drawTrend).observe(svg);

  /* =====================================================================
     Year in pixels, notes
     ===================================================================== */
  function renderYear() {
    const y = view.y;
    $('#yt').textContent = `${y} в пикселях`;
    let h = '';
    for (let m = 0; m < 12; m++) {
      h += `<div class="yr"><small>${MON[m].slice(0, 3)}</small>`;
      const n = new Date(y, m + 1, 0).getDate();
      for (let d = 1; d <= 31; d++) {
        if (d > n) {
          h += '<span class="px x"></span>';
          continue;
        }
        const dt = new Date(y, m, d),
          k = key(dt),
          e = S.days[k];
        h += `<button class="px ${e ? 'm' + e.m : ''} ${e && e.x ? 'sp' : ''}" data-k="${k}"
          ${dt > TODAY ? 'disabled' : ''} aria-label="${d} ${MONG[m]}${e ? ', ' + MOODS[e.m - 1] : ''}"></button>`;
      }
      h += '</div>';
    }
    $('#year').innerHTML = h;
  }

  function renderNotes() {
    const q = $('#q').value.trim().toLowerCase();
    const found = Object.keys(S.days)
      .sort()
      .reverse()
      .map(k => ({ k, ...S.days[k] }))
      .filter(e => e.n || e.x || (q && (e.t || []).length))
      .filter(
        e =>
          !q ||
          (e.n || '').toLowerCase().includes(q) ||
          (e.t || []).some(t => t.toLowerCase().includes(q))
      )
      .slice(0, 60);
    $('#notes').innerHTML = found.length
      ? found
          .map(e => {
            const d = parseKey(e.k);
            const head =
              (e.x ? '<span class="star">★</span> ' : '') +
              `${d.getDate()} ${MONG[d.getMonth()]} ${d.getFullYear()} · ${MOODS[e.m - 1]}` +
              ((e.t || []).length ? ' · ' + esc(e.t.join(', ')) : '');
            return `<button class="nt" data-k="${e.k}"><b class="m${e.m}"></b>
              <span><small>${head}</small>${e.n ? `<p>${esc(e.n)}</p>` : ''}</span></button>`;
          })
          .join('')
      : emptyP(q ? 'Ничего не найдено.' : 'Заметок и особенных дней пока нет.');
  }

  /* =====================================================================
     My marks (tags) and which fields to record
     ===================================================================== */
  let editingTag = -1,
    deletingTag = -1;

  function tagUse() {
    const c = {};
    for (const d of Object.values(S.days)) for (const t of d.t || []) c[t] = (c[t] || 0) + 1;
    return c;
  }

  function renderMarks() {
    const use = tagUse();
    const chips = S.tags.map((t, i) => {
      const n = use[t] || 0;
      if (i === editingTag)
        return `<div class="tchip"><form data-rename="${i}">
          <input type="text" value="${esc(t)}" maxlength="${MAX_TAG_LEN}" aria-label="Новое название" />
          <button type="submit" aria-label="Сохранить название">✓</button>
          <button type="button" data-act="cancel" aria-label="Отмена">✕</button></form></div>`;
      if (i === deletingTag)
        return `<div class="tchip warn"><span>Удалить «${esc(t)}»${
          n ? ` из ${n} ${plural(n, 'записи', 'записей', 'записей')}` : ''
        }?</span>
          <button class="yes" data-act="del-yes" data-i="${i}">Удалить</button>
          <button data-act="cancel">Отмена</button></div>`;
      return `<div class="tchip"><span>${esc(t)}</span><small>${n}</small>
        <button data-act="edit" data-i="${i}" aria-label="Переименовать «${esc(t)}»">✎</button>
        <button data-act="del" data-i="${i}" aria-label="Удалить «${esc(t)}»">×</button></div>`;
    });
    $('#tagman').innerHTML = chips.length
      ? chips.join('')
      : emptyP('Пока пусто. Добавь свои отметки ниже или выбери из идей.');
    const sugg = SUGGESTED.filter(t => !S.tags.includes(t));
    $('#suggWrap').hidden = !sugg.length;
    $('#sugg').innerHTML = sugg
      .map(t => `<button data-add="${esc(t)}">+ ${esc(t)}</button>`)
      .join('');
    $('#fields').innerHTML = FIELDS.map(
      ([f, name, hint]) => `
      <label class="tog"><input type="checkbox" data-f="${f}" ${S.fields[f] ? 'checked' : ''} />
        <span><strong>${name}</strong><small>${hint}</small></span></label>`
    ).join('');
    const input = $('#tagman form input');
    if (input) {
      input.focus();
      input.select();
    }
  }

  // → error text, or '' when added
  function addTag(raw) {
    const t = cleanTag(raw);
    if (!t) return 'Впиши название';
    if (S.tags.some(x => x.toLowerCase() === t.toLowerCase())) return 'Такая отметка уже есть';
    if (S.tags.length >= MAX_TAGS) return `Можно до ${MAX_TAGS} отметок`;
    S.tags.push(t);
    return '';
  }
  function renameTag(i, raw) {
    const from = S.tags[i],
      to = cleanTag(raw);
    editingTag = -1;
    if (!to || to === from) return renderMarks();
    const existing = S.tags.findIndex((x, j) => j !== i && x.toLowerCase() === to.toLowerCase());
    const target = existing >= 0 ? S.tags[existing] : to;
    if (existing >= 0) S.tags.splice(i, 1);
    else S.tags[i] = to;
    for (const d of Object.values(S.days))
      if (d.t && d.t.includes(from)) d.t = [...new Set(d.t.map(x => (x === from ? target : x)))];
    commit();
  }
  function deleteTag(i) {
    const t = S.tags[i];
    S.tags.splice(i, 1);
    deletingTag = -1;
    for (const d of Object.values(S.days))
      if (d.t && d.t.includes(t)) {
        d.t = d.t.filter(x => x !== t);
        if (!d.t.length) delete d.t;
      }
    commit();
  }

  $('#tagman').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const i = +b.dataset.i;
    if (b.dataset.act === 'edit') [editingTag, deletingTag] = [i, -1];
    if (b.dataset.act === 'del') [editingTag, deletingTag] = [-1, i];
    if (b.dataset.act === 'cancel') [editingTag, deletingTag] = [-1, -1];
    if (b.dataset.act === 'del-yes') return deleteTag(i);
    renderMarks();
  });
  $('#tagman').addEventListener('submit', e => {
    e.preventDefault();
    renameTag(+e.target.dataset.rename, $('input', e.target).value);
  });
  $('#tagman').addEventListener('keydown', e => {
    if (e.key === 'Escape' && editingTag >= 0) {
      editingTag = -1;
      renderMarks();
    }
  });
  $('#addTagForm').addEventListener('submit', e => {
    e.preventDefault();
    const err = addTag($('#newTag').value);
    $('#tagErr').textContent = err;
    if (err) return;
    $('#newTag').value = '';
    commit();
  });
  $('#sugg').addEventListener('click', e => {
    const b = e.target.closest('[data-add]');
    if (b && !addTag(b.dataset.add)) commit();
  });
  $('#fields').addEventListener('change', e => {
    const f = e.target.dataset.f;
    if (!f) return;
    S.fields[f] = e.target.checked;
    commit();
  });

  /* =====================================================================
     Day editor (bottom sheet)
     ===================================================================== */
  let cur = null,
    tmp = {};
  const box = $('#box');

  function openSheet(sheet) {
    sheet.classList.add('open');
    document.documentElement.classList.add('lock');
    const b = $('.box', sheet);
    b.scrollTop = 0;
    b.style.transform = '';
  }
  function closeSheet(sheet) {
    sheet.classList.remove('open');
    sheet.style.background = '';
    $('.box', sheet).style.transform = '';
    if (!$$('.sheet.open').length) document.documentElement.classList.remove('lock');
    if (sheet.id === 'sh') cur = null;
  }

  function openDay(k) {
    cur = k;
    tmp = JSON.parse(JSON.stringify(S.days[k] || {}));
    tmp.t = tmp.t || [];
    const d = parseKey(k);
    $('#shT').textContent = `${d.getDate()} ${MONG[d.getMonth()]}, ${WDF[(d.getDay() + 6) % 7]}`;
    const mins = tmp.s != null ? Math.round(tmp.s * 60) : null;
    $('#ss').value = mins != null ? Math.floor(mins / 60) : '';
    $('#ssm').value = mins != null && mins % 60 ? mins % 60 : '';
    $('#sb').value = tmp.b || '';
    $('#sn').value = tmp.n || '';
    $('#nt').value = '';
    $('#se2').textContent = '';
    $('#sdel').hidden = !S.days[k];
    $('#fE').hidden = !S.fields.e;
    $('#fS').hidden = !S.fields.s;
    $('#fB').hidden = !S.fields.b;
    $('#fSleep').hidden = !S.fields.s && !S.fields.b;
    fillSheet();
    openSheet($('#sh'));
  }

  function fillSheet() {
    $('#sm').innerHTML = MOODS.map(
      (m, i) =>
        `<button class="m${i + 1} ${tmp.m === i + 1 ? 'on' : ''}" data-m="${i + 1}"><b>${i + 1}</b>${m}</button>`
    ).join('');
    $('#se').innerHTML = [1, 2, 3, 4, 5]
      .map(
        i =>
          `<button class="${tmp.e === i ? 'on' : ''}" data-e="${i}" aria-label="Энергия ${i}">${i}</button>`
      )
      .join('');
    $('#sx').classList.toggle('on', !!tmp.x);
    $('#sx').setAttribute('aria-pressed', String(!!tmp.x));
    // my marks, plus marks of this day that were removed from the list since
    const all = [...S.tags, ...tmp.t.filter(t => !S.tags.includes(t))];
    let h = all
      .map(
        t =>
          `<button class="${tmp.t.includes(t) ? 'on' : ''}" data-t="${esc(t)}">${esc(t)}</button>`
      )
      .join('');
    if (S.tags.length < 5)
      h += SUGGESTED.filter(t => !S.tags.includes(t))
        .slice(0, 8)
        .map(t => `<button class="sg" data-sg="${esc(t)}">+ ${esc(t)}</button>`)
        .join('');
    $('#sc').innerHTML = h;
  }

  $('#sm').onclick = e => {
    const b = e.target.closest('[data-m]');
    if (b) {
      tmp.m = +b.dataset.m;
      fillSheet();
    }
  };
  $('#se').onclick = e => {
    const b = e.target.closest('[data-e]');
    if (!b) return;
    const v = +b.dataset.e;
    tmp.e = tmp.e === v ? undefined : v;
    fillSheet();
  };
  $('#sc').onclick = e => {
    const b = e.target.closest('[data-t],[data-sg]');
    if (!b) return;
    if (b.dataset.sg) {
      // an idea becomes one of my marks and is selected for this day
      if (!addTag(b.dataset.sg)) {
        tmp.t.push(b.dataset.sg);
        saveLocal();
        queuePush();
      }
    } else {
      const t = b.dataset.t;
      tmp.t = tmp.t.includes(t) ? tmp.t.filter(x => x !== t) : [...tmp.t, t];
    }
    fillSheet();
  };
  function addTagFromSheet() {
    const t = cleanTag($('#nt').value);
    if (!t) return;
    const known = S.tags.find(x => x.toLowerCase() === t.toLowerCase());
    const err = known ? '' : addTag(t);
    if (err) return ($('#se2').textContent = err);
    const name = known || t;
    if (!tmp.t.includes(name)) tmp.t.push(name);
    $('#nt').value = '';
    $('#se2').textContent = '';
    fillSheet();
  }
  $('#ntb').onclick = addTagFromSheet;
  $('#nt').onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTagFromSheet();
    }
  };
  $('#sx').onclick = () => {
    tmp.x = !tmp.x;
    fillSheet();
  };
  $('#scl').onclick = () => closeSheet($('#sh'));
  $('#sh').onclick = e => {
    if (e.target.id === 'sh') closeSheet($('#sh'));
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if ($('#am').classList.contains('open')) closeSheet($('#am'));
    else if (cur) closeSheet($('#sh'));
  });

  $('#ssv').onclick = () => {
    if (!tmp.m) {
      $('#se2').textContent = 'Выбери настроение';
      return;
    }
    const o = { m: tmp.m };
    const old = S.days[cur] || {};
    // a field switched off keeps what was recorded before
    if (S.fields.e ? tmp.e : old.e) o.e = S.fields.e ? tmp.e : old.e;
    if (tmp.x) o.x = true;
    const bed = $('#sb').value;
    if (S.fields.b ? /^\d\d:\d\d$/.test(bed) : old.b) o.b = S.fields.b ? bed : old.b;
    if (S.fields.s) {
      const h = $('#ss').value.trim(),
        m = $('#ssm').value.trim();
      const total = Math.max(0, (+h || 0) * 60 + (+m || 0));
      if ((h !== '' || m !== '') && total > 0) o.s = Math.min(1440, Math.round(total)) / 60;
    } else if (old.s != null) o.s = old.s;
    if (tmp.t.length) o.t = tmp.t;
    const note = $('#sn').value.trim();
    if (note) o.n = note.slice(0, MAX_NOTE);
    S.days[cur] = o;
    closeSheet($('#sh'));
    commit();
  };
  $('#sdel').onclick = () => {
    delete S.days[cur];
    closeSheet($('#sh'));
    commit();
  };

  // swipe the sheet down to close it (when scrolled to the top)
  function swipeToClose(sheet) {
    const b = $('.box', sheet);
    let y0 = null,
      dy = 0,
      t0 = 0;
    b.addEventListener(
      'touchstart',
      e => {
        if (b.scrollTop > 0 || e.target.closest('textarea, input')) {
          y0 = null;
          return;
        }
        y0 = e.touches[0].clientY;
        dy = 0;
        t0 = Date.now();
        b.classList.remove('back');
      },
      { passive: true }
    );
    b.addEventListener(
      'touchmove',
      e => {
        if (y0 == null) return;
        dy = e.touches[0].clientY - y0;
        if (dy <= 0) {
          b.style.transform = '';
          return;
        }
        e.preventDefault();
        b.classList.add('drag');
        b.style.transform = `translateY(${dy}px)`;
        sheet.style.background = `rgb(10 8 20 / ${Math.max(0, 0.45 - dy / 800)})`;
      },
      { passive: false }
    );
    b.addEventListener('touchend', () => {
      if (y0 == null) return;
      b.classList.remove('drag');
      b.classList.add('back');
      const speed = dy / Math.max(1, Date.now() - t0);
      if (dy > 110 || (dy > 40 && speed > 0.5)) {
        b.style.transform = 'translateY(110%)';
        setTimeout(() => {
          b.classList.remove('back');
          closeSheet(sheet);
        }, 180);
      } else {
        b.style.transform = '';
        sheet.style.background = '';
      }
      y0 = null;
    });
  }
  swipeToClose($('#sh'));
  swipeToClose($('#am'));

  /* =====================================================================
     Navigation
     ===================================================================== */
  const openFrom = e => {
    const b = e.target.closest('[data-k]');
    if (b && !b.disabled) openDay(b.dataset.k);
  };
  $('#cal').onclick = openFrom;
  $('#year').onclick = openFrom;
  $('#notes').onclick = openFrom;
  $('#logToday').onclick = () => openDay(TODAY_KEY);
  $('#prev').onclick = () => {
    view.m--;
    if (view.m < 0) [view.m, view.y] = [11, view.y - 1];
    renderAll();
  };
  $('#next').onclick = () => {
    view.m++;
    if (view.m > 11) [view.m, view.y] = [0, view.y + 1];
    renderAll();
  };
  $('#tod').onclick = () => {
    view = { y: TODAY.getFullYear(), m: TODAY.getMonth() };
    renderAll();
  };
  // swipe the calendar left / right to change the month
  {
    const g = $('#cal'),
      still = matchMedia('(prefers-reduced-motion: reduce)');
    let x0 = null,
      y0 = 0;
    g.addEventListener(
      'touchstart',
      e => {
        x0 = e.touches[0].clientX;
        y0 = e.touches[0].clientY;
      },
      { passive: true }
    );
    g.addEventListener(
      'touchend',
      e => {
        if (x0 == null) return;
        const t = e.changedTouches[0],
          dx = t.clientX - x0,
          dy = t.clientY - y0;
        x0 = null;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        const b = dx < 0 ? $('#next') : $('#prev');
        if (b.disabled) return;
        b.click();
        if (!still.matches && g.animate)
          g.animate(
            [
              { transform: `translateX(${dx < 0 ? 40 : -40}px)`, opacity: 0.3 },
              { transform: 'none', opacity: 1 }
            ],
            { duration: 220, easing: 'ease-out' }
          );
      },
      { passive: true }
    );
  }
  $('#per').onclick = e => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    per = b.dataset.p;
    $$('#per button').forEach(x => x.classList.toggle('on', x === b));
    renderStats();
  };
  $('#q').oninput = renderNotes;

  /* =====================================================================
     Backup (export only) and delete everything
     ===================================================================== */
  const say = (text, cls = '') => {
    $('#ioe').className = 'msg ' + cls;
    $('#ioe').textContent = text;
  };
  const exportJson = () =>
    JSON.stringify({ days: S.days, tags: S.tags, fields: S.fields }, null, 1);

  $('#exp').onclick = () => {
    if (!navigator.clipboard) return say('Не получилось скопировать — нажми «Скачать файл»', 'bad');
    navigator.clipboard
      .writeText(exportJson())
      .then(() => say('Скопировано в буфер обмена', 'ok'))
      .catch(() => say('Не получилось скопировать — нажми «Скачать файл»', 'bad'));
  };
  $('#dl').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportJson()], { type: 'application/json' }));
    a.download = `mood-calendar-${TODAY_KEY}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  /* ВРЕМЕННО: перенос старых записей владельца из артефакта. Блок виден только по ссылке
     с ?import (в Telegram — через временную кнопку меню, см. tools/telegram-setup.cjs).
     Всё прочитанное проходит через normalize(): только числа и строки, уже заполненные дни
     не трогаются. Удалить этот блок и #impWrap в index.html после переноса. */
  if (new URLSearchParams(location.search).has('import')) {
    $('#impWrap').hidden = false;
    $('#impFile').onchange = async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      if (f.size > 2e6) return say('Файл слишком большой', 'bad');
      $('#io').value = await f.text();
      say('Файл прочитан — нажми «Перенести»');
    };
    $('#imp').onclick = () => {
      let d;
      try {
        d = JSON.parse($('#io').value);
      } catch (e) {
        return say('Не получилось прочитать файл', 'bad');
      }
      if (!d || typeof d !== 'object' || Array.isArray(d))
        return say('Это не похоже на резервную копию календаря', 'bad');
      const incoming = normalize({ days: d.days, tags: d.tags || [] });
      let n = 0,
        skipped = 0;
      for (const [k, v] of Object.entries(incoming.days)) {
        if (S.days[k]) skipped++;
        else {
          S.days[k] = v;
          n++;
        }
      }
      const used = Object.values(incoming.days).flatMap(x => x.t || []);
      for (const t of [...incoming.tags, ...used])
        if (!S.tags.includes(t) && S.tags.length < MAX_TAGS) S.tags.push(t);
      say(
        `Перенесено записей: ${n}` +
          (skipped ? `. Пропущено ${skipped} — эти дни уже заполнены` : ''),
        n ? 'ok' : ''
      );
      if (n || incoming.tags.length) commit();
    };
  }

  let wipeArmed = 0;
  $('#wipe').onclick = () => {
    if (Date.now() - wipeArmed > 5000) {
      wipeArmed = Date.now();
      $('#wipe').textContent = 'Точно удалить всё? Нажми ещё раз';
      setTimeout(() => ($('#wipe').textContent = 'Удалить все записи'), 5000);
      return;
    }
    wipeArmed = 0;
    const owner = S.owner;
    S = blank();
    S.owner = owner;
    $('#wipe').textContent = 'Удалить все записи';
    say('Все записи и отметки удалены.', 'ok');
    commit();
  };

  /* =====================================================================
     Start
     ===================================================================== */
  function renderAll() {
    renderCalendar();
    renderStats();
    renderYear();
    renderNotes();
    renderMarks();
  }

  // a copy that belongs to an account must not be shown before that account is confirmed
  if (S.owner && (TG ? !S.owner.startsWith('tg:') : S.owner.startsWith('tg:'))) S = blank();
  renderAll();
  if (!TG) startAccounts();
  else setStatus('Подключаюсь к облаку Telegram…');
})();

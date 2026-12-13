/* Календарь настроения внутри Telegram: бот открывает сайт как Mini App.
   Документация: https://core.telegram.org/bots/webapps
   Вне Telegram этот файл ничего не делает и ничего не загружает.
   В Telegram: на весь экран, без закрытия свайпом вниз (мешает листать окно дня),
   тема как в Telegram, а вместо аккаунта на нашем сервере дневник хранится в облаке Telegram
   (CloudStorage) под Telegram-аккаунтом — у каждого человека свой, на всех его устройствах. */
(() => {
  let inTg = /(^|&)tgWebApp/.test(location.hash.slice(1)) || !!window.TelegramWebviewProxy;
  try {
    // данные запуска есть в адресе только на первой странице; запоминаем для privacy.html и назад
    if (inTg) sessionStorage.setItem('moodcal.tg', '1');
    else inTg = sessionStorage.getItem('moodcal.tg') === '1';
  } catch (e) {
    /* приватный режим */
  }
  if (!inTg) return;

  document.documentElement.classList.add('tg');
  // в Telegram нет входа на наш сервер: дневник живёт в облаке Telegram (ниже)
  if (window.MOOD_CONFIG) {
    window.MOOD_CONFIG.supabaseUrl = '';
    window.MOOD_CONFIG.supabaseKey = '';
    window.MOOD_CONFIG.googleSignIn = false;
  }

  let W = null;
  const ver = v => {
    try {
      return !!W && W.isVersionAtLeast(v);
    } catch (e) {
      return false;
    }
  };

  function applyTheme() {
    const dark = W.colorScheme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const bg = dark ? '#14131c' : '#ffffff';
    try {
      if (ver('6.1')) {
        W.setHeaderColor(bg);
        W.setBackgroundColor(bg);
      }
      if (ver('7.10')) W.setBottomBarColor(bg);
    } catch (e) {
      /* старый Telegram */
    }
  }

  const ready = new Promise(ok => {
    const start = () => {
      W = (window.Telegram && window.Telegram.WebApp) || null;
      if (!W) return ok(false);
      try {
        W.ready();
        W.expand();
        applyTheme();
        W.onEvent('themeChanged', applyTheme);
        if (ver('7.7')) W.disableVerticalSwipes();
      } catch (e) {
        /* старый Telegram */
      }
      ok(true);
    };
    if (window.Telegram && window.Telegram.WebApp) return start();
    const s = document.createElement('script');
    s.src = 'https://telegram.org/js/telegram-web-app.js';
    s.onload = start;
    s.onerror = () => ok(false);
    document.head.appendChild(s);
  });

  // ссылки на другие сайты открываются во встроенном браузере Telegram
  document.addEventListener(
    'click',
    e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      const url = new URL(a.getAttribute('href'), location.href);
      if (!/^https?:$/.test(url.protocol) || url.origin === location.origin) return;
      e.preventDefault();
      try {
        if (W) W.openLink(url.href);
      } catch (err) {
        /* старый Telegram */
      }
    },
    true
  );

  /* Облако Telegram: до 1024 ключей на человека и бота, по 4096 символов,
     поэтому дневник режется на части cal_0, cal_1…, а cal_n хранит, сколько их. */
  const CHUNK = 4000;
  const cloudOk = () => !!W && !!W.CloudStorage && ver('6.9');
  const call = (fn, ...args) =>
    new Promise((ok, fail) => {
      try {
        W.CloudStorage[fn](...args, (err, val) => (err ? fail(err) : ok(val)));
      } catch (e) {
        fail(e);
      }
    });
  let lastN = 0;
  let chain = Promise.resolve();

  // → сохранённый текст, '' если ничего нет, null если облако недоступно
  async function cloudGet() {
    if (!(await ready) || !cloudOk()) return null;
    try {
      const n = parseInt(await call('getItem', 'cal_n'), 10);
      if (!(n > 0 && n <= 1000)) return '';
      const keys = Array.from({ length: n }, (_, i) => 'cal_' + i);
      const vals = (await call('getItems', keys)) || {};
      lastN = n;
      const parts = keys.map(k => vals[k]);
      return parts.every(p => typeof p === 'string') ? parts.join('') : null;
    } catch (e) {
      return null;
    }
  }

  // записи идут строго по очереди; промис отклоняется, если сохранить не удалось
  function cloudSet(text) {
    const run = async () => {
      if (!(await ready) || !cloudOk()) throw new Error('Облако Telegram недоступно');
      const parts = [];
      for (let i = 0; i < text.length; i += CHUNK) parts.push(text.slice(i, i + CHUNK));
      if (parts.length > 1000) throw new Error('Дневник слишком большой для облака Telegram');
      for (let i = 0; i < parts.length; i++) await call('setItem', 'cal_' + i, parts[i]);
      await call('setItem', 'cal_n', String(parts.length));
      if (lastN > parts.length) {
        const extra = Array.from(
          { length: lastN - parts.length },
          (_, i) => 'cal_' + (parts.length + i)
        );
        await call('removeItems', extra);
      }
      lastN = parts.length;
    };
    chain = chain.then(run, run);
    return chain;
  }

  const userId = () => {
    try {
      return String(
        (W && W.initDataUnsafe && W.initDataUnsafe.user && W.initDataUnsafe.user.id) || ''
      );
    } catch (e) {
      return '';
    }
  };

  // язык Telegram у этого человека, например 'ru' или 'en'
  const language = () => {
    try {
      return String((W && W.initDataUnsafe.user && W.initDataUnsafe.user.language_code) || '');
    } catch (e) {
      return '';
    }
  };

  window.MOOD_TG = { ready, cloudGet, cloudSet, userId, language };
})();

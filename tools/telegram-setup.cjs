// Настраивает Telegram-бота календаря через Bot API:   node tools/telegram-setup.cjs
// Токен берётся из TELEGRAM_BOT_TOKEN или вводится скрыто; он нигде не сохраняется и не печатается.
// Если токен утёк — выпусти новый: @BotFather → /revoke.
//
// Что делает:
//   - кнопка меню в чате открывает календарь (Mini App);
//   - имя, описание (видно в пустом чате до Start) и короткое описание (профиль) на русском,
//     украинском и английском; остальные языки получают английский;
//   - команды /start и /help на тех же языках;
//   - вебхук: сообщения боту идут на <SITE>/api/telegram (api/telegram.js). Ставится, только если
//     сервер уже знает токен (TELEGRAM_BOT_TOKEN на Vercel), иначе сообщения потеряются.
// Только в @BotFather: аватарка (/setuserpic) и главная Mini App с прямой ссылкой (/newapp).
//
// Проверить без токена, что будет отправлено:   node tools/telegram-setup.cjs --dry-run
const crypto = require('crypto');
const readline = require('readline');

const SITE = (process.env.SITE_URL || 'https://moodcal.vercel.app').replace(/\/$/, '');
const HOOK = SITE + '/api/telegram';
const BUTTON = '📅 Календарь'; // у кнопки меню один текст на все языки
// куда ведёт кнопка меню; временно можно указать другой адрес, например для переноса записей:
//   MENU_URL=https://moodcal.vercel.app/?import node tools/telegram-setup.cjs
// потом запустить скрипт ещё раз без MENU_URL, чтобы вернуть обычную кнопку
const MENU_URL = process.env.MENU_URL || SITE;

const NAME = {
  '': 'Mood calendar',
  ru: 'Календарь настроения',
  uk: 'Календар настрою'
};
const SHORT = {
  '': 'Log your mood every day with your own marks and see what makes days better.',
  ru: 'Отмечай настроение каждый день со своими отметками и смотри, что делает дни лучше.',
  uk: 'Позначай настрій щодня зі своїми позначками й дивись, що робить дні кращими.'
};
const FULL = {
  '':
    'A personal mood diary. Log how each day went, sleep and energy, add your own marks ' +
    '(sport, friends, work — whatever matters to you) and see which of them lift your mood.\n\n' +
    'The diary is kept in the Telegram cloud: only you can see it, on all your devices. Free, no ads. ' +
    'The calendar is in Russian for now.\n\nTap the button below to begin.',
  ru:
    'Личный дневник настроения. Отмечай, как прошёл день, сон и энергию, добавляй свои отметки ' +
    '(спорт, друзья, работа — что важно именно тебе) и смотри, что из этого поднимает настроение.\n\n' +
    'Дневник хранится в облаке Telegram: видишь его только ты, на всех своих устройствах. ' +
    'Бесплатно, без рекламы.\n\nНажми кнопку внизу, чтобы начать.',
  uk:
    'Особистий щоденник настрою. Позначай, як минув день, сон і енергію, додавай свої позначки ' +
    '(спорт, друзі, робота — що важливо саме тобі) й дивись, що з цього піднімає настрій.\n\n' +
    'Щоденник зберігається в хмарі Telegram: бачиш його лише ти, на всіх своїх пристроях. ' +
    'Безкоштовно, без реклами. Сам календар поки російською.\n\nНатисни кнопку внизу, щоб почати.'
};
const COMMANDS = {
  '': [
    ['start', 'Open the calendar'],
    ['help', 'How it works']
  ],
  ru: [
    ['start', 'Открыть календарь'],
    ['help', 'Как пользоваться']
  ],
  uk: [
    ['start', 'Відкрити календар'],
    ['help', 'Як користуватися']
  ]
};

// тот же секрет считает сервер (api/telegram.js → secretFor)
const secretFor = token =>
  crypto
    .createHash('sha256')
    .update('moodcal-webhook:' + token)
    .digest('hex')
    .slice(0, 48);

function calls() {
  const out = [
    [
      'setChatMenuButton',
      { menu_button: { type: 'web_app', text: BUTTON, web_app: { url: MENU_URL } } }
    ]
  ];
  for (const lang of Object.keys(NAME)) {
    const extra = lang ? { language_code: lang } : {};
    out.push(['setMyName', { name: NAME[lang], ...extra }]);
    out.push(['setMyShortDescription', { short_description: SHORT[lang], ...extra }]);
    out.push(['setMyDescription', { description: FULL[lang], ...extra }]);
    const commands = COMMANDS[lang].map(([command, description]) => ({ command, description }));
    out.push(['setMyCommands', { commands, ...extra }]);
  }
  return out;
}
function checkTexts() {
  const limits = [
    [NAME, 64, 'name'],
    [SHORT, 120, 'short'],
    [FULL, 512, 'description']
  ];
  for (const [texts, max, what] of limits)
    for (const [l, t] of Object.entries(texts))
      if (t.length > max) throw new Error(`${what} ${l || 'en'}: ${t.length} > ${max}`);
}
// 401: сервер работает и ждёт секрет Telegram; 503: нет токена на Vercel; 404: не задеплоен
async function serverState() {
  try {
    return (await fetch(HOOK)).status;
  } catch (e) {
    return 0;
  }
}
async function api(token, method, params) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: 'нет связи с api.telegram.org' };
  }
}
function askHidden(q) {
  return new Promise(ok => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl._writeToOutput = s => {
      if (s.startsWith(q)) process.stdout.write(s);
    };
    rl.question(q, a => {
      rl.close();
      process.stdout.write('\n');
      ok(a.trim());
    });
  });
}
const STATE = {
  401: 'работает',
  503: 'задеплоен, но на Vercel нет TELEGRAM_BOT_TOKEN',
  404: 'ещё не задеплоен'
};

(async () => {
  checkTexts();
  if (process.argv.includes('--dry-run')) {
    for (const [m, p] of calls()) console.log(m, JSON.stringify(p));
    console.log('setWebhook', JSON.stringify({ url: HOOK, secret_token: '<из токена>' }));
    console.log('\nсервер бота:', STATE[await serverState()] || 'нет связи');
    return console.log('тексты в порядке; ничего не отправлено');
  }
  const token =
    process.env.TELEGRAM_BOT_TOKEN || (await askHidden('Токен бота от @BotFather (скрыт): '));
  if (!token) return console.error('нет токена');
  const me = await api(token, 'getMe', {});
  if (!me.ok) return console.error('токен не принят:', me.description);
  console.log('бот: @' + me.result.username);
  for (const [m, p] of calls()) {
    const r = await api(token, m, p);
    console.log(r.ok ? 'ok  ' : 'ERR ', m, p.language_code || '', r.ok ? '' : r.description);
  }
  const st = await serverState();
  if (st !== 401)
    return console.log(
      `\nвебхук НЕ поставлен: сервер бота ${STATE[st] || 'недоступен'}. Исправь и запусти снова.`
    );
  const r = await api(token, 'setWebhook', {
    url: HOOK,
    secret_token: secretFor(token),
    allowed_updates: ['message'],
    drop_pending_updates: true
  });
  console.log(r.ok ? 'ok   setWebhook' : 'ERR  setWebhook ' + r.description);
  console.log('\nГотово. Открой https://t.me/' + me.result.username + ' и нажми Start.');
})();

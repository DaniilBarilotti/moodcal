// Вебхук Telegram-бота календаря: https://<сайт>/api/telegram (ставит tools/telegram-setup.cjs).
// Бот только отвечает на команды кнопкой, которая открывает календарь как Telegram Mini App.
// Он ничего не хранит: ни ID, ни сообщений. Сами записи живут в облаке Telegram (CloudStorage)
// у каждого пользователя свои.
// На Vercel нужна одна переменная окружения: TELEGRAM_BOT_TOKEN (от @BotFather).
import { createHash } from 'node:crypto';

export const SITE = (process.env.SITE_URL || 'https://moodcal.vercel.app').replace(/\/$/, '');

// тот же секрет считает tools/telegram-setup.cjs, когда ставит вебхук
export const secretFor = token =>
  createHash('sha256')
    .update('moodcal-webhook:' + token)
    .digest('hex')
    .slice(0, 48);

export const TX = {
  ru: {
    open: '📅 Открыть календарь',
    invite: '💌 Поделиться с другом',
    share: 'Отмечаю настроение каждый день и смотрю, что делает дни лучше. Попробуй 📅',
    start:
      'Привет! Это календарь настроения 📅\n\n' +
      'Каждый день отмечай, как он прошёл, сколько спал и что было — свои отметки ты придумываешь сам. ' +
      'Через пару недель станет видно, что поднимает настроение, а что тянет вниз.\n\n' +
      'Дневник хранится в облаке Telegram: видишь его только ты, на всех своих устройствах.\n\n' +
      'Нажми кнопку, чтобы начать.',
    help:
      'Как пользоваться 🧭\n' +
      '• Нажми на день в календаре и выбери настроение от 1 до 5.\n' +
      '• Добавь отметки — что было в этот день. Свой набор настраивается в разделе «Мои отметки».\n' +
      '• Звёздочкой ★ отмечай особенные дни.\n' +
      '• Ниже — статистика: что влияет на настроение, сон, лучшие дни недели.\n\n' +
      'Команды:\n/start — открыть календарь\n/help — эта справка',
    other: 'Нажми кнопку, чтобы открыть календарь 📅'
  },
  uk: {
    open: '📅 Відкрити календар',
    invite: '💌 Поділитися з другом',
    share: 'Щодня позначаю настрій і дивлюся, що робить дні кращими. Спробуй 📅',
    start:
      'Привіт! Це календар настрою 📅\n\n' +
      'Щодня позначай, як минув день, скільки спав і що було — свої позначки ти вигадуєш сам. ' +
      'За кілька тижнів стане видно, що піднімає настрій, а що тягне донизу.\n\n' +
      'Щоденник зберігається в хмарі Telegram: бачиш його лише ти, на всіх своїх пристроях. ' +
      'Сам календар російською.\n\nНатисни кнопку, щоб почати.',
    help:
      'Як користуватися 🧭\n' +
      '• Натисни на день у календарі й обери настрій від 1 до 5.\n' +
      '• Додай позначки — що було цього дня. Свій набір налаштовується в розділі «Мои отметки».\n' +
      '• Зірочкою ★ познач особливі дні.\n' +
      '• Нижче — статистика: що впливає на настрій, сон, найкращі дні тижня.\n\n' +
      'Команди:\n/start — відкрити календар\n/help — ця довідка',
    other: 'Натисни кнопку, щоб відкрити календар 📅'
  },
  en: {
    open: '📅 Open the calendar',
    invite: '💌 Share with a friend',
    share: 'I log my mood every day and see what makes days better. Try it 📅',
    start:
      'Hi! This is a mood calendar 📅\n\n' +
      'Log how each day went, how long you slept and what happened — you make up your own marks. ' +
      'In a couple of weeks you will see what lifts your mood and what drags it down.\n\n' +
      'Your diary is kept in the Telegram cloud: only you can see it, on all your devices. ' +
      'The calendar itself is in Russian for now.\n\nTap the button to begin.',
    help:
      'How it works 🧭\n' +
      '• Tap a day and pick a mood from 1 to 5.\n' +
      '• Add marks — what happened that day. Set up your own list under «Мои отметки».\n' +
      '• Star ★ the special days.\n' +
      '• Below are the stats: what affects your mood, sleep, best weekdays.\n\n' +
      'Commands:\n/start — open the calendar\n/help — this help',
    other: 'Tap the button to open your calendar 📅'
  }
};
export const lang = code => {
  const l = String(code || '')
    .slice(0, 2)
    .toLowerCase();
  if (TX[l]) return l;
  return ['be', 'kk', 'uz', 'ky', 'tg', 'az', 'hy', 'ka'].includes(l) ? 'ru' : 'en';
};

const keyboard = (t, botLink) => {
  const rows = [[{ text: t.open, web_app: { url: SITE } }]];
  if (botLink)
    rows.push([
      {
        text: t.invite,
        url:
          'https://t.me/share/url?url=' +
          encodeURIComponent(botLink) +
          '&text=' +
          encodeURIComponent(t.share)
      }
    ]);
  return { inline_keyboard: rows };
};

// → ответ на одно обновление или null; чистая функция, чтобы проверять без сети
export function reply(u, botLink) {
  const m = u && u.message;
  if (!m || !m.chat || m.chat.type !== 'private') return null;
  const t = TX[lang(m.from && m.from.language_code)];
  const cmd = String(m.text || '')
    .trim()
    .split(/[\s@]/)[0]
    .toLowerCase();
  const text = cmd === '/start' ? t.start : cmd === '/help' ? t.help : t.other;
  return { chat_id: m.chat.id, text, reply_markup: keyboard(t, botLink) };
}

// ссылка на бота для кнопки «Поделиться»; узнаём имя бота один раз на запуск функции
let botLinkPromise = null;
function botLink(token) {
  if (!botLinkPromise)
    botLinkPromise = fetch(`https://api.telegram.org/bot${token}/getMe`)
      .then(r => r.json())
      .then(r => (r.ok ? 'https://t.me/' + r.result.username : ''))
      .catch(() => {
        botLinkPromise = null;
        return '';
      });
  return botLinkPromise;
}

export default async function handler(req, res) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return res.status(503).send('bot is not set up');
  if (req.method !== 'POST' || req.headers['x-telegram-bot-api-secret-token'] !== secretFor(token))
    return res.status(401).send('forbidden');
  const out = reply(req.body || {}, await botLink(token));
  if (out)
    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(out)
      });
    } catch (e) {
      console.error('telegram:', (e && e.message) || e);
    }
  // всегда 200, иначе Telegram будет присылать то же обновление снова
  return res.status(200).json({ ok: true });
}

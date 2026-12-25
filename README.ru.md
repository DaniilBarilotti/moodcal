# Календарь настроения

[English version](README.md)

Личный дневник настроения: каждый день — цветная клетка. Отмечай настроение, энергию, сон и
**свои собственные отметки** (спорт, друзья, работа — что важно именно тебе), а статистика покажет,
что на самом деле влияет на дни.

Работает как сайт и как Telegram Mini App, на русском и английском (язык берётся из браузера
или Telegram, переключатель RU / EN — вверху страницы).

## Где хранятся данные

У каждого человека — только его собственный дневник:

| Где открыт        | Хранение                                                                         |
| ----------------- | -------------------------------------------------------------------------------- |
| Сайт, без входа   | только в этом браузере (`localStorage`)                                          |
| Сайт, после входа | Supabase, таблица `mood_diaries`; RLS-правила дают каждому только его строку     |
| Telegram Mini App | облако Telegram (`CloudStorage`) под Telegram-аккаунтом; наш сервер его не видит |

## Устройство

Без сборки и зависимостей — статические файлы и одна serverless-функция.

```
index.html, style.css, app.js   сайт
config.js                       адрес и publishable key Supabase
tg.js                           режим Telegram Mini App (тема, облако Telegram)
i18n.js                         тексты на русском и английском
api/telegram.js                 вебхук бота (Vercel Function): отвечает на /start и /help
tools/telegram-setup.cjs        настройка бота: имя, описания, команды, кнопка меню, вебхук
supabase/schema.sql             таблица и правила доступа
```

## Запуск локально

```
python -m http.server 5180
```

## Развёртывание

1. **Supabase.** SQL Editor → выполнить `supabase/schema.sql`. В Authentication → URL Configuration
   добавить адрес сайта в Redirect URLs.
2. **Vercel.** Импортировать репозиторий (Framework: Other, без сборки). Переменные окружения:
   - `TELEGRAM_BOT_TOKEN` — токен бота от @BotFather;
   - `SITE_URL` — адрес сайта, если он не `https://moodcal.vercel.app`.
3. **Telegram-бот.** Создать бота в @BotFather (`/newbot`), затем
   ```
   SITE_URL=https://<сайт> node tools/telegram-setup.cjs
   ```
   Скрипт спросит токен (скрыто), настроит бота и поставит вебхук.

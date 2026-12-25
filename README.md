# Mood calendar

A private mood diary: every day is a coloured square. Log your mood, energy, sleep and **your own marks** (sport, friends, work, whatever matters to you), and the statistics show what your good days have in common.

**[Open the calendar](https://moodcal.vercel.app)** · [Portfolio](https://daniilbarilotti.github.io/Portfolio/) · [Описание на русском](README.ru.md)

![Calendar for December 2026 with statistics](og.jpg)

It runs as a website and as a Telegram Mini App, in English and Russian. The language comes from the browser or Telegram and can be switched at the top of the page.

## Where the data is kept

Everyone sees only their own diary:

| Opened as | Storage |
| --- | --- |
| Website, signed out | only this browser (`localStorage`) |
| Website, signed in | Supabase, table `mood_diaries`; Row Level Security gives each person access to their own row only |
| Telegram Mini App | Telegram cloud (`CloudStorage`) of the Telegram account; the site's server never sees it |

## How it is built

Static files and one serverless function, no build step and no npm dependencies.

```
index.html, style.css, app.js   the site
config.js                       Supabase address and publishable key
tg.js                           Telegram Mini App mode (theme, Telegram cloud)
i18n.js                         texts in Russian and English
fonts/                          Unbounded and Manrope (SIL Open Font License), served locally
api/telegram.js                 bot webhook (Vercel Function), answers /start and /help
tools/telegram-setup.cjs        sets up the bot: name, descriptions, commands, menu button, webhook
supabase/schema.sql             table and access rules
```

The key in `config.js` is Supabase's publishable key, which is meant for the browser. Access is decided by the rules in `supabase/schema.sql`.

## Run locally

```bash
python -m http.server 5180
```

## Deploy

1. **Supabase:** run `supabase/schema.sql` in the SQL Editor. Add the site address under Authentication → URL Configuration → Redirect URLs.
2. **Vercel:** import the repository (Framework: Other, no build). Environment variables: `TELEGRAM_BOT_TOKEN` (from @BotFather) and `SITE_URL` if the address is not `https://moodcal.vercel.app`.
3. **Telegram bot:** create one with @BotFather, then run `SITE_URL=https://<site> node tools/telegram-setup.cjs`. The script asks for the token without showing it and sets the webhook.

## Limits

The statistics are simple averages over your own entries. They show what goes together, not what causes what, and they are not medical advice.

/* Аккаунты и облачное сохранение (Supabase).
   Оставь оба значения пустыми — сайт будет работать без аккаунтов, записи только в браузере.

   Как включить:
   1. Создай проект на supabase.com (или возьми существующий).
   2. В его SQL Editor запусти файл supabase/schema.sql из этой папки.
   3. Вставь ниже Project URL и *publishable* key (Project Settings → API Keys).
      Publishable key (начинается с "sb_publishable_") можно показывать в браузере.
      Никогда не клади сюда secret / service_role key.
   4. Authentication → URL Configuration → Redirect URLs: добавь адрес сайта (https://…/**). */
window.MOOD_CONFIG = {
  supabaseUrl: 'https://qfzaonwdahcwhfxkwhym.supabase.co',
  supabaseKey: 'sb_publishable_mjiYyWCAWTvirNmlAB1nlg_M9sIAnHh',
  // Кнопка «Войти через Google». Работает, только если провайдер Google включён в Supabase
  // (Authentication → Sign In / Providers → Google).
  googleSignIn: true
};

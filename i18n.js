/* Languages of the calendar: Russian and English.
   The language is the one picked with the RU / EN button (remembered in this browser),
   otherwise the language of Telegram or of the browser: Russian for ru / uk / be / kk, English
   for everything else.
   In HTML: data-i18n="key" sets the text, data-i18n-ph the placeholder, data-i18n-aria the
   aria-label. In code: MOOD_I18N.t('key', ...args). */
(() => {
  const RU_LIKE = ['ru', 'uk', 'be', 'kk', 'ky', 'uz', 'tg', 'az', 'hy', 'ka'];
  const STORE = 'moodcal.lang';

  const ru = {
    // lists
    moods: ['Ужасно', 'Плохо', 'Нормально', 'Хорошо', 'Отлично'],
    months: [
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
    ],
    monthsShort: [
      'Янв',
      'Фев',
      'Мар',
      'Апр',
      'Май',
      'Июн',
      'Июл',
      'Авг',
      'Сен',
      'Окт',
      'Ноя',
      'Дек'
    ],
    monthsOf: [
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
    ],
    weekdays: ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'],
    wd: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    suggested: [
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
    ],
    fields: {
      e: ['Энергия', 'Шкала от 1 до 5'],
      s: ['Сколько спал', 'Часы и минуты сна'],
      b: ['Во сколько лёг', 'Время отбоя']
    },
    decimal: ',',

    // dates
    dayMonth: (d, m) => `${d} ${ru.monthsOf[m]}`,
    dayMonthYear: (d, m, y) => `${d} ${ru.monthsOf[m]} ${y}`,
    sheetTitle: (d, m, wd) => `${d} ${ru.monthsOf[m]}, ${ru.weekdays[wd]}`,
    monthYear: (m, y) => `${ru.months[m]} ${y}`,
    hours: (h, m) => h + ' ч' + (m ? ' ' + m + ' мин' : ''),

    // page
    pageTitle: 'Календарь настроения',
    pageDesc:
      'Личный дневник настроения: отмечай, как прошёл день, добавляй свои отметки и смотри, что на самом деле влияет на настроение.',
    otherLang: 'EN',
    otherLangAria: 'Switch to English',
    signIn: 'Войти',
    prevMonth: 'Предыдущий месяц',
    nextMonth: 'Следующий месяц',
    today: 'Сегодня',
    logToday: 'Отметить сегодня',
    loading: 'Загрузка…',
    stats: 'Статистика',
    perM: 'Месяц',
    per90: '90 дней',
    perY: 'Год',
    perAll: 'Всё время',
    trendH: 'Динамика настроения',
    trendAria: 'График настроения по дням',
    trendNote: 'Точки — дни, линия — среднее за 7 дней.',
    distH: 'Как часто',
    wkH: 'По дням недели',
    tagsH: 'Что влияет (мои отметки)',
    tagsNote: 'Разница со средним за период. Бледные — меньше 3 записей.',
    sleepH: 'Сон и энергия',
    bedH: 'Во сколько ложишься',
    specialH: 'Особенные дни',
    notesH: 'Заметки',
    searchPh: 'Поиск по заметкам и отметкам',
    marksH: 'Мои отметки',
    marksNote:
      'То, что ты отмечаешь в днях: занятия, люди, события. Набор у каждого свой — добавляй, переименовывай и удаляй как удобно.',
    newTagPh: 'Новая отметка, например «Бег»',
    newTagAria: 'Новая отметка',
    add: 'Добавить',
    ideas: 'Идеи — нажми, чтобы добавить',
    fieldsH: 'Что записывать',
    fieldsNote: 'Настроение есть всегда. Остальное можно выключить, если не нужно.',
    wipe: 'Удалить все записи',
    privacy: 'Конфиденциальность',

    // day editor
    cancel: 'Отмена',
    delete: 'Удалить',
    save: 'Сохранить',
    mood: 'Настроение',
    energy: 'Энергия',
    energyAria: i => 'Энергия ' + i,
    special: 'Особенный день',
    specialHint: 'Для дней, которые хочется запомнить',
    wentToBed: 'Лёг спать',
    sleep: 'Сон',
    hShort: 'ч',
    minShort: 'мин',
    sleepHoursAria: 'Часы сна',
    sleepMinsAria: 'Минуты сна',
    whatHappened: 'Что было',
    ownMark: 'Своя отметка',
    noteLabel: 'Заметка (по желанию)',
    notePh: 'Что запомнилось, что повлияло…',
    pickMood: 'Выбери настроение',

    // sync status
    retry: 'Повторить',
    localWithAccounts:
      'Записи сейчас хранятся только в этом браузере. Войди, чтобы не потерять их и видеть на всех устройствах.',
    localOnly: 'Записи хранятся только в этом браузере.',
    loadingDiary: 'Загружаю дневник…',
    offline: 'Нет связи с сервером — записи пока только здесь.',
    saving: 'Сохраняю…',
    saveFailed: 'Не удалось сохранить — записи пока только здесь.',
    savedTg: 'Сохранено в облаке Telegram — дневник виден только тебе, на всех твоих устройствах.',
    savedAccount: 'Сохранено в аккаунте — дневник виден только тебе.',
    tgConnecting: 'Подключаюсь к облаку Telegram…',

    // account
    accountTitle: email => 'Аккаунт: ' + email,
    signInTitle: 'Войти, чтобы сохранять дневник в аккаунте',
    accountAria: email => 'Аккаунт ' + email,
    accountDialog: 'Аккаунт',
    close: 'Закрыть',
    account: 'Аккаунт',
    signedInAs: email => `Ты вошёл как <b>${email}</b>.`,
    accountNote:
      'Дневник сохраняется в аккаунте и открывается на любом устройстве, где ты войдёшь. Другие люди его не видят.',
    refresh: 'Обновить',
    signOut: 'Выйти',
    signOutNote: 'После выхода копия дневника удаляется из этого браузера, но остаётся в аккаунте.',
    deleteAccountNote: 'Удаление аккаунта навсегда стирает почту и дневник с сервера.',
    whatWeStore: 'Что мы храним',
    deleteAccount: 'Удалить аккаунт',
    delAccTitle: 'Удалить аккаунт?',
    delAccText: 'Почта и дневник навсегда удалятся с сервера. Это нельзя отменить.',
    deleting: 'Удаляю…',
    google: 'Войти через Google',
    orEmail: 'или по почте',
    createAccount: 'Создать аккаунт',
    signInNote:
      'Со входом дневник не потеряется и будет одинаковым на телефоне и компьютере. Видишь его только ты.',
    tabIn: 'Вход',
    tabUp: 'Регистрация',
    email: 'Почта',
    password: 'Пароль',
    passwordMin: ' (от 6 символов)',
    forgot: 'Забыл пароль',
    beforeSignIn: 'Записи, сделанные в этом браузере до входа, перенесутся в аккаунт.',
    newPassword: 'Новый пароль',
    newPasswordPh: 'Новый пароль (от 6 символов)',
    savePassword: 'Сохранить пароль',
    oneMoment: 'Секунду…',
    passwordChanged: 'Пароль изменён.',
    almostDone: 'Почти готово — открой ссылку из письма, которое мы отправили, и войди.',
    errInvalid: 'Неверная почта или пароль.',
    errRegistered: 'Такая почта уже зарегистрирована — попробуй войти.',
    errConfirm: 'Сначала подтверди почту по ссылке из письма.',
    errRate: 'Слишком много попыток. Подожди немного.',
    errGeneric: 'Что-то пошло не так. Попробуй ещё раз.',
    openingGoogle: 'Открываю Google…',
    typeEmailFirst: 'Сначала впиши почту выше.',
    resetSent: 'Если такой аккаунт есть, ссылка для сброса уже в пути.',
    done: 'Готово.',

    // calendar and stats
    specialSuffix: ', особенный день',
    legendNote: '• — есть заметка',
    legendSpecial: '— особенный день',
    corrFew: 'мало данных',
    corrNone: 'почти нет связи',
    corrPos: 'прямая',
    corrNeg: 'обратная',
    corrStrong: ', сильная',
    corrModerate: ', умеренная',
    findStart: 'Отмечай настроение каждый день — через несколько записей здесь появятся выводы.',
    findBest: (t, d) => `В дни с «${t}» настроение выше на ${d}`,
    findWorst: (t, d) => `Дни с «${t}» проходят хуже — на ${d} ниже среднего`,
    findAvg: (av, mood) => `Среднее настроение — ${av}, чаще всего «${mood}»`,
    kAvg: 'Среднее',
    kEntries: 'Записей',
    kOfDays: n => `из ${n} дн.`,
    kStreak: 'Серия',
    kInARow: 'дн. подряд',
    kBestDay: 'Лучший день',
    kSpecial: 'Особенных',
    kPeriod: 'за период',
    kBed: 'Отбой',
    kOnAvg: 'в среднем',
    noEntries: 'Нет записей за период.',
    noEntriesChart: 'Нет записей за этот период',
    avgShort: 'ср.',
    tagsEmpty: 'Добавляй свои отметки к дням — увидишь, что поднимает настроение.',
    sleepBuckets: ['Сон меньше 6 ч', 'Сон 6–8 ч', 'Сон 8+ ч'],
    sleepNeed: 'Нужен сон и запись на следующий день — тогда сравним.',
    sleepNote: 'Сон, записанный на день, сравнивается с настроением следующего дня.',
    avgSleep: 'Средний сон: ',
    avgEnergy: 'средняя энергия: ',
    of5: ' из 5',
    linkSleep: 'Связь сна и настроения: ',
    linkEnergy: 'энергии и настроения: ',
    bedBuckets: ['до 23:00', '23:00–00:59', '01:00–02:59', '3:00 и позже'],
    bedNote: (c, later) =>
      `Настроение на следующий день по времени отбоя. Связь отбоя и настроения: ${c}${
        later ? ' — чем позже ложишься, тем хуже следующий день' : ''
      }.`,
    bedEmpty: 'Указывай, во сколько лёг, — увидишь, как это влияет на день.',
    specialEmpty: 'Отмечай звездой самые лучшие дни — здесь будет видно, что их объединяет.',
    specialCount: (n, total, pct) => `<strong>${n}</strong> из ${total} записей — ${pct}%`,
    specialTags: 'Отметки, которые чаще всего бывают в такие дни. ',
    specialSleep: (a, b) => `Сон в ночь перед особенным днём: ${a} (в остальные ${b}). `,
    specialBed: (a, b) => `Отбой накануне: ${a} (в остальные ${b}).`,
    yearTitle: y => `${y} в пикселях`,
    notFound: 'Ничего не найдено.',
    notesEmpty: 'Заметок и особенных дней пока нет.',

    // my marks
    renameAria: 'Новое название',
    saveNameAria: 'Сохранить название',
    deleteAsk: (t, n) =>
      `Удалить «${t}»${n ? ` из ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'записи' : 'записей'}` : ''}?`,
    renameMarkAria: t => `Переименовать «${t}»`,
    deleteMarkAria: t => `Удалить «${t}»`,
    marksEmpty: 'Пока пусто. Добавь свои отметки ниже или выбери из идей.',
    errName: 'Впиши название',
    errExists: 'Такая отметка уже есть',
    errMax: n => `Можно до ${n} отметок`,

    // data
    wipeTitle: 'Удалить все записи?',
    wipeText: 'Все дни, заметки и твои отметки удалятся навсегда. Это нельзя отменить.',
    wipeYes: 'Удалить всё',
    wiped: 'Все записи и отметки удалены.'
  };

  const en = {
    moods: ['Awful', 'Bad', 'Okay', 'Good', 'Great'],
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December'
    ],
    monthsShort: [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec'
    ],
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    wd: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    suggested: [
      'Work',
      'Study',
      'Sport',
      'Friends',
      'Family',
      'Walk',
      'Rest',
      'Hobby',
      'Reading',
      'Games',
      'Date',
      'Travel',
      'Meditation',
      'Cleaning',
      'Stress',
      'Illness',
      'Alcohol',
      'Bad weather'
    ],
    fields: {
      e: ['Energy', 'A scale from 1 to 5'],
      s: ['Hours slept', 'Hours and minutes of sleep'],
      b: ['Bedtime', 'When you went to bed']
    },
    decimal: '.',

    dayMonth: (d, m) => `${en.months[m]} ${d}`,
    dayMonthYear: (d, m, y) => `${en.months[m]} ${d}, ${y}`,
    sheetTitle: (d, m, wd) => `${en.weekdays[wd]}, ${en.months[m]} ${d}`,
    monthYear: (m, y) => `${en.months[m]} ${y}`,
    hours: (h, m) => h + ' h' + (m ? ' ' + m + ' min' : ''),

    pageTitle: 'Mood calendar',
    pageDesc:
      'A personal mood diary: log how each day went, add your own marks and see what really affects your mood.',
    otherLang: 'RU',
    otherLangAria: 'Переключить на русский',
    signIn: 'Sign in',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    today: 'Today',
    logToday: 'Log today',
    loading: 'Loading…',
    stats: 'Statistics',
    perM: 'Month',
    per90: '90 days',
    perY: 'Year',
    perAll: 'All time',
    trendH: 'Mood over time',
    trendAria: 'Chart of mood by day',
    trendNote: 'Dots are days, the line is the 7-day average.',
    distH: 'How often',
    wkH: 'By weekday',
    tagsH: 'What affects it (my marks)',
    tagsNote: 'Difference from the period average. Faded: fewer than 3 entries.',
    sleepH: 'Sleep and energy',
    bedH: 'When you go to bed',
    specialH: 'Special days',
    notesH: 'Notes',
    searchPh: 'Search notes and marks',
    marksH: 'My marks',
    marksNote:
      'What you mark on your days: activities, people, events. Everyone has their own set — add, rename and delete as you like.',
    newTagPh: 'New mark, e.g. “Running”',
    newTagAria: 'New mark',
    add: 'Add',
    ideas: 'Ideas — tap to add',
    fieldsH: 'What to record',
    fieldsNote: 'Mood is always there. The rest can be switched off if you don’t need it.',
    wipe: 'Delete all entries',
    privacy: 'Privacy',

    cancel: 'Cancel',
    delete: 'Delete',
    save: 'Save',
    mood: 'Mood',
    energy: 'Energy',
    energyAria: i => 'Energy ' + i,
    special: 'Special day',
    specialHint: 'For the days you want to remember',
    wentToBed: 'Went to bed',
    sleep: 'Sleep',
    hShort: 'h',
    minShort: 'min',
    sleepHoursAria: 'Hours of sleep',
    sleepMinsAria: 'Minutes of sleep',
    whatHappened: 'What happened',
    ownMark: 'Your own mark',
    noteLabel: 'Note (optional)',
    notePh: 'What stood out, what affected the day…',
    pickMood: 'Pick a mood',

    retry: 'Retry',
    localWithAccounts:
      'Entries are only stored in this browser for now. Sign in to keep them safe and see them on all your devices.',
    localOnly: 'Entries are stored only in this browser.',
    loadingDiary: 'Loading your diary…',
    offline: 'No connection to the server — entries are only here for now.',
    saving: 'Saving…',
    saveFailed: 'Couldn’t save — entries are only here for now.',
    savedTg: 'Saved in the Telegram cloud — only you can see your diary, on all your devices.',
    savedAccount: 'Saved to your account — only you can see your diary.',
    tgConnecting: 'Connecting to the Telegram cloud…',

    accountTitle: email => 'Account: ' + email,
    signInTitle: 'Sign in to keep your diary in an account',
    accountAria: email => 'Account ' + email,
    accountDialog: 'Account',
    close: 'Close',
    account: 'Account',
    signedInAs: email => `Signed in as <b>${email}</b>.`,
    accountNote:
      'Your diary is saved to your account and opens on any device where you sign in. Nobody else can see it.',
    refresh: 'Refresh',
    signOut: 'Sign out',
    signOutNote:
      'After signing out, the copy of your diary is removed from this browser but stays in your account.',
    deleteAccountNote:
      'Deleting the account permanently erases your email and diary from the server.',
    whatWeStore: 'What we store',
    deleteAccount: 'Delete account',
    delAccTitle: 'Delete your account?',
    delAccText:
      'Your email and diary will be erased from the server for good. This cannot be undone.',
    deleting: 'Deleting…',
    google: 'Continue with Google',
    orEmail: 'or with email',
    createAccount: 'Create account',
    signInNote:
      'With an account your diary won’t get lost and will be the same on your phone and computer. Only you can see it.',
    tabIn: 'Sign in',
    tabUp: 'Sign up',
    email: 'Email',
    password: 'Password',
    passwordMin: ' (6+ characters)',
    forgot: 'Forgot password',
    beforeSignIn: 'Entries made in this browser before signing in will move into the account.',
    newPassword: 'New password',
    newPasswordPh: 'New password (6+ characters)',
    savePassword: 'Save password',
    oneMoment: 'One moment…',
    passwordChanged: 'Password changed.',
    almostDone: 'Almost there — open the link in the email we just sent, then sign in.',
    errInvalid: 'Wrong email or password.',
    errRegistered: 'This email is already registered — try signing in.',
    errConfirm: 'Confirm your email first with the link we sent.',
    errRate: 'Too many attempts. Please wait a bit.',
    errGeneric: 'Something went wrong. Please try again.',
    openingGoogle: 'Opening Google…',
    typeEmailFirst: 'Type your email above first.',
    resetSent: 'If that address has an account, a reset link is on its way.',
    done: 'Done.',

    specialSuffix: ', special day',
    legendNote: '• — has a note',
    legendSpecial: '— special day',
    corrFew: 'not enough data',
    corrNone: 'almost no link',
    corrPos: 'positive',
    corrNeg: 'negative',
    corrStrong: ', strong',
    corrModerate: ', moderate',
    findStart: 'Log your mood every day — after a few entries, findings will show up here.',
    findBest: (t, d) => `On days with “${t}” your mood is ${d} higher`,
    findWorst: (t, d) => `Days with “${t}” go worse — ${d} below average`,
    findAvg: (av, mood) => `Average mood is ${av}, most often “${mood}”`,
    kAvg: 'Average',
    kEntries: 'Entries',
    kOfDays: n => `of ${n} days`,
    kStreak: 'Streak',
    kInARow: 'days in a row',
    kBestDay: 'Best day',
    kSpecial: 'Special',
    kPeriod: 'this period',
    kBed: 'Bedtime',
    kOnAvg: 'on average',
    noEntries: 'No entries for this period.',
    noEntriesChart: 'No entries for this period',
    avgShort: 'avg',
    tagsEmpty: 'Add your own marks to days — you’ll see what lifts your mood.',
    sleepBuckets: ['Sleep under 6 h', 'Sleep 6–8 h', 'Sleep 8+ h'],
    sleepNeed: 'Log sleep and the next day too — then we can compare.',
    sleepNote: 'Sleep logged on a day is compared with the next day’s mood.',
    avgSleep: 'Average sleep: ',
    avgEnergy: 'average energy: ',
    of5: ' of 5',
    linkSleep: 'Sleep vs mood: ',
    linkEnergy: 'energy vs mood: ',
    bedBuckets: ['before 23:00', '23:00–00:59', '01:00–02:59', '3:00 or later'],
    bedNote: (c, later) =>
      `Next day’s mood by bedtime. Bedtime vs mood: ${c}${
        later ? ' — the later you go to bed, the worse the next day' : ''
      }.`,
    bedEmpty: 'Log when you went to bed — you’ll see how it affects your day.',
    specialEmpty: 'Star your best days — this is where you’ll see what they have in common.',
    specialCount: (n, total, pct) => `<strong>${n}</strong> of ${total} entries — ${pct}%`,
    specialTags: 'The marks that show up most on such days. ',
    specialSleep: (a, b) => `Sleep the night before a special day: ${a} (other days ${b}). `,
    specialBed: (a, b) => `Bedtime the night before: ${a} (other days ${b}).`,
    yearTitle: y => `${y} in pixels`,
    notFound: 'Nothing found.',
    notesEmpty: 'No notes or special days yet.',

    renameAria: 'New name',
    saveNameAria: 'Save name',
    deleteAsk: (t, n) => `Delete “${t}”${n ? ` from ${n} ${n === 1 ? 'entry' : 'entries'}` : ''}?`,
    renameMarkAria: t => `Rename “${t}”`,
    deleteMarkAria: t => `Delete “${t}”`,
    marksEmpty: 'Nothing here yet. Add your own marks below or pick from the ideas.',
    errName: 'Type a name',
    errExists: 'This mark already exists',
    errMax: n => `Up to ${n} marks`,

    wipeTitle: 'Delete all entries?',
    wipeText: 'All your days, notes and marks will be deleted for good. This cannot be undone.',
    wipeYes: 'Delete everything',
    wiped: 'All entries and marks deleted.'
  };
  en.monthsOf = en.months;

  const DICT = { ru, en };
  const fromCode = code =>
    RU_LIKE.includes(
      String(code || '')
        .slice(0, 2)
        .toLowerCase()
    )
      ? 'ru'
      : 'en';
  let chosen = '';
  try {
    chosen = localStorage.getItem(STORE) || '';
  } catch (e) {
    /* private mode */
  }
  let lang = DICT[chosen] ? chosen : fromCode(navigator.language);

  const t = (k, ...args) => {
    const v = k in DICT[lang] ? DICT[lang][k] : DICT.ru[k];
    return typeof v === 'function' ? v(...args) : v;
  };

  function apply(root = document) {
    document.documentElement.lang = lang;
    document.title = t(
      root.body && root.body.dataset.title ? root.body.dataset.title : 'pageTitle'
    );
    const desc = document.querySelector('meta[name=description]');
    if (desc) desc.content = t('pageDesc');
    root.querySelectorAll('[data-i18n]').forEach(el => (el.textContent = t(el.dataset.i18n)));
    root.querySelectorAll('[data-i18n-ph]').forEach(el => (el.placeholder = t(el.dataset.i18nPh)));
    root
      .querySelectorAll('[data-i18n-aria]')
      .forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
    root.querySelectorAll('[data-lang]').forEach(el => (el.hidden = el.dataset.lang !== lang));
  }

  window.MOOD_I18N = {
    t,
    apply,
    get lang() {
      return lang;
    },
    // a choice made with the button wins over the browser / Telegram language
    get chosen() {
      return !!DICT[chosen];
    },
    set(l, remember = true) {
      if (!DICT[l]) return;
      lang = l;
      if (remember) {
        chosen = l;
        try {
          localStorage.setItem(STORE, l);
        } catch (e) {
          /* private mode */
        }
      }
      apply();
    },
    fromCode
  };
})();

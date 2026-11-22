// Порция 2. Все переводы из монолита, побайтово, кроме трёх правок adv1Desc:
//   ru/kk/en: убрана стоматология, теперь только медицина и педиатрия.
// Object.assign-добавки из монолита влиты сюда же (subscriptionOn, confirmDelete*, auth*, card*).
import type { Locale } from '../../app/store.js';

export const I18N: Record<Locale, Record<string, string>> = {
      ru: {
        headerSubtitle: 'Портал подготовки студентов-медиков к НЦНЭ',
        login: 'Войти',
        logout: 'Выйти',
        pay: 'Оплатить',
        start: 'Начать подготовку',
        signIn: 'Вход',
        register: 'Регистрация',
        email: 'Email',
        password: 'Пароль',
        correctAnswer: 'Правильный ответ',
        yourAnswer: 'Ваш ответ',
        question: 'Вопрос',
        of: 'из',
        next: 'Далее »',
        finish: 'Завершить тест ✓',
        retry: 'Пройти ещё раз',
        mistakes: 'Разбор ошибок',
        backHome: '← На главную',
        back: '← Назад',
        chooseCollection: 'Выберите сборник',
        questionsCount: 'вопросов',
        availableBySub: 'Доступен по подписке',
        freeAccess: 'Бесплатный доступ',
        subscriptionActive: 'Подписка активна',
        subscriptionInactive: 'Подписка не активна',
        lightTheme: 'Светлая тема',
        darkTheme: 'Тёмная тема',
        loadingScreen: 'Загрузка экрана...',
        loadingSub: 'Синхронизация данных Protocol75',
        heroTitleHtml: 'Подготовка студентов-медиков к НЦНЭ',
        heroDesc: 'Вопросы в формате НЦНЭ для студентов-медиков 3 курса. Сборники по 50, полный симулятор на 150 вопросов и разбор каждой ошибки. На казахском и русском.',
        adv1Title: 'Вопросы в формате НЦНЭ',
        adv1Desc: 'Каждый ответ мы сверили, у многих есть пояснение. Новые вопросы добавляем по мере проверки.',
        adv2Title: 'Симулятор экзамена',
        adv2Desc: 'Можно пропустить вопрос и вернуться к нему, номера отвеченных видны сверху. Когда время выходит, тест завершается сам.',
        adv3Title: 'Разбор ошибок',
        adv3Desc: 'После теста видно каждый неверный ответ рядом с правильным и пояснение, если оно есть.',
        tariffLabel: 'Тариф',
        tariffTitle: 'Полный доступ к тестам',
        perMonth: '/ мес',
        tariffFeat1: 'Все сборники и симуляторы, без ограничения попыток',
        tariffFeat2: 'Статистика и прогресс по каждому сборнику',
        tariffFeat3: 'Новые вопросы по мере пополнения банка',
        offer: 'Оферта',
        privacy: 'Политика конфиденциальности',
        contacts: 'Контакты',
        adminLink: 'Админка →',
        answerSelected: '✓ Ответ выбран',
        answerNotSelected: 'Ответ не выбран',
        unansweredWarning: 'Ответ не выбран. Можно вернуться к этому вопросу позже — он отмечен в списке сверху.',
        finishWithUnanswered: 'Без ответа осталось вопросов: {n}. Всё равно завершить тест?\n\n«Отмена» — перейти к первому вопросу без ответа.',
        testFinished: 'Тестирование завершено',
        correctly: 'Правильно',
        noAnswerChosen: 'Ответ не выбран',
        adminPanelOverline: 'Панель управления',
        adminPanelTitle: 'Администрирование Protocol75',
        collectionsSection: '1. Сборники вопросов',
        createCollection: 'Создать новый сборник',
        specialty: 'Специальность',
        collection: 'Сборник',
        collectionsCol: 'Сборник(и)',
        questionsCol: 'Вопросов',
        action: 'Действие',
        delete: 'Удалить',
        create: 'Создать сборник',
        isFreeLabel: 'Бесплатный доступ (isFree)',
        addQuestionHeading: '2. Добавить вопросы в сборник',
        questionText: 'Текст вопроса',
        optionsLabel: 'Варианты ответа (5)',
        explanationLabel: 'Пояснение (необязательно)',
        correctAnswerLabel: 'Правильный ответ',
        addQuestionBtn: 'Добавить вопрос в сборник',
        questionsTableHeading: '3. Вопросы в базе',
        usersTableHeading: '5. Таблица пользователей',
        status: 'Статус',
        subToggleCol: 'Подписка активна / не активна',
        allCollections: 'Все сборники',
        optionPlaceholder: 'Вариант',
        manualValidationError: 'Заполните текст вопроса и все 5 вариантов ответа!',
        manualAddedSuccess: 'Вопрос успешно добавлен в выбранный сборник!',
        paymentTitle: 'Оплата подписки',
        paymentInc1: '• Все сборники вопросов к НЦНЭ',
        paymentInc2: '• Симуляторы экзамена на 150 вопросов',
        paymentInc3: '• Разбор ошибок после каждого теста',
        emptyCollectionNotice: 'В этом сборнике пока нет вопросов. Добавьте их через админ-панель.'
      },
      kk: {
        headerSubtitle: 'Медицина студенттерін НЦНЭ емтиханына дайындау порталы',
        login: 'Кіру',
        logout: 'Шығу',
        pay: 'Төлеу',
        start: 'Дайындықты бастау',
        signIn: 'Кіру',
        register: 'Тіркелу',
        email: 'Email',
        password: 'Құпия сөз',
        correctAnswer: 'Дұрыс жауап',
        yourAnswer: 'Сіздің жауабыңыз',
        question: 'Сұрақ',
        of: '/',
        next: 'Келесі »',
        finish: 'Тестті аяқтау ✓',
        retry: 'Қайта өту',
        mistakes: 'Қателерді талдау',
        backHome: '← Басты бетке',
        back: '← Артқа',
        chooseCollection: 'Жинақты таңдаңыз',
        questionsCount: 'сұрақ',
        availableBySub: 'Жазылым бойынша қолжетімді',
        freeAccess: 'Тегін қолжетімділік',
        subscriptionActive: 'Жазылым белсенді',
        subscriptionInactive: 'Жазылым белсенді емес',
        lightTheme: 'Жарық тақырып',
        darkTheme: 'Қараңғы тақырып',
        loadingScreen: 'Экран жүктелуде...',
        loadingSub: 'Protocol75 деректерін синхрондау',
        heroTitleHtml: 'Медицина студенттерін НЦНЭ-ге дайындау',
        heroDesc: '3 курс медицина студенттеріне арналған НЦНЭ форматындағы сұрақтар. 50 сұрақтық жинақтар, 150 сұрақтық толық симулятор және әр қатені талдау. Қазақ және орыс тілдерінде.',
        adv1Title: 'НЦНЭ форматындағы сұрақтар',
        adv1Desc: 'Әр жауапты тексердік, көбінде түсіндірме бар. Жаңа сұрақтарды тексерілген сайын қосамыз.',
        adv2Title: 'Емтихан симуляторы',
        adv2Desc: 'Сұрақты өткізіп, кейін оған оралуға болады, жауап берілгендердің нөмірлері жоғарыда көрінеді. Уақыт біткенде тест өзі аяқталады.',
        adv3Title: 'Қателерді талдау',
        adv3Desc: 'Тесттен кейін әр қате жауап дұрыс жауаппен қатар көрінеді, түсіндірме болса, ол да.',
        tariffLabel: 'Тариф',
        tariffTitle: 'Тесттерге толық қолжетімділік',
        perMonth: '/ ай',
        tariffFeat1: 'Барлық жинақтар мен симуляторлар, талпыныс саны шектелмейді',
        tariffFeat2: 'Әр жинақ бойынша статистика мен прогресс',
        tariffFeat3: 'Банк толыққан сайын жаңа сұрақтар',
        offer: 'Оферта',
        privacy: 'Құпиялылық саясаты',
        contacts: 'Байланыс',
        adminLink: 'Админка →',
        answerSelected: '✓ Жауап таңдалды',
        answerNotSelected: 'Жауап таңдалмады',
        unansweredWarning: 'Жауап таңдалмады. Бұл сұраққа кейін оралуға болады — ол жоғарғы тізімде белгіленген.',
        finishWithUnanswered: 'Жауапсыз қалған сұрақтар: {n}. Тестті бәрібір аяқтау керек пе?\n\n«Болдырмау» — жауапсыз бірінші сұраққа өту.',
        testFinished: 'Тестілеу аяқталды',
        correctly: 'Дұрыс жауап',
        noAnswerChosen: 'Жауап таңдалмады',
        adminPanelOverline: 'Басқару панелі',
        adminPanelTitle: 'Protocol75 әкімшілік панелі',
        collectionsSection: '1. Сұрақтар жинағы',
        createCollection: 'Жаңа жинақ құру',
        specialty: 'Мамандық',
        collection: 'Жинақ',
        collectionsCol: 'Жинақ(тар)',
        questionsCol: 'Сұрақтар',
        action: 'Әрекет',
        delete: 'Жою',
        create: 'Жинақ құру',
        isFreeLabel: 'Тегін қолжетімділік (isFree)',
        addQuestionHeading: '2. Жинаққа сұрақтар қосу',
        questionText: 'Сұрақ мәтіні',
        optionsLabel: 'Жауап нұсқалары (5)',
        explanationLabel: 'Түсіндірме (міндетті емес)',
        correctAnswerLabel: 'Дұрыс жауап',
        addQuestionBtn: 'Жинаққа сұрақ қосу',
        questionsTableHeading: '3. Базадағы сұрақтар',
        usersTableHeading: '5. Пайдаланушылар кестесі',
        status: 'Мәртебе',
        subToggleCol: 'Жазылым белсенді / белсенді емес',
        allCollections: 'Барлық жинақтар',
        optionPlaceholder: 'Нұсқа',
        manualValidationError: 'Сұрақ мәтінін және барлық 5 жауап нұсқасын толтырыңыз!',
        manualAddedSuccess: 'Сұрақ таңдалған жинаққа сәтті қосылды!',
        paymentTitle: 'Жазылымды төлеу',
        paymentInc1: '• НЦНЭ-ге арналған барлық сұрақ жинақтары',
        paymentInc2: '• 150 сұрақтық емтихан симуляторлары',
        paymentInc3: '• Әр тесттен кейін қателерді талдау',
        emptyCollectionNotice: 'Бұл жинақта әзірге сұрақтар жоқ. Оларды әкімші панелі арқылы қосыңыз.'
      },
      en: {
        headerSubtitle: 'Portal for medical students preparing for the NCIE exam',
        login: 'Sign In',
        logout: 'Log Out',
        pay: 'Pay Now',
        start: 'Start Preparation',
        signIn: 'Sign In',
        register: 'Register',
        email: 'Email',
        password: 'Password',
        correctAnswer: 'Correct Answer',
        yourAnswer: 'Your Answer',
        question: 'Question',
        of: 'of',
        next: 'Next »',
        finish: 'Finish Test ✓',
        retry: 'Try Again',
        mistakes: 'Review Mistakes',
        backHome: '← Back to Home',
        back: '← Back',
        chooseCollection: 'Choose a Collection',
        questionsCount: 'questions',
        availableBySub: 'Available with subscription',
        freeAccess: 'Free access',
        subscriptionActive: 'Subscription active',
        subscriptionInactive: 'Subscription inactive',
        lightTheme: 'Light theme',
        darkTheme: 'Dark theme',
        loadingScreen: 'Loading screen...',
        loadingSub: 'Synchronizing Protocol75 data',
        heroTitleHtml: 'NCIE prep for medical students',
        heroDesc: 'NCIE-format questions for 3rd-year medical students. 50-question collections, a full 150-question simulator and a review of every mistake. In Kazakh and Russian.',
        adv1Title: 'NCIE-style questions',
        adv1Desc: 'We checked every answer; many come with an explanation. New questions are added once they are checked.',
        adv2Title: 'Exam simulator',
        adv2Desc: 'Skip a question and come back to it later; answered numbers are marked at the top. When time runs out, the test ends by itself.',
        adv3Title: 'Mistake review',
        adv3Desc: 'After the test you see each wrong answer next to the right one, with an explanation where there is one.',
        tariffLabel: 'Plan',
        tariffTitle: 'Full access to tests',
        perMonth: '/ mo',
        tariffFeat1: 'All collections and simulators, unlimited attempts',
        tariffFeat2: 'Statistics and progress for every collection',
        tariffFeat3: 'New questions as the bank grows',
        offer: 'Terms of Offer',
        privacy: 'Privacy Policy',
        contacts: 'Contacts',
        adminLink: 'Admin Panel →',
        answerSelected: '✓ Answer selected',
        answerNotSelected: 'No answer selected',
        unansweredWarning: 'No answer selected. You can come back to this question later — it is marked in the list above.',
        finishWithUnanswered: 'Unanswered questions: {n}. Finish the test anyway?\n\n“Cancel” — go to the first unanswered question.',
        testFinished: 'Test Completed',
        correctly: 'Correct',
        noAnswerChosen: 'No answer selected',
        adminPanelOverline: 'Control Panel',
        adminPanelTitle: 'Protocol75 Administration',
        collectionsSection: '1. Question Collections',
        createCollection: 'Create New Collection',
        specialty: 'Specialty',
        collection: 'Collection',
        collectionsCol: 'Collection(s)',
        questionsCol: 'Questions',
        action: 'Action',
        delete: 'Delete',
        create: 'Create Collection',
        isFreeLabel: 'Free Access (isFree)',
        addQuestionHeading: '2. Add Questions to Collection',
        questionText: 'Question Text',
        optionsLabel: 'Answer Options (5)',
        explanationLabel: 'Explanation (optional)',
        correctAnswerLabel: 'Correct Answer',
        addQuestionBtn: 'Add Question to Collection',
        questionsTableHeading: '3. Questions in Bank',
        usersTableHeading: '5. Users Table',
        status: 'Status',
        subToggleCol: 'Subscription Active / Inactive',
        allCollections: 'All Collections',
        optionPlaceholder: 'Option',
        manualValidationError: 'Please fill in the question text and all 5 answer options!',
        manualAddedSuccess: 'Question successfully added to the selected collection!',
        paymentTitle: 'Subscription Payment',
        paymentInc1: '• Every NCIE question collection',
        paymentInc2: '• 150-question exam simulators',
        paymentInc3: '• Mistake review after every test',
        emptyCollectionNotice: 'This collection has no questions yet. Add questions via the Admin Panel.'
      }
    };

Object.assign(I18N.ru, { subscriptionOn: 'Вкл', subscriptionOff: 'Выкл', confirmDeleteCollection: 'Удалить сборник? Вопросы, которые останутся без сборников, станут сиротами и будут видны только в админке.', confirmDeleteQuestion: 'Удалить этот вопрос?', adminAccessDenied: 'Доступ в админку только для администратора. Войдите как admin@medaccred.kz.', googleNotConnected: 'Вход через Google не подключён в демо-режиме. Используйте email и пароль.', authWrongPassword: 'Неверный email или пароль.', authUserExists: 'Пользователь с таким email уже существует. Войдите.', authRegistered: 'Регистрация успешна. Вы вошли.', selectCollectionFirst: 'Сначала выберите целевой сборник!', cardInvalid: 'Проверьте номер карты, срок и CVC.', cardExpired: 'Срок действия карты истёк.' });
Object.assign(I18N.kk, { subscriptionOn: 'Қосулы', subscriptionOff: 'Өшірулі', confirmDeleteCollection: 'Жинақты жою керек пе? Жинақсыз қалған сұрақтар тек әкімші панелінде көрінеді.', confirmDeleteQuestion: 'Осы сұрақты жою керек пе?', adminAccessDenied: 'Әкімші панеліне тек әкімші кіре алады. admin@medaccred.kz ретінде кіріңіз.', googleNotConnected: 'Демо-режимде Google арқылы кіру қосылмаған. Email мен құпия сөзді пайдаланыңыз.', authWrongPassword: 'Email немесе құпия сөз қате.', authUserExists: 'Мұндай email бар пайдаланушы бар. Кіріңіз.', authRegistered: 'Тіркелу сәтті өтті. Сіз кірдіңіз.', selectCollectionFirst: 'Алдымен мақсатты жинақты таңдаңыз!', cardInvalid: 'Карта нөмірін, мерзімін және CVC кодын тексеріңіз.', cardExpired: 'Картаның мерзімі өтіп кеткен.' });
Object.assign(I18N.en, { subscriptionOn: 'On', subscriptionOff: 'Off', confirmDeleteCollection: 'Delete this collection? Questions left without a collection will only be visible in admin.', confirmDeleteQuestion: 'Delete this question?', adminAccessDenied: 'Admin panel is for administrators only. Sign in as admin@medaccred.kz.', googleNotConnected: 'Google sign-in is not connected in demo mode. Use email and password.', authWrongPassword: 'Wrong email or password.', authUserExists: 'A user with this email already exists. Please sign in.', authRegistered: 'Registration successful. You are signed in.', selectCollectionFirst: 'Select a target collection first!', cardInvalid: 'Check the card number, expiry and CVC.', cardExpired: 'Card is expired.' });

export const UI_EXTRA: Record<Locale, Record<string, string>> = {
      ru: {
        navHome: 'Главная', navCollections: 'Мини-НЦНЭ', navPayment: 'Подписка', navAdmin: 'Админка',
        benefitsHeading: 'Что есть на Protocol75',
        authGoogle: 'Войти через Google', authErrorDemo: 'Проверить сообщение об ошибке',
        paymentIncluded: 'Что входит:', paymentDuration: 'Срок доступа: 30 дней',
        paymentDemo: 'Проверка статусов:', demoControls: 'Демо-контроль состояний:',
        demoLoader: 'Загрузка экрана', demoError: 'Экран ошибки', demoSubscription: 'Переключить подписку',
        testExit: 'Выйти', statusWaiting: 'Статус: Ожидание', statusSuccess: 'Статус: Успешно',
        statusError: 'Статус: Ошибка', payWait: 'Ожидание', paySuccess: 'Успешно', payError: 'Ошибка',
        noQuestions: 'В этом разделе пока нет сборников.', errorRetry: 'Повторить', errorHome: 'На главную'
      },
      kk: {
        navHome: 'Басты бет', navCollections: 'Мини-НЦНЭ', navPayment: 'Жазылым', navAdmin: 'Әкімші панелі',
        benefitsHeading: 'Protocol75-те не бар',
        authGoogle: 'Google арқылы кіру', authErrorDemo: 'Қате хабарламасын тексеру',
        paymentIncluded: 'Құрамына кіреді:', paymentDuration: 'Қолжетімділік мерзімі: 30 күн',
        paymentDemo: 'Мәртебелерді тексеру:', demoControls: 'Күйді демо-бақылау:',
        demoLoader: 'Экранды жүктеу', demoError: 'Қате экраны', demoSubscription: 'Жазылымды ауыстыру',
        testExit: 'Шығу', statusWaiting: 'Мәртебе: Күтілуде', statusSuccess: 'Мәртебе: Сәтті',
        statusError: 'Мәртебе: Қате', payWait: 'Күтілуде', paySuccess: 'Сәтті', payError: 'Қате',
        noQuestions: 'Бұл бөлімде әзірге жинақтар жоқ.', errorRetry: 'Қайталау', errorHome: 'Басты бетке'
      },
      en: {
        navHome: 'Home', navCollections: 'Mini-NCIE', navPayment: 'Subscription', navAdmin: 'Admin',
        benefitsHeading: 'What Protocol75 has',
        authGoogle: 'Continue with Google', authErrorDemo: 'Preview error message',
        paymentIncluded: 'Included:', paymentDuration: 'Access period: 30 days',
        paymentDemo: 'Status preview:', demoControls: 'Demo state controls:',
        demoLoader: 'Loading screen', demoError: 'Error screen', demoSubscription: 'Toggle subscription',
        testExit: 'Exit', statusWaiting: 'Status: Pending', statusSuccess: 'Status: Successful',
        statusError: 'Status: Error', payWait: 'Pending', paySuccess: 'Successful', payError: 'Error',
        noQuestions: 'There are no collections in this section yet.', errorRetry: 'Retry', errorHome: 'Home'
      }
    };

// Главная страница (дизайн 2026-11)
Object.assign(UI_EXTRA.ru, {
  heroEyebrow: 'НЦНЭ · медицина и педиатрия', heroExamBtn: 'Симулятор экзамена', heroNote: 'Пробники — бесплатно и без регистрации',
  stat1Label: 'вопросов и минут — как на экзамене', stat2Label: 'язык меняется прямо во время теста', stat3Label: 'пробники открыты всем',
  bugReport: 'Сообщить об ошибке',
  signupHintTitle: 'Впервые здесь?', signupHintCta: 'Создать аккаунт', signupHintLater: 'Позже',
  signupHintText: 'Пробники открыты без регистрации. Аккаунт нужен для полного доступа и сохранения результатов.',
  hiddenColBadge: 'Скрыт', hiddenColHint: 'Сборник скрыт: его видят только админы',
  aboutEyebrow: 'О проекте', aboutTitle: 'Сделано студентами для студентов',
  aboutText1: 'Мы сами недавно готовились к НЦНЭ. Вопросы были разбросаны по десяткам файлов, у половины не было ответов, а до экзамена оставалась пара недель. Поэтому мы собрали всё в одном месте.',
  aboutText2: 'Сайт не заменяет учебники и лекции. Он помогает проверить себя, найти слабые темы и привыкнуть к формату теста до экзамена.',
  aboutSign: 'Команда Protocol75',
  howTitle: 'Как начать',
  how1Title: 'Пройдите пробник', how1Desc: 'Так вы увидите, какие вопросы будут и как устроен тест.',
  how2Title: 'Зарегистрируйтесь', how2Desc: 'Аккаунт работает на телефоне и компьютере. VIP-доступ открывает администратор.',
  how3Title: 'Тренируйтесь', how3Desc: 'Сначала сборники по темам, ближе к экзамену — полный симулятор. Прогресс виден в профиле.',
});
Object.assign(UI_EXTRA.kk, {
  heroEyebrow: 'НЦНЭ · медицина және педиатрия', heroExamBtn: 'Емтихан симуляторы', heroNote: 'Сынақ тесттер — тегін әрі тіркелусіз',
  stat1Label: 'сұрақ пен минут — емтихандағыдай', stat2Label: 'тіл тест кезінде ауысады', stat3Label: 'сынақ тесттер бәріне ашық',
  bugReport: 'Қате туралы хабарлау',
  signupHintTitle: 'Мұнда алғаш рет пе?', signupHintCta: 'Аккаунт ашу', signupHintLater: 'Кейін',
  signupHintText: 'Сынақ тесттер тіркелусіз ашық. Толық қолжетімділік пен нәтижелерді сақтау үшін аккаунт керек.',
  hiddenColBadge: 'Жасырын', hiddenColHint: 'Жинақ жасырылған: оны тек әкімшілер көреді',
  aboutEyebrow: 'Жоба туралы', aboutTitle: 'Студенттер жасаған, студенттер үшін',
  aboutText1: 'Біз де жақында ғана НЦНЭ-ге дайындалдық. Сұрақтар ондаған файлға шашылған, жартысының жауабы жоқ еді, ал емтиханға бірнеше апта ғана қалған. Сондықтан бәрін бір жерге жинадық.',
  aboutText2: 'Сайт оқулықтар мен дәрістерді алмастырмайды. Ол өзіңізді тексеруге, әлсіз тақырыптарды табуға және емтиханға дейін тест форматына үйренуге көмектеседі.',
  aboutSign: 'Protocol75 командасы',
  howTitle: 'Қалай бастау керек',
  how1Title: 'Сынақ тестті тапсырыңыз', how1Desc: 'Қандай сұрақтар болатынын және тест қалай құрылғанын көресіз.',
  how2Title: 'Тіркеліңіз', how2Desc: 'Аккаунт телефонда да, компьютерде де жұмыс істейді. VIP қолжетімділікті әкімші ашады.',
  how3Title: 'Жаттығыңыз', how3Desc: 'Алдымен тақырып бойынша жинақтар, емтиханға жақын — толық симулятор. Прогресс профильде көрінеді.',
});
Object.assign(UI_EXTRA.en, {
  heroEyebrow: 'NCIE · medicine & pediatrics', heroExamBtn: 'Exam simulator', heroNote: 'Practice tests — free, no sign-up',
  stat1Label: 'questions and minutes — as on the exam', stat2Label: 'switch language right during the test', stat3Label: 'practice tests open to everyone',
  bugReport: 'Report a bug',
  signupHintTitle: 'New here?', signupHintCta: 'Create account', signupHintLater: 'Later',
  signupHintText: 'Practice tests are open without sign-up. An account gives full access and saves your results.',
  hiddenColBadge: 'Hidden', hiddenColHint: 'This set is hidden: only admins can see it',
  aboutEyebrow: 'About', aboutTitle: 'Made by students, for students',
  aboutText1: 'We prepared for the NCIE not long ago. The questions were scattered across dozens of files, half had no answers, and the exam was two weeks away. So we put it all in one place.',
  aboutText2: 'The site does not replace textbooks or lectures. It helps you test yourself, find weak topics and get used to the test format before exam day.',
  aboutSign: 'The Protocol75 team',
  howTitle: 'How to start',
  how1Title: 'Try a practice test', how1Desc: 'You will see what the questions look like and how the test works.',
  how2Title: 'Sign up', how2Desc: 'Your account works on phone and computer. An administrator enables VIP access.',
  how3Title: 'Practice', how3Desc: 'Start with topic collections, then take the full simulator closer to the exam. Your progress is in your profile.',
});

// Регистрация и вход через сервер
Object.assign(I18N.ru, {
  authOr: 'или', authGooglePopupBlocked: 'Браузер заблокировал окно Google. Разрешите всплывающие окна для этого сайта и нажмите ещё раз.', authGooglePasswordAccount: 'Этот email уже зарегистрирован с паролем. Войдите по email и паролю.',
  adminAccessDenied: 'Админ-панель доступна только администраторам. Войдите под своим админ-аккаунтом.',
  authName: 'Имя', authLogin: 'Email или логин', authPassword2: 'Повторите пароль', authPasswordHint: 'Минимум 8 символов.',
  authNameInvalid: 'Введите имя (минимум 2 буквы).', authEmailInvalid: 'Введите корректный email.', authPasswordShort: 'Пароль — минимум 8 символов.',
  authPasswordMismatch: 'Пароли не совпадают.', authLoginEmpty: 'Введите email или логин и пароль.', authWrongPassword: 'Неверный логин или пароль.',
  authUserExists: 'Пользователь с таким email уже есть. Войдите.', authTooMany: 'Слишком много попыток. Подождите 15 минут.',
  authNetwork: 'Нет связи с сервером. Проверьте интернет.', authDeviceNote: 'Один аккаунт — одно устройство: при входе на новом устройстве на старом произойдёт выход.',
  sessionReplacedTitle: 'Вы вышли из аккаунта', sessionReplacedBody: 'В ваш аккаунт вошли с другого устройства. Один аккаунт работает только на одном устройстве. Если это были не вы — войдите снова и смените пароль.',
  paymentManual: 'Онлайн-оплата скоро появится. Сейчас доступ открывает администратор: напишите ему, и он включит подписку для вашего аккаунта.',
  authForgot: 'Забыли пароль?', authResetNeedEmail: 'Введите email, на который зарегистрирован аккаунт, и нажмите «Забыли пароль?» ещё раз.',
  authResetSent: 'Письмо со ссылкой для нового пароля отправлено. Проверьте почту (и папку «Спам»).',
  authVerifySent: 'Аккаунт создан. Мы отправили письмо на {email} — откройте ссылку из письма, чтобы подтвердить почту, и затем войдите. Письма нет — проверьте папку «Спам».',
  authVerifyNeeded: 'Почта ещё не подтверждена. Мы снова отправили письмо на {email} — откройте ссылку из письма и войдите ещё раз. Письма нет — проверьте папку «Спам».',
});
Object.assign(I18N.kk, {
  authOr: 'немесе', authGooglePopupBlocked: 'Браузер Google терезесін бұғаттады. Осы сайт үшін қалқымалы терезелерге рұқсат беріп, қайта басыңыз.', authGooglePasswordAccount: 'Бұл email құпия сөзбен тіркелген. Email мен құпия сөз арқылы кіріңіз.',
  adminAccessDenied: 'Әкімші панелі тек әкімшілерге қолжетімді. Әкімші аккаунтыңызбен кіріңіз.',
  authName: 'Аты', authLogin: 'Email немесе логин', authPassword2: 'Құпия сөзді қайталаңыз', authPasswordHint: 'Кемінде 8 таңба.',
  authNameInvalid: 'Атыңызды енгізіңіз (кемінде 2 әріп).', authEmailInvalid: 'Дұрыс email енгізіңіз.', authPasswordShort: 'Құпия сөз — кемінде 8 таңба.',
  authPasswordMismatch: 'Құпия сөздер сәйкес емес.', authLoginEmpty: 'Email немесе логин мен құпия сөзді енгізіңіз.', authWrongPassword: 'Логин немесе құпия сөз қате.',
  authUserExists: 'Мұндай email бар пайдаланушы бар. Кіріңіз.', authTooMany: 'Тым көп әрекет. 15 минут күтіңіз.',
  authNetwork: 'Сервермен байланыс жоқ. Интернетті тексеріңіз.', authDeviceNote: 'Бір аккаунт — бір құрылғы: жаңа құрылғыдан кірсеңіз, ескісінен шығып кетесіз.',
  sessionReplacedTitle: 'Сіз аккаунттан шықтыңыз', sessionReplacedBody: 'Аккаунтыңызға басқа құрылғыдан кірді. Бір аккаунт тек бір құрылғыда жұмыс істейді. Бұл сіз болмасаңыз — қайта кіріп, құпия сөзді ауыстырыңыз.',
  paymentManual: 'Онлайн төлем жақында қосылады. Қазір қолжетімділікті әкімші ашады: оған жазыңыз, ол аккаунтыңызға жазылымды қосады.',
  authForgot: 'Құпия сөзді ұмыттыңыз ба?', authResetNeedEmail: 'Аккаунт тіркелген email-ді енгізіп, «Құпия сөзді ұмыттыңыз ба?» батырмасын қайта басыңыз.',
  authResetSent: 'Жаңа құпия сөзге сілтемесі бар хат жіберілді. Поштаңызды (және «Спам» қалтасын) тексеріңіз.',
  authVerifySent: 'Аккаунт құрылды. {email} поштасына хат жібердік — поштаны растау үшін хаттағы сілтемені ашып, содан кейін кіріңіз. Хат жоқ болса — «Спам» қалтасын тексеріңіз.',
  authVerifyNeeded: 'Пошта әлі расталмаған. {email} поштасына хатты қайта жібердік — хаттағы сілтемені ашып, қайта кіріңіз. Хат жоқ болса — «Спам» қалтасын тексеріңіз.',
});
Object.assign(I18N.en, {
  authOr: 'or', authGooglePopupBlocked: 'Your browser blocked the Google window. Allow pop-ups for this site and try again.', authGooglePasswordAccount: 'This email is already registered with a password. Sign in with email and password.',
  adminAccessDenied: 'The admin panel is for administrators only. Sign in with your admin account.',
  authName: 'Name', authLogin: 'Email or username', authPassword2: 'Repeat password', authPasswordHint: 'At least 8 characters.',
  authNameInvalid: 'Enter your name (at least 2 letters).', authEmailInvalid: 'Enter a valid email.', authPasswordShort: 'Password must be at least 8 characters.',
  authPasswordMismatch: 'Passwords do not match.', authLoginEmpty: 'Enter your email or username and password.', authWrongPassword: 'Wrong username or password.',
  authUserExists: 'A user with this email already exists. Please sign in.', authTooMany: 'Too many attempts. Wait 15 minutes.',
  authNetwork: 'No connection to the server. Check your internet.', authDeviceNote: 'One account — one device: signing in on a new device signs you out on the old one.',
  sessionReplacedTitle: 'You were signed out', sessionReplacedBody: 'Someone signed in to your account on another device. An account works on one device only. If it was not you, sign in again and change your password.',
  paymentManual: 'Online payment is coming soon. For now an administrator opens access: message them and they will enable the subscription for your account.',
  authForgot: 'Forgot password?', authResetNeedEmail: 'Enter the email of your account and press “Forgot password?” again.',
  authResetSent: 'We sent you an email with a link to set a new password. Check your inbox (and the spam folder).',
  authVerifySent: 'Account created. We sent an email to {email} — open the link in it to confirm your address, then sign in. No email? Check the spam folder.',
  authVerifyNeeded: 'Your email is not confirmed yet. We sent the email to {email} again — open the link in it and sign in again. No email? Check the spam folder.',
});

// Симулятор, тест, результат, оплата, экран ошибки и прочие тексты, которые раньше были только на русском.
// {n}, {min}, {count}, {total}, {email}, {date}, {link} подставляются в коде.
Object.assign(I18N.ru, {
  navExam: 'НЦНЭ', examBadge: 'Формат НЦНЭ', examTitle: 'Симулятор экзамена',
  examDesc: '150 вопросов за 180 минут, как на НЦНЭ. Проходите без пауз, как на экзамене.',
  examBackBtn: '← К сборникам по 50', examFactQuestions: 'вопросов', examFactMinutes: '180 минут',
  examFactReview: 'Разбор ошибок после финиша',
  examTimerHint: '150 вопросов · 180 минут · когда время выйдет, тест завершится сам',
  examNone: 'Пока нет симуляторов.', examEmptyBundle: 'В этом симуляторе пока нет вопросов.',
  examCardMeta: '{min} минут · {n} вопросов · как на НЦНЭ', examCardCount: '{count} / {total} вопросов',
  examNotFull: 'неполный', examIncomplete: 'Симулятор неполный: в сборниках сейчас {count} вопросов вместо {total}.',
  examStart: 'Начать симулятор · {n} вопросов', bundleTitleN: 'Симулятор НЦНЭ {n}',
  examExitConfirm: 'Завершить симулятор досрочно? Результат будет подсчитан по отвеченным вопросам.',
  resultExamSub: 'Симулятор реального экзамена: {n} вопросов за {min} минут.', resultCollectionSub: 'Результат тестирования по выбранному сборнику.',
  finishEarlyBtn: 'Завершить', confirmFinishTitle: 'Завершение попытки', confirmCancel: 'Отмена',
  exitSaveTitle: 'Выйти из сборника?', exitSaveBody: 'Вы ответили на {n} из {total} вопросов.\n\nСохранить ответы, чтобы потом продолжить с этого места?',
  exitSaveYes: 'Сохранить и выйти', exitSaveNo: 'Выйти без сохранения', exitSaveStay: 'Остаться',
  resumeTitle: 'Незаконченная попытка', resumeBody: 'Вы уже начинали этот сборник: отвечено {n} из {total} вопросов (сохранено {date}).\n\nПродолжить с того места или начать заново?',
  resumeContinue: 'Продолжить', resumeRestart: 'Начать заново',
  finishEarlyConfirm: 'Вы точно хотите завершить попытку?\n\nВы не ответили на {n} из {total} вопросов. Они будут засчитаны как ошибки.',
  finishAllConfirm: 'Завершить попытку и посмотреть результат?',
  resultUnanswered: 'Без ответа: {n}.',
  resultRetryExam: 'Пройти симулятор ещё раз', testPrev: '« Назад', questionImageAlt: 'Иллюстрация к вопросу',
  errorHeading: 'Ошибка загрузки данных', errorDesc: 'Не удалось получить ответ от сервера. Проверьте подключение к интернету и повторите попытку.',
  paySignInFirst: 'Сначала {link}.', paySignInLink: 'войдите или зарегистрируйтесь', payYourAccount: 'Ваш аккаунт: {email}. Назовите его администратору.',
  vipUntilDate: 'до {date}', adminSuffix: 'админ', loading: 'Загрузка…', closeLabel: 'Закрыть', navLabel: 'Разделы', infoTitle: 'Информация',
  errNoAccess: 'Нет доступа. Войдите в аккаунт заново.', errBlocked: 'Аккаунт заблокирован. Напишите администратору.',
});
Object.assign(I18N.kk, {
  navExam: 'НЦНЭ', examBadge: 'НЦНЭ форматы', examTitle: 'Емтихан симуляторы',
  examDesc: '180 минутта 150 сұрақ, НЦНЭ-дегідей. Емтихандағыдай үзіліссіз өтіңіз.',
  examBackBtn: '← 50 сұрақтық жинақтарға', examFactQuestions: 'сұрақ', examFactMinutes: '180 минут',
  examFactReview: 'Қателерді талдау соңында',
  examTimerHint: '150 сұрақ · 180 минут · уақыт біткенде тест өздігінен аяқталады',
  examNone: 'Әзірге симуляторлар жоқ.', examEmptyBundle: 'Бұл симуляторда әзірге сұрақтар жоқ.',
  examCardMeta: '{min} минут · {n} сұрақ · НЦНЭ-дегідей', examCardCount: '{count} / {total} сұрақ',
  examNotFull: 'толық емес', examIncomplete: 'Симулятор толық емес: жинақтарда қазір {total} орнына {count} сұрақ бар.',
  examStart: 'Симуляторды бастау · {n} сұрақ', bundleTitleN: 'НЦНЭ симуляторы {n}',
  examExitConfirm: 'Симуляторды мерзімінен бұрын аяқтайсыз ба? Нәтиже жауап берілген сұрақтар бойынша есептеледі.',
  resultExamSub: 'Нақты емтихан симуляторы: {min} минутта {n} сұрақ.', resultCollectionSub: 'Таңдалған жинақ бойынша тест нәтижесі.',
  finishEarlyBtn: 'Аяқтау', confirmFinishTitle: 'Әрекетті аяқтау', confirmCancel: 'Болдырмау',
  exitSaveTitle: 'Жинақтан шығасыз ба?', exitSaveBody: '{total} сұрақтың {n} сұрағына жауап бердіңіз.\n\nКейін осы жерден жалғастыру үшін жауаптарды сақтау керек пе?',
  exitSaveYes: 'Сақтап шығу', exitSaveNo: 'Сақтамай шығу', exitSaveStay: 'Қалу',
  resumeTitle: 'Аяқталмаған әрекет', resumeBody: 'Бұл жинақты бастаған едіңіз: {total} сұрақтың {n} сұрағына жауап берілді (сақталған уақыты: {date}).\n\nСол жерден жалғастыру ма, әлде басынан бастау ма?',
  resumeContinue: 'Жалғастыру', resumeRestart: 'Басынан бастау',
  finishEarlyConfirm: 'Әрекетті шынымен аяқтағыңыз келе ме?\n\n{total} сұрақтың {n} сұрағына жауап бермедіңіз. Олар қате деп есептеледі.',
  finishAllConfirm: 'Әрекетті аяқтап, нәтижені көру керек пе?',
  resultUnanswered: 'Жауапсыз: {n}.',
  resultRetryExam: 'Симуляторды қайта өту', testPrev: '« Артқа', questionImageAlt: 'Сұраққа арналған сурет',
  errorHeading: 'Деректерді жүктеу қатесі', errorDesc: 'Серверден жауап алу мүмкін болмады. Интернетке қосылуды тексеріп, қайталап көріңіз.',
  paySignInFirst: 'Алдымен {link}.', paySignInLink: 'кіріңіз немесе тіркеліңіз', payYourAccount: 'Сіздің аккаунтыңыз: {email}. Оны әкімшіге айтыңыз.',
  vipUntilDate: '{date} дейін', adminSuffix: 'әкімші', loading: 'Жүктелуде…', closeLabel: 'Жабу', navLabel: 'Бөлімдер', infoTitle: 'Ақпарат',
  errNoAccess: 'Қолжетімділік жоқ. Аккаунтқа қайта кіріңіз.', errBlocked: 'Аккаунт бұғатталған. Әкімшіге жазыңыз.',
});
Object.assign(I18N.en, {
  navExam: 'NCIE', examBadge: 'NCIE format', examTitle: 'Exam simulator',
  examDesc: '150 questions in 180 minutes, as on the NCIE. Go through it without breaks, as on the exam.',
  examBackBtn: '← Back to 50-question sets', examFactQuestions: 'questions', examFactMinutes: '180 minutes',
  examFactReview: 'Mistake review after you finish',
  examTimerHint: '150 questions · 180 minutes · the test ends automatically when time runs out',
  examNone: 'No simulators yet.', examEmptyBundle: 'This simulator has no questions yet.',
  examCardMeta: '{min} minutes · {n} questions · as on the NCIE', examCardCount: '{count} / {total} questions',
  examNotFull: 'incomplete', examIncomplete: 'This simulator is incomplete: its sets have {count} questions instead of {total}.',
  examStart: 'Start simulator · {n} questions', bundleTitleN: 'NCIE simulator {n}',
  examExitConfirm: 'Finish the simulator early? Your score will be counted from the questions you answered.',
  resultExamSub: 'Real exam simulator: {n} questions in {min} minutes.', resultCollectionSub: 'Your result for the selected set.',
  finishEarlyBtn: 'Finish', confirmFinishTitle: 'Finish attempt', confirmCancel: 'Cancel',
  exitSaveTitle: 'Leave this set?', exitSaveBody: 'You have answered {n} of {total} questions.\n\nSave your answers so you can continue from here later?',
  exitSaveYes: 'Save and leave', exitSaveNo: 'Leave without saving', exitSaveStay: 'Stay',
  resumeTitle: 'Unfinished attempt', resumeBody: 'You already started this set: {n} of {total} questions answered (saved {date}).\n\nContinue where you left off or start over?',
  resumeContinue: 'Continue', resumeRestart: 'Start over',
  finishEarlyConfirm: 'Are you sure you want to finish this attempt?\n\nYou have not answered {n} of {total} questions. They will count as mistakes.',
  finishAllConfirm: 'Finish the attempt and see your result?',
  resultUnanswered: 'Unanswered: {n}.',
  resultRetryExam: 'Retake the simulator', testPrev: '« Back', questionImageAlt: 'Question illustration',
  errorHeading: 'Failed to load data', errorDesc: 'Could not get a response from the server. Check your internet connection and try again.',
  paySignInFirst: 'First, {link}.', paySignInLink: 'sign in or sign up', payYourAccount: 'Your account: {email}. Give it to the administrator.',
  vipUntilDate: 'until {date}', adminSuffix: 'admin', loading: 'Loading…', closeLabel: 'Close', navLabel: 'Sections', infoTitle: 'Information',
  errNoAccess: 'No access. Please sign in again.', errBlocked: 'This account is blocked. Contact the administrator.',
});

// Защита вопросов: пелена при скриншоте / уходе со вкладки, запрет печати
Object.assign(I18N.ru, {
  shieldTitle: 'Вопрос скрыт', shieldText: 'Копировать и делать скриншоты вопросов нельзя. На каждом скриншоте есть ваш ID — по нему аккаунт блокируется. Вернитесь в окно, чтобы продолжить.',
  printBlocked: 'Печать вопросов запрещена.',
});
Object.assign(I18N.kk, {
  shieldTitle: 'Сұрақ жасырылды', shieldText: 'Сұрақтарды көшіруге және скриншот жасауға болмайды. Әр скриншотта сіздің ID бар — сол арқылы аккаунт бұғатталады. Жалғастыру үшін терезеге оралыңыз.',
  printBlocked: 'Сұрақтарды басып шығаруға тыйым салынған.',
});
Object.assign(I18N.en, {
  shieldTitle: 'Question hidden', shieldText: 'Copying and screenshots of questions are not allowed. Every screenshot carries your ID, and the account gets blocked. Return to the window to continue.',
  printBlocked: 'Printing questions is not allowed.',
});

// Профиль и статистика
Object.assign(UI_EXTRA.ru, {
  profileNav: 'Прогресс', profileTitle: 'Мой прогресс', profileOpenHint: 'Открыть мой прогресс',
  profileGuestTitle: 'Прогресс виден после входа',
  profileGuestText: 'Результаты сборников и симулятора сохраняются в аккаунте. Войдите или зарегистрируйтесь, и здесь появится ваша статистика.',
  pfLoading: 'Загружаем статистику…', pfLoadError: 'Не удалось загрузить статистику. Обновите страницу.',
  pfAttempts: 'попыток всего', pfPassed: 'сборников пройдено', pfAvg: 'средний балл', pfExamBest: 'лучший симулятор',
  pfExamChart: 'Симулятор экзамена', pfExamChartSub: 'Процент правильных ответов в каждой попытке', pfPassLine: 'порог {p} %',
  pfExamEmpty: 'Вы ещё не проходили симулятор. Он покажет, готовы ли вы к формату НЦНЭ.',
  pfColTable: 'Сборники', pfColTableSub: 'Шкала — 50 делений: столько вопросов решено верно в лучшей попытке',
  pfColName: 'Сборник', pfColBest: 'Лучший', pfColCount: 'Попыток', pfColLast: 'Последняя', pfColStatus: 'Статус',
  stPassed: 'Пройден', stStarted: 'Начат', stFailed: 'Ниже порога', stNew: 'Не начат',
  pfRecent: 'Последние попытки', pfRecentEmpty: 'Попыток пока нет. Начните со сборника.',
  pfKindCollection: 'Сборник', pfKindExam: 'Симулятор', pfDeleted: 'Удалённый сборник', pfToCollections: 'К сборникам',
  cardBest: 'Лучший: {n} / {t}', cardAttempts: 'Попыток: {n}',
});
Object.assign(UI_EXTRA.kk, {
  profileNav: 'Үлгерім', profileTitle: 'Менің үлгерімім', profileOpenHint: 'Үлгерімімді ашу',
  profileGuestTitle: 'Үлгерім кіргеннен кейін көрінеді',
  profileGuestText: 'Жинақтар мен симулятордың нәтижелері аккаунтта сақталады. Кіріңіз немесе тіркеліңіз, сонда мұнда статистикаңыз шығады.',
  pfLoading: 'Статистика жүктелуде…', pfLoadError: 'Статистиканы жүктеу мүмкін болмады. Бетті жаңартыңыз.',
  pfAttempts: 'барлық әрекет', pfPassed: 'жинақ тапсырылды', pfAvg: 'орташа балл', pfExamBest: 'үздік симулятор',
  pfExamChart: 'Емтихан симуляторы', pfExamChartSub: 'Әр әрекеттегі дұрыс жауаптар пайызы', pfPassLine: 'шек {p} %',
  pfExamEmpty: 'Сіз әлі симулятордан өтпедіңіз. Ол ҰБДО форматына дайындығыңызды көрсетеді.',
  pfColTable: 'Жинақтар', pfColTableSub: 'Шкала — 50 бөлік: үздік әрекетте қанша сұраққа дұрыс жауап берілді',
  pfColName: 'Жинақ', pfColBest: 'Үздік', pfColCount: 'Әрекет', pfColLast: 'Соңғы', pfColStatus: 'Күйі',
  stPassed: 'Тапсырылды', stStarted: 'Басталды', stFailed: 'Шектен төмен', stNew: 'Басталмаған',
  pfRecent: 'Соңғы әрекеттер', pfRecentEmpty: 'Әзірге әрекет жоқ. Жинақтан бастаңыз.',
  pfKindCollection: 'Жинақ', pfKindExam: 'Симулятор', pfDeleted: 'Жойылған жинақ', pfToCollections: 'Жинақтарға',
  cardBest: 'Үздік: {n} / {t}', cardAttempts: 'Әрекет: {n}',
});
Object.assign(UI_EXTRA.en, {
  profileNav: 'Progress', profileTitle: 'My progress', profileOpenHint: 'Open my progress',
  profileGuestTitle: 'Sign in to see your progress',
  profileGuestText: 'Set and simulator results are saved to your account. Sign in or sign up and your statistics will appear here.',
  pfLoading: 'Loading statistics…', pfLoadError: 'Could not load statistics. Please refresh the page.',
  pfAttempts: 'attempts in total', pfPassed: 'sets passed', pfAvg: 'average score', pfExamBest: 'best simulator',
  pfExamChart: 'Exam simulator', pfExamChartSub: 'Share of correct answers in each attempt', pfPassLine: 'pass mark {p} %',
  pfExamEmpty: 'You have not taken the simulator yet. It shows whether you are ready for the exam format.',
  pfColTable: 'Sets', pfColTableSub: 'The scale has 50 ticks: questions answered correctly in your best attempt',
  pfColName: 'Set', pfColBest: 'Best', pfColCount: 'Attempts', pfColLast: 'Last', pfColStatus: 'Status',
  stPassed: 'Passed', stStarted: 'In progress', stFailed: 'Below pass mark', stNew: 'Not started',
  pfRecent: 'Recent attempts', pfRecentEmpty: 'No attempts yet. Start with a set.',
  pfKindCollection: 'Set', pfKindExam: 'Simulator', pfDeleted: 'Deleted set', pfToCollections: 'Go to sets',
  cardBest: 'Best: {n} / {t}', cardAttempts: 'Attempts: {n}',
});

// Оферта и политика конфиденциальности (окно из подвала сайта).
Object.assign(I18N.ru, {
  offerText: `Публичная оферта сайта Protocol75

1. Что это. Protocol75 — сайт для самостоятельной подготовки к НЦНЭ. Пользуясь сайтом, вы соглашаетесь с этими условиями.

2. Материалы. Вопросы в формате НЦНЭ, собранные и проверенные командой Protocol75. Сайт не связан с НЦНЭ и не является официальным источником. Мы не гарантируем, что те же вопросы будут на вашем экзамене, и не отвечаем за результат экзамена.

3. Бесплатный доступ. Пробные сборники и пробный симулятор открыты всем, без регистрации.

4. Подписка. Полный доступ стоит 4 990 ₸ за 30 дней. Пока онлайн-оплаты нет, подписку включает администратор после оплаты — напишите в Telegram @MedAccredADMIN. Срок отсчитывается с момента включения.

5. Возврат. Если доступ не открылся по нашей вине, вернём деньги или продлим срок. Вопросы по оплате — в Telegram @MedAccredADMIN.

6. Аккаунт. Один аккаунт — один человек и одно устройство одновременно: при входе с другого устройства прежнее отключается. Нельзя передавать аккаунт, копировать и распространять вопросы. За нарушения аккаунт блокируется без возврата оплаты.

7. Изменения. Мы можем менять условия, состав сборников и цену. Действующая версия всегда здесь.`,
  privacyText: `Политика конфиденциальности Protocol75

1. Что мы храним: email, имя (если указали или вошли через Google), роль и срок подписки, результаты пройденных сборников и симуляторов, время последнего входа.

2. Зачем: чтобы вы могли войти, открыть оплаченные сборники, видеть свой прогресс, и чтобы один аккаунт работал на одном устройстве.

3. Где: данные хранятся в Google Firebase (Authentication и Firestore). Пароль мы не видим — его хранит Firebase в зашифрованном виде. Незаконченные сборники, язык и тема сохраняются только в вашем браузере.

4. Кому передаём: никому. Рекламы и сторонних счётчиков на сайте нет. Данные видят только администраторы Protocol75.

5. Удаление: напишите в Telegram @MedAccredADMIN, и мы удалим аккаунт и результаты.

6. Изменения политики публикуются здесь.`,
});
Object.assign(I18N.kk, {
  offerText: `Protocol75 сайтының жария офертасы

1. Бұл не. Protocol75 — НЦНЭ-ге өз бетінше дайындалуға арналған сайт. Сайтты пайдалана отырып, сіз осы шарттармен келісесіз.

2. Материалдар. Сұрақтар НЦНЭ форматында, оларды Protocol75 командасы жинап, тексерген. Сайт НЦНЭ-мен байланысты емес және ресми дереккөз емес. Дәл осы сұрақтардың емтиханыңызда болатынына кепілдік бермейміз және емтихан нәтижесіне жауап бермейміз.

3. Тегін қолжетімділік. Сынақ жинақтары мен сынақ симуляторы тіркелусіз бәріне ашық.

4. Жазылым. Толық қолжетімділік — 30 күнге 4 990 ₸. Онлайн төлем қосылғанша жазылымды төлемнен кейін әкімші қосады — Telegram-ға жазыңыз: @MedAccredADMIN. Мерзім қосылған сәттен басталады.

5. Қайтару. Қолжетімділік біздің кінәмізбен ашылмаса, ақшаны қайтарамыз немесе мерзімді ұзартамыз. Төлем сұрақтары — Telegram @MedAccredADMIN.

6. Аккаунт. Бір аккаунт — бір адам және бір уақытта бір құрылғы: басқа құрылғыдан кірсеңіз, алдыңғысы ажыратылады. Аккаунтты беруге, сұрақтарды көшіріп таратуға болмайды. Бұзушылық үшін аккаунт төлем қайтарылмай бұғатталады.

7. Өзгерістер. Шарттарды, жинақтар құрамын және бағаны өзгерте аламыз. Қолданыстағы нұсқа әрқашан осында.`,
  privacyText: `Protocol75 құпиялылық саясаты

1. Не сақтаймыз: email, аты (көрсетсеңіз немесе Google арқылы кірсеңіз), рөлі мен жазылым мерзімі, өтілген жинақтар мен симуляторлардың нәтижелері, соңғы кіру уақыты.

2. Не үшін: кіру, төленген жинақтарды ашу, прогресті көру үшін және бір аккаунт бір құрылғыда жұмыс істеуі үшін.

3. Қайда: деректер Google Firebase-те (Authentication және Firestore) сақталады. Құпиясөзді біз көрмейміз — оны Firebase шифрланған түрде сақтайды. Аяқталмаған жинақтар, тіл мен тақырып тек браузеріңізде сақталады.

4. Кімге береміз: ешкімге. Сайтта жарнама және бөгде есептегіштер жоқ. Деректерді тек Protocol75 әкімшілері көреді.

5. Жою: Telegram-ға жазыңыз @MedAccredADMIN, аккаунт пен нәтижелерді жоямыз.

6. Саясаттың өзгерістері осында жарияланады.`,
});
Object.assign(I18N.en, {
  offerText: `Protocol75 public offer

1. What this is. Protocol75 is a site for preparing for the NCIE on your own. By using the site you accept these terms.

2. Materials. The questions follow the NCIE format and were collected and checked by the Protocol75 team. The site is not affiliated with the NCIE and is not an official source. We do not guarantee the same questions will appear on your exam and are not responsible for your exam result.

3. Free access. Practice sets and the practice simulator are open to everyone, without registration.

4. Subscription. Full access costs 4,990 ₸ for 30 days. Until online payment is available, an administrator enables the subscription after payment — message @MedAccredADMIN on Telegram. The period starts when access is enabled.

5. Refunds. If access did not open through our fault, we refund the money or extend the period. Payment questions — Telegram @MedAccredADMIN.

6. Account. One account is for one person and one device at a time: signing in on another device signs out the previous one. Sharing the account and copying or distributing the questions is not allowed. Violations lead to a ban without refund.

7. Changes. We may change the terms, the sets and the price. The current version is always here.`,
  privacyText: `Protocol75 privacy policy

1. What we store: email, name (if you entered it or signed in with Google), role and subscription period, results of sets and simulators you took, time of your last sign-in.

2. Why: so you can sign in, open paid sets, see your progress, and so one account works on one device.

3. Where: data is stored in Google Firebase (Authentication and Firestore). We never see your password — Firebase keeps it encrypted. Unfinished sets, language and theme are saved only in your browser.

4. Who we share it with: no one. The site has no ads or third-party trackers. Only Protocol75 administrators can see the data.

5. Deletion: message @MedAccredADMIN on Telegram and we will delete your account and results.

6. Changes to this policy are published here.`,
});

// Карточка «Скоро новые сборники» в конце списка сборников.
Object.assign(UI_EXTRA.ru, { soonBadge: 'Скоро', soonTitle: 'Новые сборники', soonText: 'Готовим и проверяем новые сборники. Они появятся здесь, следите за обновлениями.' });
Object.assign(UI_EXTRA.kk, { soonBadge: 'Жақында', soonTitle: 'Жаңа жинақтар', soonText: 'Жаңа жинақтарды дайындап, тексеріп жатырмыз. Олар осында пайда болады, жаңартуларды қадағалаңыз.' });
Object.assign(UI_EXTRA.en, { soonBadge: 'Soon', soonTitle: 'New collections', soonText: 'We are preparing and checking new collections. They will appear here, stay tuned.' });

// Короткие подписи для нижней панели разделов на телефоне.
Object.assign(UI_EXTRA.ru, { navExamShort: 'НЦНЭ', navAdminShort: 'Админ' });
Object.assign(UI_EXTRA.kk, { navExamShort: 'НЦНЭ', navAdminShort: 'Әкімші' });
Object.assign(UI_EXTRA.en, { navExamShort: 'NCIE', navAdminShort: 'Admin' });

// Разбор ошибок на экране результата.
Object.assign(UI_EXTRA.ru, { mistakesNone: 'Ошибок нет — все ответы верные' });
Object.assign(UI_EXTRA.kk, { mistakesNone: 'Қате жоқ — барлық жауап дұрыс' });
Object.assign(UI_EXTRA.en, { mistakesNone: 'No mistakes — every answer is correct' });

// Разбор ошибок: только вопросы, на которые дан неверный ответ (tf подставляет {n}).
Object.assign(I18N.ru, {
  reviewAnsweredHead: 'Неверные ответы: {n}',
  reviewShowAll: 'Показать и пропущенные ({n})',
  reviewNoWrongAnswered: 'Все данные ответы верные. Пропущено вопросов: {n}',
});
Object.assign(I18N.kk, {
  reviewAnsweredHead: 'Қате жауаптар: {n}',
  reviewShowAll: 'Өткізілгендерді де көрсету ({n})',
  reviewNoWrongAnswered: 'Берілген жауаптардың бәрі дұрыс. Өткізілген сұрақтар: {n}',
});
Object.assign(I18N.en, {
  reviewAnsweredHead: 'Wrong answers: {n}',
  reviewShowAll: 'Show skipped too ({n})',
  reviewNoWrongAnswered: 'Every answer you gave is correct. Skipped questions: {n}',
});

// Экран оплаты: реквизиты для перевода (видят только вошедшие). {amount} — сумма с ₸.
Object.assign(UI_EXTRA.ru, {
  payGuestText: 'Оплата — переводом через Kaspi или любой банк. Реквизиты видны после входа.',
  payAfterTransfer: 'После перевода администратор включит подписку на ваш аккаунт — по email в комментарии к переводу.',
  payLoadError: 'Не удалось загрузить реквизиты. Проверьте интернет и откройте страницу ещё раз.',
  payDetailsTitle: 'Оплата переводом',
  payStep1: 'Откройте Kaspi → «Переводы» → «В другой банк».',
  payStep2: 'Скопируйте и вставьте получателя, ИИН и IBAN — у каждой строки есть кнопка «Скопировать».',
  payStep3: 'Введите сумму {amount} и подтвердите перевод.',
  payStep3NoAmount: 'Введите сумму подписки и подтвердите перевод.',
  payStep4: 'В комментарии к переводу укажите email своего аккаунта — по нему включим подписку.',
  payRecipient: 'Получатель', payIin: 'ИИН получателя', payBank: 'Банк получателя', payBik: 'БИК',
  payIban: 'Номер счёта (IBAN)', payAmount: 'Сумма', payComment: 'Комментарий к переводу',
  payCopy: 'Скопировать', payCopied: 'Скопировано', payCopyFailed: 'Выделите вручную',
  payOpenKaspi: 'Открыть Kaspi',
});
Object.assign(UI_EXTRA.kk, {
  payGuestText: 'Төлем — Kaspi немесе кез келген банк арқылы аударым. Деректемелер кіргеннен кейін көрінеді.',
  payAfterTransfer: 'Аударымнан кейін әкімші аударымға жазылған email бойынша аккаунтыңызға жазылымды қосады.',
  payLoadError: 'Деректемелер жүктелмеді. Интернетті тексеріп, бетті қайта ашыңыз.',
  payDetailsTitle: 'Аударыммен төлеу',
  payStep1: 'Kaspi ашыңыз → «Аударымдар» → «Басқа банкке».',
  payStep2: 'Алушыны, ЖСН мен IBAN көшіріп қойыңыз — әр жолда «Көшіру» батырмасы бар.',
  payStep3: '{amount} сомасын енгізіп, аударымды растаңыз.',
  payStep3NoAmount: 'Жазылым сомасын енгізіп, аударымды растаңыз.',
  payStep4: 'Аударымға түсініктемеде аккаунтыңыздың email-ін жазыңыз — сол бойынша жазылымды қосамыз.',
  payRecipient: 'Алушы', payIin: 'Алушының ЖСН', payBank: 'Алушының банкі', payBik: 'БСК',
  payIban: 'Шот нөмірі (IBAN)', payAmount: 'Сома', payComment: 'Аударымға түсініктеме',
  payCopy: 'Көшіру', payCopied: 'Көшірілді', payCopyFailed: 'Қолмен белгілеңіз',
  payOpenKaspi: 'Kaspi ашу',
});
Object.assign(UI_EXTRA.en, {
  payGuestText: 'Payment is by bank transfer via Kaspi or any bank. The details are shown after you sign in.',
  payAfterTransfer: 'After the transfer, an administrator enables the subscription for your account, using the email in the transfer comment.',
  payLoadError: 'Could not load the payment details. Check your connection and open the page again.',
  payDetailsTitle: 'Pay by transfer',
  payStep1: 'Open Kaspi → “Transfers” → “To another bank”.',
  payStep2: 'Copy and paste the recipient, IIN and IBAN — every line has a “Copy” button.',
  payStep3: 'Enter the amount {amount} and confirm the transfer.',
  payStep3NoAmount: 'Enter the subscription amount and confirm the transfer.',
  payStep4: 'Put your account email in the transfer comment — we enable the subscription by it.',
  payRecipient: 'Recipient', payIin: 'Recipient IIN', payBank: 'Recipient bank', payBik: 'BIC',
  payIban: 'Account number (IBAN)', payAmount: 'Amount', payComment: 'Transfer comment',
  payCopy: 'Copy', payCopied: 'Copied', payCopyFailed: 'Select it manually',
  payOpenKaspi: 'Open Kaspi',
});

// «Повторить мои ошибки»: тест из вопросов с неверным ответом (пропущенные не считаются). {n} — число вопросов.
Object.assign(UI_EXTRA.ru, {
  mistakesTitle: 'Мои ошибки',
  mistakesRepeat: 'Повторить мои ошибки',
  mistakesSub: 'Вопросов с неверным ответом: {n}. Тест берёт их по очереди, по 50 за раз: верный ответ убирает вопрос из списка, остальные уходят в конец очереди. Пропущенные в сборниках вопросы ошибками не считаются.',
  mistakesNoneYet: 'Ошибок пока нет. Вопросы, на которые вы ответите неверно в сборниках и симуляторах, появятся здесь.',
  mistakesLoading: 'Собираю вопросы…',
  mistakesExitConfirm: 'Выйти из теста по ошибкам? Ответы этого прохождения не сохранятся.',
  mistakesResultSub: 'Тест по вашим ошибкам. Вопросы с верным ответом убраны из списка, остальные ушли в конец очереди.',
  mistakesRetry: 'Повторить оставшиеся ошибки',
});
Object.assign(UI_EXTRA.kk, {
  mistakesTitle: 'Менің қателерім',
  mistakesRepeat: 'Қателерімді қайталау',
  mistakesSub: 'Қате жауап берілген сұрақтар: {n}. Тест оларды кезекпен, бір ретте 50-ден алады: дұрыс жауап сұрақты тізімнен алып тастайды, қалғандары кезектің соңына кетеді. Жинақтарда өткізілген сұрақтар қате саналмайды.',
  mistakesNoneYet: 'Әзірге қате жоқ. Жинақтар мен симуляторларда қате жауап берген сұрақтарыңыз осында шығады.',
  mistakesLoading: 'Сұрақтарды жинап жатырмын…',
  mistakesExitConfirm: 'Қателер бойынша тесттен шығасыз ба? Осы өтудің жауаптары сақталмайды.',
  mistakesResultSub: 'Қателеріңіз бойынша тест. Дұрыс жауап берілген сұрақтар тізімнен алынды, қалғандары кезектің соңына кетті.',
  mistakesRetry: 'Қалған қателерді қайталау',
});
Object.assign(UI_EXTRA.en, {
  mistakesTitle: 'My mistakes',
  mistakesRepeat: 'Repeat my mistakes',
  mistakesSub: 'Questions answered wrong: {n}. Tests take them in turn, 50 at a time: a correct answer removes a question from the list, the rest go to the end of the queue. Questions skipped in collections do not count as mistakes.',
  mistakesNoneYet: 'No mistakes yet. Questions you answer wrong in collections and simulators will appear here.',
  mistakesLoading: 'Gathering questions…',
  mistakesExitConfirm: 'Leave the mistakes test? Answers from this run will not be saved.',
  mistakesResultSub: 'A test of your mistakes. Questions you answered correctly were removed from the list, the rest went to the end of the queue.',
  mistakesRetry: 'Repeat remaining mistakes',
});

// Подсказка о клавишах на экране теста (сами клавиши рисуются отдельно, в <kbd>).
Object.assign(UI_EXTRA.ru, { kbOr: 'или', kbAnswer: '— выбрать ответ', kbNav: '— листать вопросы', kbNext: '— далее' });
Object.assign(UI_EXTRA.kk, { kbOr: 'немесе', kbAnswer: '— жауап таңдау', kbNav: '— сұрақтарды ауыстыру', kbNext: '— келесі' });
Object.assign(UI_EXTRA.en, { kbOr: 'or', kbAnswer: '— choose an answer', kbNav: '— move between questions', kbNext: '— next' });

// Незаконченный симулятор НЦНЭ после перезагрузки страницы (tf подставляет {n} и {left}).
Object.assign(I18N.ru, { examResumeBody: 'Вы не закончили симулятор НЦНЭ: отвечено {n} вопросов, осталось {left}. Таймер шёл, пока сайт был закрыт.' });
Object.assign(I18N.kk, { examResumeBody: 'НЦНЭ симуляторын аяқтамадыңыз: {n} сұраққа жауап берілді, {left} қалды. Сайт жабық тұрғанда да таймер жүрді.' });
Object.assign(I18N.en, { examResumeBody: 'You have an unfinished NCIE simulator: {n} questions answered, {left} left. The timer kept running while the site was closed.' });
Object.assign(UI_EXTRA.ru, { examResumeTitle: 'Незаконченный симулятор', examResumeFinish: 'Завершить и посмотреть результат', examResumeLater: 'Позже' });
Object.assign(UI_EXTRA.kk, { examResumeTitle: 'Аяқталмаған симулятор', examResumeFinish: 'Аяқтап, нәтижені көру', examResumeLater: 'Кейінірек' });
Object.assign(UI_EXTRA.en, { examResumeTitle: 'Unfinished simulator', examResumeFinish: 'Finish and see the result', examResumeLater: 'Later' });

// Заявка «Я оплатил» на экране оплаты (xf подставляет {date} и {email}).
Object.assign(UI_EXTRA.ru, {
  payReqBtn: 'Я оплатил',
  payReqSending: 'Отправляем…',
  payReqHint: 'Нажмите после перевода — администратор сверит оплату и включит подписку, обычно в течение дня.',
  payReqHintRenew: 'Чтобы продлить подписку, переведите оплату снова и нажмите «Я оплатил».',
  payReqPending: 'Заявка отправлена {date}. Проверяем перевод — как только подтвердим, подписка включится сама, статус обновится здесь.',
  payReqApproved: 'Оплата подтверждена {date}: подписка включена.',
  payReqRejected: 'Заявка от {date} отклонена: перевод не найден. Проверьте, что указали email в комментарии, и отправьте заявку снова или напишите @MedAccredADMIN в Telegram.',
  payReqConfirmTitle: 'Вы уже перевели оплату?',
  payReqConfirmBody: 'Отправим заявку администратору. Он найдёт ваш перевод по email {email} в комментарии и включит подписку.',
  payReqConfirmOk: 'Да, отправить заявку',
  payReqError: 'Не удалось отправить заявку. Проверьте интернет и попробуйте ещё раз.',
  payReqDenied: 'Заявка уже отправлена и ждёт проверки — или нужно войти заново.',
});
Object.assign(UI_EXTRA.kk, {
  payReqBtn: 'Төледім',
  payReqSending: 'Жіберіп жатырмыз…',
  payReqHint: 'Аударымнан кейін басыңыз — әкімші төлемді тексеріп, жазылымды қосады, әдетте бір күн ішінде.',
  payReqHintRenew: 'Жазылымды ұзарту үшін төлемді қайта аударып, «Төледім» батырмасын басыңыз.',
  payReqPending: 'Өтінім {date} жіберілді. Аударымды тексеріп жатырмыз — расталған соң жазылым өзі қосылады, күйі осында жаңарады.',
  payReqApproved: 'Төлем {date} расталды: жазылым қосылды.',
  payReqRejected: '{date} өтінімі қабылданбады: аударым табылмады. Түсініктемеде email жазылғанын тексеріп, өтінімді қайта жіберіңіз немесе Telegram-да @MedAccredADMIN-ге жазыңыз.',
  payReqConfirmTitle: 'Төлемді аудардыңыз ба?',
  payReqConfirmBody: 'Өтінімді әкімшіге жібереміз. Ол аударымыңызды түсініктемедегі {email} бойынша тауып, жазылымды қосады.',
  payReqConfirmOk: 'Иә, өтінім жіберу',
  payReqError: 'Өтінім жіберілмеді. Интернетті тексеріп, қайталап көріңіз.',
  payReqDenied: 'Өтінім жіберіліп қойған және тексеруді күтуде — немесе қайта кіру керек.',
});
Object.assign(UI_EXTRA.en, {
  payReqBtn: 'I have paid',
  payReqSending: 'Sending…',
  payReqHint: 'Press this after the transfer — an administrator checks the payment and enables the subscription, usually within a day.',
  payReqHintRenew: 'To extend the subscription, transfer the payment again and press “I have paid”.',
  payReqPending: 'Request sent on {date}. We are checking the transfer — once confirmed, the subscription turns on by itself and the status updates here.',
  payReqApproved: 'Payment confirmed on {date}: the subscription is on.',
  payReqRejected: 'The request from {date} was declined: the transfer was not found. Check that you put your email in the comment and send the request again, or message @MedAccredADMIN on Telegram.',
  payReqConfirmTitle: 'Have you already transferred the payment?',
  payReqConfirmBody: 'We will send a request to the administrator. They will find your transfer by the email {email} in the comment and enable the subscription.',
  payReqConfirmOk: 'Yes, send the request',
  payReqError: 'Could not send the request. Check your connection and try again.',
  payReqDenied: 'A request is already waiting for review — or you need to sign in again.',
});

// Жалоба на вопрос.
Object.assign(UI_EXTRA.ru, {
  reportBtn: 'Сообщить об ошибке в вопросе',
  reportTitle: 'Ошибка в вопросе',
  reportKindLabel: 'Что не так?',
  reportKindAnswer: 'Неверный ответ',
  reportKindTypo: 'Опечатка',
  reportKindOther: 'Другое',
  reportCommentLabel: 'Комментарий',
  reportCommentPlaceholder: 'Например: правильный ответ — B, см. учебник…',
  reportSend: 'Отправить',
  reportSending: 'Отправляем…',
  reportSent: 'Спасибо, отправлено ✓',
  reportNeedComment: 'Опишите, что не так, в комментарии.',
  reportLimit: 'На сегодня лимит жалоб исчерпан (10 в день). Попробуйте завтра.',
  reportError: 'Не удалось отправить. Проверьте интернет и попробуйте ещё раз.',
  reportLoginBody: 'Сообщить об ошибке в вопросе могут только вошедшие пользователи.',
});
Object.assign(UI_EXTRA.kk, {
  reportBtn: 'Сұрақтағы қате туралы хабарлау',
  reportTitle: 'Сұрақтағы қате',
  reportKindLabel: 'Не дұрыс емес?',
  reportKindAnswer: 'Жауап қате',
  reportKindTypo: 'Қате жазылған',
  reportKindOther: 'Басқа',
  reportCommentLabel: 'Түсініктеме',
  reportCommentPlaceholder: 'Мысалы: дұрыс жауап — B, оқулықты қараңыз…',
  reportSend: 'Жіберу',
  reportSending: 'Жіберіп жатырмыз…',
  reportSent: 'Рақмет, жіберілді ✓',
  reportNeedComment: 'Түсініктемеде не дұрыс емес екенін жазыңыз.',
  reportLimit: 'Бүгінгі шағым лимиті бітті (күніне 10). Ертең қайталап көріңіз.',
  reportError: 'Жіберілмеді. Интернетті тексеріп, қайталап көріңіз.',
  reportLoginBody: 'Сұрақтағы қате туралы тек кірген пайдаланушылар хабарлай алады.',
});
Object.assign(UI_EXTRA.en, {
  reportBtn: 'Report a problem with this question',
  reportTitle: 'Problem with a question',
  reportKindLabel: 'What is wrong?',
  reportKindAnswer: 'Wrong answer',
  reportKindTypo: 'Typo',
  reportKindOther: 'Other',
  reportCommentLabel: 'Comment',
  reportCommentPlaceholder: 'For example: the correct answer is B, see the textbook…',
  reportSend: 'Send',
  reportSending: 'Sending…',
  reportSent: 'Thanks, sent ✓',
  reportNeedComment: 'Please describe the problem in the comment.',
  reportLimit: 'You have reached today’s report limit (10 a day). Please try tomorrow.',
  reportError: 'Could not send. Check your connection and try again.',
  reportLoginBody: 'Only signed-in users can report a problem with a question.',
});

// Плашка о конце подписки ({date} подставляет shell.ts).
Object.assign(UI_EXTRA.ru, { vipBannerExpiring: 'Подписка заканчивается {date}', vipBannerExpired: 'Подписка закончилась', vipBannerRenew: 'Продлить', vipBannerClose: 'Скрыть до завтра' });
Object.assign(UI_EXTRA.kk, { vipBannerExpiring: 'Жазылым {date} аяқталады', vipBannerExpired: 'Жазылым аяқталды', vipBannerRenew: 'Ұзарту', vipBannerClose: 'Ертеңге дейін жасыру' });
Object.assign(UI_EXTRA.en, { vipBannerExpiring: 'Your subscription ends on {date}', vipBannerExpired: 'Your subscription has ended', vipBannerRenew: 'Renew', vipBannerClose: 'Hide until tomorrow' });

// Прогресс по правилам НЦНЭ: блоки «НЦНЭ» и «Мини-НЦНЭ» с одним порогом в процентах.
Object.assign(UI_EXTRA.ru, {
  pfRules: 'Как на НЦНЭ: {n} вопросов, порог — {pass} баллов ({p} %). В Мини-НЦНЭ тот же порог: {cpass} из {cn}.',
  pfTrackExam: 'НЦНЭ · симулятор',
  pfTrackMini: 'Мини-НЦНЭ · сборники',
  pfTrackSub: '{n} вопросов, порог — {pass} верных ({p} %)',
  pfLast: 'Последний результат',
  pfAbove: 'Порог пройден',
  pfBelow: 'До порога не хватило {n}',
  pfBest: 'Лучший',
  pfAvgPct: 'В среднем',
  pfAboveCount: 'Выше порога',
  pfMiniEmpty: 'Вы ещё не проходили Мини-НЦНЭ. Сборник на 50 вопросов — удобный способ потренироваться по частям.',
  pfToExam: 'К симулятору',
});
Object.assign(UI_EXTRA.kk, {
  pfRules: 'НЦНЭ-дегідей: {n} сұрақ, шекті деңгей — {pass} балл ({p} %). Мини-НЦНЭ-де шегі сол: {cn} сұрақтан {cpass}.',
  pfTrackExam: 'НЦНЭ · симулятор',
  pfTrackMini: 'Мини-НЦНЭ · жинақтар',
  pfTrackSub: '{n} сұрақ, шекті деңгей — {pass} дұрыс ({p} %)',
  pfLast: 'Соңғы нәтиже',
  pfAbove: 'Шекті деңгейден өтті',
  pfBelow: 'Шекті деңгейге {n} жетпеді',
  pfBest: 'Ең жақсы',
  pfAvgPct: 'Орташа',
  pfAboveCount: 'Шектен жоғары',
  pfMiniEmpty: 'Мини-НЦНЭ-ні әлі өтпедіңіз. 50 сұрақтық жинақ — бөлім-бөлімімен жаттығудың ыңғайлы жолы.',
  pfToExam: 'Симуляторға',
});
Object.assign(UI_EXTRA.en, {
  pfRules: 'As on the NCIE: {n} questions, pass mark — {pass} points ({p} %). Mini-NCIE uses the same mark: {cpass} of {cn}.',
  pfTrackExam: 'NCIE · simulator',
  pfTrackMini: 'Mini-NCIE · collections',
  pfTrackSub: '{n} questions, pass mark — {pass} correct ({p} %)',
  pfLast: 'Latest result',
  pfAbove: 'Pass mark reached',
  pfBelow: '{n} short of the pass mark',
  pfBest: 'Best',
  pfAvgPct: 'Average',
  pfAboveCount: 'Above the mark',
  pfMiniEmpty: 'You have not taken a Mini-NCIE yet. A 50-question collection is a handy way to practise in parts.',
  pfToExam: 'To the simulator',
});

// Порог на экране результата и подписи видов попыток.
Object.assign(UI_EXTRA.ru, { resultPassed: 'Порог пройден: нужно {pass} из {n} ({p} %)', resultBelow: 'До порога не хватило {short}: нужно {pass} из {n}', pfKindCollection: 'Мини-НЦНЭ', pfKindExam: 'НЦНЭ' });
Object.assign(UI_EXTRA.kk, { resultPassed: 'Шекті деңгейден өтті: {n} сұрақтан {pass} керек ({p} %)', resultBelow: 'Шекті деңгейге {short} жетпеді: {n} сұрақтан {pass} керек', pfKindCollection: 'Мини-НЦНЭ', pfKindExam: 'НЦНЭ' });
Object.assign(UI_EXTRA.en, { resultPassed: 'Pass mark reached: {pass} of {n} needed ({p} %)', resultBelow: '{short} short of the pass mark: {pass} of {n} needed', pfKindCollection: 'Mini-NCIE', pfKindExam: 'NCIE' });
Object.assign(UI_EXTRA.ru, { pfColsPassed: 'Сборников пройдено', pfAttemptsCount: 'Попыток' });
Object.assign(UI_EXTRA.kk, { pfColsPassed: 'Өтілген жинақтар', pfAttemptsCount: 'Әрекеттер' });
Object.assign(UI_EXTRA.en, { pfColsPassed: 'Collections passed', pfAttemptsCount: 'Attempts' });

// Оплата по Kaspi QR ({amount} — своя сумма аккаунта, «4 937 ₸»).
Object.assign(UI_EXTRA.ru, {
  payQrGuest: 'Оплата — по Kaspi QR. QR и сумма для оплаты появятся после входа: доступ открывается на ваш аккаунт.',
  payQrAlt: 'Kaspi QR для оплаты подписки',
  payQrExactly: 'Переведите ровно',
  payQrWarn: 'Сумма должна быть точной — {amount}, до тенге. Она своя у вашего аккаунта: по ней мы найдём ваш платёж. С другой суммой оплату не получится узнать.',
  payQrStep1: 'Откройте приложение Kaspi.kz и нажмите «Kaspi QR».',
  payQrStep2: 'Наведите камеру на этот QR-код. Если сайт открыт на том же телефоне, откройте его на компьютере или другом устройстве.',
  payQrStep3: 'Введите сумму {amount} и подтвердите оплату.',
  payQrStep4: 'Вернитесь сюда и нажмите «Я оплатил».',
  payQrConfirmBody: 'Отправим заявку администратору. Он найдёт в Kaspi ваш платёж на {amount} и включит подписку.',
  payReqRejected: 'Заявка от {date} отклонена: платёж не найден. Проверьте, что перевели ровно указанную сумму, и отправьте заявку снова или напишите @MedAccredADMIN в Telegram.',
});
Object.assign(UI_EXTRA.kk, {
  payQrGuest: 'Төлем — Kaspi QR арқылы. QR мен төлем сомасы кіргеннен кейін шығады: қолжетімділік аккаунтыңызға ашылады.',
  payQrAlt: 'Жазылымды төлеуге арналған Kaspi QR',
  payQrExactly: 'Дәл осы соманы аударыңыз',
  payQrWarn: 'Сома дәл болуы керек — {amount}, теңгеге дейін. Ол сіздің аккаунтыңызға ғана тән: төлеміңізді сол бойынша табамыз. Басқа сомамен төлемді анықтай алмаймыз.',
  payQrStep1: 'Kaspi.kz қосымшасын ашып, «Kaspi QR» басыңыз.',
  payQrStep2: 'Камераны осы QR-кодқа бағыттаңыз. Сайт сол телефонда ашық болса, оны компьютерде немесе басқа құрылғыда ашыңыз.',
  payQrStep3: '{amount} сомасын енгізіп, төлемді растаңыз.',
  payQrStep4: 'Осында оралып, «Төледім» батырмасын басыңыз.',
  payQrConfirmBody: 'Өтінімді әкімшіге жібереміз. Ол Kaspi-де {amount} төлеміңізді тауып, жазылымды қосады.',
  payReqRejected: '{date} өтінімі қабылданбады: төлем табылмады. Көрсетілген соманы дәл аударғаныңызды тексеріп, өтінімді қайта жіберіңіз немесе Telegram-да @MedAccredADMIN-ге жазыңыз.',
});
Object.assign(UI_EXTRA.en, {
  payQrGuest: 'Payment is by Kaspi QR. The QR and the amount to pay appear after you sign in: access is opened for your account.',
  payQrAlt: 'Kaspi QR for the subscription payment',
  payQrExactly: 'Transfer exactly',
  payQrWarn: 'The amount must be exact — {amount}, to the tenge. It is unique to your account: that is how we find your payment. With any other amount we cannot identify it.',
  payQrStep1: 'Open the Kaspi.kz app and tap “Kaspi QR”.',
  payQrStep2: 'Point the camera at this QR code. If the site is open on the same phone, open it on a computer or another device.',
  payQrStep3: 'Enter {amount} and confirm the payment.',
  payQrStep4: 'Come back here and press “I have paid”.',
  payQrConfirmBody: 'We will send a request to the administrator. They will find your {amount} payment in Kaspi and enable the subscription.',
  payReqRejected: 'The request from {date} was declined: the payment was not found. Check that you paid exactly the amount shown and send the request again, or message @MedAccredADMIN on Telegram.',
});

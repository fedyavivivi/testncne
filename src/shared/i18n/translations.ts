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
        chooseCollection: 'Мини-НЦНЭ',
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
        heroDesc: 'Вопросы в формате НЦНЭ для студентов-медиков 3 курса. Сборники по 20 по каждому предмету, полный симулятор на 150 вопросов и разбор каждой ошибки. На казахском и русском.',
        adv1Title: 'Вопросы в формате НЦНЭ',
        adv1Desc: 'У многих вопросов есть пояснение. Нашли ошибку - сообщите прямо под вопросом, проверим и исправим.',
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
        chooseCollection: 'Мини-НЦНЭ',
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
        heroDesc: '3 курс медицина студенттеріне арналған НЦНЭ форматындағы сұрақтар. Әр пән бойынша 20 сұрақтық жинақтар, 150 сұрақтық толық симулятор және әр қатені талдау. Қазақ және орыс тілдерінде.',
        adv1Title: 'НЦНЭ форматындағы сұрақтар',
        adv1Desc: 'Көп сұрақтың түсіндірмесі бар. Қате тапсаңыз, сұрақтың астынан хабарлаңыз, тексеріп, түзетеміз.',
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
        chooseCollection: 'Mini-NCIE',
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
        heroDesc: 'NCIE-format questions for 3rd-year medical students. 20-question sets for each subject, a full 150-question simulator and a review of every mistake. In Kazakh and Russian.',
        adv1Title: 'NCIE-style questions',
        adv1Desc: 'Many questions come with an explanation. If you find a mistake, report it right under the question and we will check and fix it.',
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
  heroEyebrow: 'НЦНЭ · медицина и педиатрия', heroExamBtn: 'Симулятор экзамена', heroNote: 'Два пробника бесплатно и без регистрации',
  stat1Label: 'вопросов и минут — как на экзамене', stat2Label: 'язык меняется прямо во время теста', stat3Label: 'пробники открыты всем',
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
  heroEyebrow: 'НЦНЭ · медицина және педиатрия', heroExamBtn: 'Емтихан симуляторы', heroNote: 'Екі сынақ нұсқасы тегін, тіркелу қажет емес',
  stat1Label: 'сұрақ пен минут — емтихандағыдай', stat2Label: 'тіл тест кезінде ауысады', stat3Label: 'сынақ тесттер бәріне ашық',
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
  heroEyebrow: 'NCIE · medicine & pediatrics', heroExamBtn: 'Exam simulator', heroNote: 'Two trial tests are free, no sign-up',
  stat1Label: 'questions and minutes — as on the exam', stat2Label: 'switch language right during the test', stat3Label: 'practice tests open to everyone',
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
  examBackBtn: '← К сборникам по 20', examFactQuestions: 'вопросов', examFactMinutes: '180 минут',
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
  examBackBtn: '← 20 сұрақтық жинақтарға', examFactQuestions: 'сұрақ', examFactMinutes: '180 минут',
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
  examBackBtn: '← Back to 20-question sets', examFactQuestions: 'questions', examFactMinutes: '180 minutes',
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
  pfColTable: 'Сборники', pfColTableSub: 'Шкала - доля верных ответов в лучшей попытке',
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
  pfColTable: 'Жинақтар', pfColTableSub: 'Шкала - үздік әрекеттегі дұрыс жауаптардың үлесі',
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
  pfColTable: 'Sets', pfColTableSub: 'The scale shows the share of correct answers in your best attempt',
  pfColName: 'Set', pfColBest: 'Best', pfColCount: 'Attempts', pfColLast: 'Last', pfColStatus: 'Status',
  stPassed: 'Passed', stStarted: 'In progress', stFailed: 'Below pass mark', stNew: 'Not started',
  pfRecent: 'Recent attempts', pfRecentEmpty: 'No attempts yet. Start with a set.',
  pfKindCollection: 'Set', pfKindExam: 'Simulator', pfDeleted: 'Deleted set', pfToCollections: 'Go to sets',
  cardBest: 'Best: {n} / {t}', cardAttempts: 'Attempts: {n}',
});

// Оферта и политика конфиденциальности (окно из подвала сайта).
Object.assign(I18N.ru, {
  offerText: `Публичная оферта Protocol75
Редакция от 15.12.2026

1. Кто мы
Исполнитель - Варшавский Даниил Андреевич, ИИН 061021551114, плательщик специального налогового режима для самозанятых (далее - «Исполнитель», «мы»).
Сайт: protocol-75.surge.sh. Связь: Telegram @protocol_75, email akkty80@gmail.com.

2. Что это за договор
2.1. Это публичная оферта - предложение заключить договор на условиях ниже (статья 395 Гражданского кодекса Республики Казахстан).
2.2. Вы принимаете оферту (акцепт), когда регистрируетесь на сайте и отмечаете согласие, входите через Google или оплачиваете подписку. С этого момента договор считается заключённым.
2.3. Если вы не согласны с условиями - не пользуйтесь сайтом.

3. Что мы предоставляем
3.1. Доступ к материалам для самостоятельной подготовки к оценке знаний НЦНЭ: сборники вопросов, симулятор экзамена, разбор ошибок, статистика.
3.2. Вопросы составлены и перефразированы командой Protocol75 по темам экзамена. Сайт не связан с НЦНЭ (РОО «Национальный центр независимой экзаменации»), не является официальным источником и не содержит официальных экзаменационных материалов.
3.3. Мы не гарантируем, что такие же вопросы будут на вашем экзамене, и не отвечаем за результат экзамена.
3.4. Бесплатно и без регистрации открыты два пробника Мини-НЦНЭ («Пробный вариант 1» и «Пробный вариант 2», по 20 вопросов). Остальные сборники, свой тест и симуляторы экзамена доступны по подписке.
3.5. Сайт работает круглосуточно, кроме времени технических работ и сбоев.

4. Подписка и цена
4.1. Полный доступ (VIP) - 4 990 ₸ за 30 дней.
4.2. Оплата - через Kaspi QR на странице «Подписка». Сумма к оплате указана там же: она может быть меньше цены на 1-99 ₸ - по этой сумме мы находим ваш платёж.
4.3. После оплаты нажмите «Я оплатил». Администратор проверит платёж и откроет доступ на ваш аккаунт, обычно в течение суток. 30 дней отсчитываются с момента открытия доступа.
4.4. Подписка не продлевается автоматически, и деньги не списываются без вашего участия.
4.5. Мы можем менять цену. Новая цена не касается уже оплаченного срока.
4.6. Групповая подписка - для группы от 5 до 10 человек на 30 дней. Цена с каждого: 5 человек - 4 000 ₸, 6 - 3 900 ₸, 7 - 3 800 ₸, 8 - 3 700 ₸, 9 - 3 600 ₸, 10 - 3 500 ₸. Один участник (старший группы) платит одной суммой за все места, в том числе свободные. Пункты 4.2-4.5 действуют и здесь: точная сумма указана на странице «Группа».
4.7. После проверки платежа доступ получают все, кто уже вступил в группу. Кто вступит позже по ссылке, получит доступ сразу, но только до конца срока группы: этот срок для него не продлевается.
4.8. Пока подписка группы действует, заменить одного участника другим нельзя, можно только занять свободные места. Если участник вышел из группы, его доступ остаётся до конца срока, место не освобождается, отдельно за него деньги не возвращаются.
4.9. На каждую оплату полагается чек. Если вы его не получили, напишите в Telegram @protocol_75 - пришлём.

5. Возврат денег
5.1. Вы можете отказаться от подписки в любой день. В течение 1 часа после оплаты вернём всю сумму. Позже вернём деньги за неиспользованные дни: уплаченная сумма делится на 30 и умножается на число полных дней, которые остались до конца срока. Напишите в Telegram @protocol_75 или на akkty80@gmail.com: укажите email аккаунта и время оплаты. Доступ при этом закрывается.
5.2. Пока доступ ещё не открыт, деньги вернём по запросу в любое время. Если оплаченный доступ не открыт по нашей вине в течение 24 часов, вернём деньги полностью.
5.3. Деньги возвращаются тем же способом, которым вы платили, обычно в течение 3 рабочих дней и не позднее 10 календарных дней после обращения.
5.4. Эти условия не ограничивают другие права на возврат денег, которые даёт законодательство Республики Казахстан.
5.5. Если аккаунт заблокирован за нарушение раздела 7, деньги за неиспользованные дни возвращаются по запросу за вычетом подтверждённых убытков от нарушения.
5.6. Групповую подписку возвращаем только целиком и только тому, кто её оплатил, по правилам пунктов 5.1-5.4. Час на полный возврат считается с момента оплаты. При возврате доступ закрывается у всех участников. Если заблокирован один участник, остальные пользуются подпиской дальше.

6. Аккаунт
6.1. Один аккаунт - для одного человека. Одновременно аккаунт работает на одном устройстве: вход на новом устройстве завершает сеанс на прежнем.
6.2. Вы отвечаете за сохранность пароля и за действия под вашим аккаунтом.
6.3. Указывайте настоящий email - на него приходят письма для подтверждения и восстановления пароля.

7. Правила использования. Запрет на распространение вопросов
7.1. Все вопросы, варианты ответов, пояснения и подборки сборников - результат труда команды Protocol75. Они предоставляются только для вашей личной подготовки.
7.2. Запрещено:
- копировать, фотографировать, делать скриншоты и записывать экран с вопросами;
- пересылать, публиковать или продавать вопросы в любом виде: в чатах, Telegram-каналах, соцсетях, файлах, на других сайтах;
- передавать аккаунт или пароль другим людям, пользоваться одним аккаунтом вдвоём и более;
- автоматически скачивать материалы, обходить защиту сайта, вмешиваться в его работу.
7.3. На экранах с вопросами отображается водяной знак с идентификатором (ID) вашего аккаунта. По нему мы определяем, с какого аккаунта распространены материалы.
7.4. За нарушение пункта 7.2 мы навсегда блокируем аккаунт нарушителя и все его другие аккаунты без предупреждения. Повторная регистрация заблокированного лица также блокируется. Если считаете блокировку ошибкой, напишите нам - проверим.
7.5. Мы вправе требовать возмещения убытков, причинённых распространением материалов, в порядке, установленном законодательством Республики Казахстан.

8. Ответственность
8.1. Мы стараемся, чтобы сайт работал без перерывов, но не отвечаем за сбои у хостинга, Google Firebase, банков и интернет-провайдеров, если они произошли не по нашей вине.
8.2. Если по нашей вине оплаченный доступ не работал больше 24 часов подряд, мы продлим подписку на это время.
8.3. Наша ответственность ограничена суммой, которую вы заплатили за текущий срок подписки, кроме случаев, когда закон не допускает такого ограничения.

9. Изменение условий
9.1. Мы можем изменить оферту. Новая редакция публикуется на сайте с датой и действует с момента публикации. Если новые условия для вас хуже, к уже оплаченному сроку применяются те, что действовали на момент оплаты.

10. Споры
10.1. Претензию можно отправить в Telegram @protocol_75 или на akkty80@gmail.com. Обычно отвечаем в течение 3 рабочих дней, но не позднее 10 календарных дней.
10.2. Если договориться не удалось, вы вправе обратиться в Комитет по защите прав потребителей Министерства торговли и интеграции Республики Казахстан (контакты Комитета и субъектов досудебного урегулирования: www.gov.kz/memleket/entities/mti-kzpp) или в суд.`,
  privacyText: `Политика конфиденциальности Protocol75
Редакция от 15.12.2026

1. Кто обрабатывает данные
Оператор персональных данных - Варшавский Даниил Андреевич, ИИН 061021551114 (самозанятый). Связь: Telegram @protocol_75, email akkty80@gmail.com.
Политика составлена в соответствии с Законом Республики Казахстан «О персональных данных и их защите».

2. Какие данные мы собираем
2.1. Аккаунт: email и имя. Если вы входите через Google - имя и email из Google-аккаунта. Пароль хранит Google Firebase в зашифрованном виде, мы его не видим.
2.2. Служебные данные аккаунта: идентификатор (ID), дата регистрации, время входа и последней активности, отметка текущего устройства (время входа) для правила «одно устройство», роль, статус и срок подписки, отметка о блокировке, дата согласия и редакция документов, которые вы приняли.
2.3. Обучение: какие сборники и симуляторы вы проходили, результаты и время прохождения, список вопросов с ошибками, закладки и ваши заметки к вопросам.
2.4. Оплата: email, сумма, статус и время заявки «Я оплатил», журнал выдачи и снятия подписки. Данные карты и банковского счёта к нам не попадают - их обрабатывают Kaspi и банк.
2.5. Обращения: жалобы на вопросы (текст жалобы, вопрос, email) и переписка с поддержкой.
2.6. Технические данные: при входе Google Firebase обрабатывает IP-адрес и сведения о браузере для защиты аккаунтов. При загрузке шрифтов ваш браузер обращается к Google Fonts.
2.7. В вашем браузере (не у нас): язык, тема, незаконченные сборники и симуляторы.
2.8. Статистика посещений: сайт использует Google Analytics. Он получает обезличенные сведения - какие экраны вы открываете, начало и окончание тестов, регистрацию, нажатие «Я оплатил», жалобы на вопросы, а также тип устройства и браузера и примерный регион. Для этого в браузере сохраняются cookie Google Analytics. Email, имя и ID аккаунта в аналитику не передаются. Отключить cookie можно в настройках браузера. Рекламу и рекламные cookie мы не используем.
2.9. Группа: в какой группе вы состоите, её название, ваши очки и показатели в таблице группы, заявка на оплату группы.
2.10. Напоминания: включены ли письма, язык, адрес для уведомлений, который выдаёт ваш браузер (только если вы сами их включили), дата и порядковый номер последнего напоминания.

3. Зачем
- регистрация, вход и восстановление пароля;
- открытие оплаченного доступа и учёт оплат;
- статистика и «Мой прогресс»;
- обезличенная статистика посещений, чтобы улучшать сайт;
- напоминания о занятиях: если подписка действует, а тестов не было 3 дня, мы присылаем письмо на email аккаунта, не чаще раза в 3 дня. Письма включены у всех с подпиской, пока вы их не выключите. Уведомления в браузере приходят, только если вы их разрешили. Рекламы в напоминаниях нет. Отключить: «Прогресс» → «Напоминания»;
- соблюдение правила «один аккаунт - одно устройство»;
- защита материалов: водяной знак с ID аккаунта на экранах с вопросами, поиск аккаунтов, распространивших материалы, и их блокировка (раздел 7 оферты);
- ответы на обращения и исправление ошибок в вопросах;
- выполнение требований законодательства, в том числе налогового.

4. Основания и срок согласия
4.1. Согласие, которое вы даёте при регистрации (отметка «Я принимаю…») или при входе, и исполнение договора-оферты.
4.2. Согласие действует, пока существует аккаунт или пока вы его не отзовёте. Мы сохраняем дату согласия и редакцию документов.
4.3. В общедоступных источниках ваши данные мы не публикуем.

5. Где хранятся данные. Трансграничная передача
5.1. Данные хранятся и обрабатываются в сервисе Google Firebase (Google LLC и его аффилированные лица) на серверах за пределами Республики Казахстан. Напоминания отправляет программа на серверах GitHub (GitHub, Inc., США): для этого она читает email, имя, срок подписки, дату последнего теста и настройки напоминаний.
5.2. Принимая эту политику, вы соглашаетесь на трансграничную передачу ваших персональных данных в объёме, нужном для работы сайта.

6. Кто видит данные
6.1. Администраторы Protocol75 - в объёме, нужном для работы сайта.
6.2. Google - как поставщик хранения данных (Firebase) и статистики посещений (Google Analytics), по своим правилам защиты данных.
6.3. Государственные органы - только в случаях, предусмотренных законом.
6.4. Участники вашей группы - если вы сами создали группу или вступили в неё: имя, очки за неделю, а также процент верных ответов и лучший результат симулятора (проценты можно скрыть). Ответы и ошибки группа не видит. Открывший ссылку-приглашение видит название группы, число занятых мест и срок подписки. В рейтинге групп все вошедшие пользователи видят название группы, число участников, её общие очки за неделю и средний процент верных ответов, без имён.
6.5. Для напоминаний: GitHub (запуск рассылки), почтовый сервис, через который уходит письмо (email, имя и текст письма), и служба уведомлений вашего браузера (Google, Mozilla, Microsoft или Apple), если вы включили уведомления.
Мы не продаём данные и не передаём их никому, кроме перечисленных выше.

7. Как долго храним
7.1. Пока существует аккаунт.
7.2. Аккаунт можно удалить самому в разделе «Прогресс»: профиль, результаты, ошибки, закладки, заметки, жалобы на вопросы и строка в таблице группы удаляются сразу. Если удаляем мы по вашему запросу - не позднее 15 рабочих дней. Заявки на оплату и журнал подписок храним столько, сколько требует налоговое законодательство Республики Казахстан; отклонённые заявки удаляются вместе с аккаунтом. Настройки напоминаний удаляются вместе с аккаунтом, запись о последнем напоминании (ID, дата и номер) - примерно через 30 дней после него.
7.3. Сведения о блокировке за распространение материалов (ID, email, дата и причина) храним, чтобы не допустить повторной регистрации нарушителя.

8. Ваши права
Вы можете узнать, какие данные о вас хранятся, потребовать исправить или удалить их и отозвать согласие, в том числе на трансграничную передачу. Напишите в Telegram @protocol_75 или на akkty80@gmail.com - ответим в течение 3 рабочих дней. При отзыве согласия удаляем аккаунт и прекращаем обработку не позднее 15 рабочих дней, кроме данных, которые обязаны хранить по закону. Оплаченный доступ закрывается, деньги за неиспользованные дни возвращаются по разделу 5 оферты.

9. Защита
Доступ к данным ограничен правилами безопасности Firebase: каждый пользователь видит только свои данные (и таблицу своей группы, если состоит в ней), полный доступ - только у администраторов. Соединение с сайтом защищено (HTTPS). Если обнаружим нарушение безопасности данных, в течение одного рабочего дня сообщим об этом уполномоченному органу.

10. Изменения
Новая редакция публикуется на сайте с датой. О существенных изменениях сообщим на сайте.`,
});
Object.assign(I18N.kk, {
  offerText: `Protocol75 жария офертасы
15.12.2026 жылғы редакция

1. Біз кімбіз
Орындаушы - Варшавский Даниил Андреевич, ЖСН 061021551114, өзін-өзі жұмыспен қамтығандарға арналған арнаулы салық режимін төлеуші (бұдан әрі - «Орындаушы», «біз»).
Сайт: protocol-75.surge.sh. Байланыс: Telegram @protocol_75, email akkty80@gmail.com.

2. Бұл қандай шарт
2.1. Бұл - жария оферта, яғни төмендегі шарттармен шарт жасасу туралы ұсыныс (Қазақстан Республикасы Азаматтық кодексінің 395-бабы).
2.2. Сіз сайтта тіркеліп, келісіміңізді белгілегенде, Google арқылы кіргенде немесе жазылымды төлегенде офертаны қабылдайсыз (акцепт). Осы сәттен бастап шарт жасалды деп саналады.
2.3. Шарттармен келіспесеңіз, сайтты пайдаланбаңыз.

3. Біз не ұсынамыз
3.1. НЦНЭ білімді бағалауына өз бетінше дайындалуға арналған материалдарға қолжетімділік: сұрақтар жинақтары, емтихан симуляторы, қателерді талдау, статистика.
3.2. Сұрақтарды Protocol75 командасы емтихан тақырыптары бойынша құрастырып, қайта тұжырымдаған. Сайт НЦНЭ-мен (РҚБ «Ұлттық тәуелсіз емтихан орталығы») байланысты емес, ресми дереккөз болып табылмайды және ресми емтихан материалдарын қамтымайды.
3.3. Дәл осындай сұрақтардың емтиханыңызда болатынына кепілдік бермейміз және емтихан нәтижесіне жауап бермейміз.
3.4. Мини-НЦНЭ-нің екі сынақ нұсқасы («Сынақ нұсқасы 1» және «Сынақ нұсқасы 2», әрқайсысында 20 сұрақ) тегін, тіркелусіз ашық. Қалған жинақтар, өз тестіңіз және емтихан симуляторлары жазылыммен қолжетімді.
3.5. Сайт техникалық жұмыстар мен ақаулар уақытын қоспағанда, тәулік бойы жұмыс істейді.

4. Жазылым және баға
4.1. Толық қолжетімділік (VIP) - 30 күнге 4 990 ₸.
4.2. Төлем - «Жазылым» бетіндегі Kaspi QR арқылы. Төленетін сома сол жерде көрсетілген: ол бағадан 1-99 ₸-ге аз болуы мүмкін - осы сома бойынша төлеміңізді табамыз.
4.3. Төлегеннен кейін «Мен төледім» батырмасын басыңыз. Әкімші төлемді тексеріп, аккаунтыңызға қолжетімділікті ашады, әдетте бір тәулік ішінде. 30 күн қолжетімділік ашылған сәттен бастап есептеледі.
4.4. Жазылым автоматты түрде ұзартылмайды, ақша сіздің қатысуыңызсыз шешілмейді.
4.5. Бағаны өзгерте аламыз. Жаңа баға бұрын төленген мерзімге қолданылмайды.
4.6. Топтық жазылым - 5-тен 10-ға дейін адамнан тұратын топқа 30 күнге. Әр адамнан алынатын баға: 5 адам - 4 000 ₸, 6 - 3 900 ₸, 7 - 3 800 ₸, 8 - 3 700 ₸, 9 - 3 600 ₸, 10 - 3 500 ₸. Бір қатысушы (топ басшысы) барлық орын үшін, соның ішінде бос орындар үшін де, бір сомамен төлейді. 4.2-4.5-тармақтар мұнда да қолданылады: нақты сома «Топ» бетінде көрсетілген.
4.7. Төлем тексерілгеннен кейін қолжетімділікті топқа қосылып үлгергендердің бәрі алады. Кейін сілтеме арқылы қосылған адам қолжетімділікті бірден алады, бірақ тек топ мерзімінің соңына дейін: ол үшін бұл мерзім ұзартылмайды.
4.8. Топ жазылымы қолданылып тұрғанда бір қатысушыны басқасымен ауыстыруға болмайды, тек бос орындарға қосылуға болады. Қатысушы топтан шықса, оның қолжетімділігі мерзім соңына дейін сақталады, орын босамайды, ол үшін ақша бөлек қайтарылмайды.
4.9. Әр төлемге чек беріледі. Оны алмасаңыз, Telegram @protocol_75 арқылы жазыңыз - жібереміз.

5. Ақшаны қайтару
5.1. Жазылымнан кез келген күні бас тарта аласыз. Төлегеннен кейін 1 сағат ішінде барлық соманы қайтарамыз. Одан кейін пайдаланылмаған күндердің ақшасын қайтарамыз: төленген сома 30-ға бөлініп, мерзім соңына дейін қалған толық күндер санына көбейтіледі. Telegram @protocol_75 немесе akkty80@gmail.com мекенжайына жазыңыз: аккаунттың email-ін және төлем уақытын көрсетіңіз. Бұл ретте қолжетімділік жабылады.
5.2. Қолжетімділік әлі ашылмаса, ақшаны сұрау бойынша кез келген уақытта қайтарамыз. Төленген қолжетімділік біздің кінәмізбен 24 сағат ішінде ашылмаса, ақшаны толық қайтарамыз.
5.3. Ақша төлем жасалған тәсілмен, әдетте 3 жұмыс күні ішінде және өтініштен кейін 10 күнтізбелік күннен кешіктірілмей қайтарылады.
5.4. Бұл шарттар Қазақстан Республикасының заңнамасы ақшаны қайтаруға қатысты беретін басқа құқықтарды шектемейді.
5.5. Аккаунт 7-бөлімді бұзғаны үшін бұғатталса, пайдаланылмаған күндердің ақшасы сұрау бойынша, бұзушылықтан келген расталған залал шегеріліп қайтарылады.
5.6. Топтық жазылым үшін ақша тек бүкіл топ бойынша және тек төлеген адамға 5.1-5.4-тармақтардың ережелері бойынша қайтарылады. Толық қайтаруға берілетін бір сағат төлем жасалған сәттен есептеледі. Ақша қайтарылғанда қолжетімділік барлық қатысушыға жабылады. Бір қатысушы бұғатталса, қалғандары жазылымды әрі қарай пайдаланады.

6. Аккаунт
6.1. Бір аккаунт - бір адамға. Аккаунт бір уақытта бір құрылғыда жұмыс істейді: жаңа құрылғыдан кірсеңіз, алдыңғы құрылғыдағы сеанс аяқталады.
6.2. Құпиясөздің сақталуына және аккаунтыңыздан жасалған әрекеттерге өзіңіз жауап бересіз.
6.3. Нақты email көрсетіңіз - растау және құпиясөзді қалпына келтіру хаттары соған келеді.

7. Пайдалану ережелері. Сұрақтарды таратуға тыйым
7.1. Барлық сұрақтар, жауап нұсқалары, түсіндірмелер және жинақтар - Protocol75 командасының еңбегі. Олар тек сіздің жеке дайындығыңыз үшін беріледі.
7.2. Тыйым салынады:
- сұрақтары бар экранды көшіруге, суретке түсіруге, скриншот жасауға және жазып алуға;
- сұрақтарды кез келген түрде жіберуге, жариялауға немесе сатуға: чаттарда, Telegram-арналарда, әлеуметтік желілерде, файлдарда, басқа сайттарда;
- аккаунтты немесе құпиясөзді басқа адамдарға беруге, бір аккаунтты екі не одан көп адам болып пайдалануға;
- материалдарды автоматты түрде жүктеп алуға, сайттың қорғанысын айналып өтуге, оның жұмысына араласуға.
7.3. Сұрақтары бар экрандарда аккаунтыңыздың сәйкестендіргіші (ID) бар су таңбасы көрсетіледі. Ол арқылы материалдардың қай аккаунттан таратылғанын анықтаймыз.
7.4. 7.2-тармақты бұзғаны үшін бұзушының аккаунтын және оның барлық басқа аккаунттарын ескертусіз біржола бұғаттаймыз. Бұғатталған адамның қайта тіркелуі де бұғатталады. Бұғаттауды қате деп санасаңыз, бізге жазыңыз - тексереміз.
7.5. Материалдарды таратудан келтірілген залалды Қазақстан Республикасының заңнамасында белгіленген тәртіппен өтеуді талап етуге құқылымыз.

8. Жауапкершілік
8.1. Сайттың үздіксіз жұмыс істеуіне тырысамыз, бірақ хостингтегі, Google Firebase-тегі, банктердегі және интернет-провайдерлердегі ақаулар біздің кінәмізден болмаса, оларға жауап бермейміз.
8.2. Төленген қолжетімділік біздің кінәмізбен қатарынан 24 сағаттан астам жұмыс істемесе, жазылымды сол уақытқа ұзартамыз.
8.3. Біздің жауапкершілігіміз жазылымның ағымдағы мерзімі үшін сіз төлеген сомамен шектеледі, бұған заң мұндай шектеуге жол бермейтін жағдайлар кірмейді.

9. Шарттарды өзгерту
9.1. Офертаны өзгерте аламыз. Жаңа редакция сайтта күнімен жарияланады және жарияланған сәттен бастап қолданылады. Жаңа шарттар сіз үшін тиімсіз болса, бұрын төленген мерзімге төлем кезіндегі шарттар қолданылады.

10. Даулар
10.1. Талап-шағымды Telegram @protocol_75 немесе akkty80@gmail.com мекенжайына жіберуге болады. Әдетте 3 жұмыс күні ішінде, бірақ 10 күнтізбелік күннен кешіктірмей жауап береміз.
10.2. Келісу мүмкін болмаса, Қазақстан Республикасы Сауда және интеграция министрлігінің Тұтынушылардың құқықтарын қорғау комитетіне (Комитеттің және сотқа дейінгі реттеу субъектілерінің байланыс деректері: www.gov.kz/memleket/entities/mti-kzpp) немесе сотқа жүгінуге құқылысыз.`,
  privacyText: `Protocol75 құпиялылық саясаты
15.12.2026 жылғы редакция

1. Деректерді кім өңдейді
Дербес деректердің операторы - Варшавский Даниил Андреевич, ЖСН 061021551114 (өзін-өзі жұмыспен қамтыған). Байланыс: Telegram @protocol_75, email akkty80@gmail.com.
Саясат Қазақстан Республикасының «Дербес деректер және оларды қорғау туралы» Заңына сәйкес жасалған.

2. Қандай деректер жинаймыз
2.1. Аккаунт: email және аты. Google арқылы кірсеңіз - Google аккаунтындағы аты мен email. Құпиясөзді Google Firebase шифрланған түрде сақтайды, біз оны көрмейміз.
2.2. Аккаунттың қызметтік деректері: сәйкестендіргіш (ID), тіркелу күні, кіру және соңғы белсенділік уақыты, «бір құрылғы» ережесі үшін ағымдағы құрылғының белгісі (кіру уақыты), рөлі, жазылымның мәртебесі мен мерзімі, бұғаттау белгісі, келісім күні және сіз қабылдаған құжаттардың редакциясы.
2.3. Оқу: қандай жинақтар мен симуляторлардан өткеніңіз, нәтижелер мен өту уақыты, қате жауап берілген сұрақтар тізімі, бетбелгілер және сұрақтарға жазған жазбаларыңыз.
2.4. Төлем: «Мен төледім» өтінімінің email-і, сомасы, мәртебесі және уақыты, жазылымды беру мен алып тастау журналы. Карта мен банк шотының деректері бізге келмейді - оларды Kaspi мен банк өңдейді.
2.5. Өтініштер: сұрақтарға шағымдар (шағым мәтіні, сұрақ, email) және қолдау қызметімен хат алмасу.
2.6. Техникалық деректер: кіру кезінде Google Firebase аккаунттарды қорғау үшін IP-мекенжайды және браузер туралы мәліметтерді өңдейді. Қаріптерді жүктегенде браузеріңіз Google Fonts-қа жүгінеді.
2.7. Браузеріңізде (бізде емес): тіл, тақырып, аяқталмаған жинақтар мен симуляторлар.
2.8. Келу статистикасы: сайт Google Analytics қолданады. Ол иесіздендірілген мәліметтерді алады - қандай экрандарды ашатыныңыз, тесттердің басталуы мен аяқталуы, тіркелу, «Мен төледім» батырмасын басу, сұрақтарға шағымдар, сондай-ақ құрылғы мен браузер түрі және шамамен аймақ. Бұл үшін браузерде Google Analytics cookie-лері сақталады. Email, аты және аккаунт ID-сі аналитикаға берілмейді. Cookie-лерді браузер баптауларында өшіруге болады. Жарнаманы және жарнамалық cookie-лерді пайдаланбаймыз.
2.9. Топ: қай топта екеніңіз, оның атауы, топ кестесіндегі ұпайларыңыз бен көрсеткіштеріңіз, топ төлемінің өтінімі.
2.10. Еске салу: хаттар қосулы ма, тіл, браузеріңіз беретін хабарландыру мекенжайы (тек өзіңіз қоссаңыз), соңғы еске салудың күні мен реттік нөмірі.

3. Не үшін
- тіркелу, кіру және құпиясөзді қалпына келтіру;
- төленген қолжетімділікті ашу және төлемдерді есепке алу;
- статистика және «Менің үлгерімім»;
- сайтты жақсарту үшін иесіздендірілген келу статистикасы;
- сабақ туралы еске салу: жазылым жарамды болып, 3 күн тест өтпесеңіз, аккаунт email-іне хат жібереміз, 3 күнде бір реттен жиі емес. Хаттар жазылымы бар барлық адамда өзіңіз өшіргенше қосулы тұрады. Браузердегі хабарландыру тек рұқсат берсеңіз келеді. Еске салуда жарнама жоқ. Өшіру: «Үлгерім» → «Еске салу»;
- «бір аккаунт - бір құрылғы» ережесін сақтау;
- материалдарды қорғау: сұрақтары бар экрандардағы аккаунт ID-сі бар су таңбасы, материалдарды таратқан аккаунттарды табу және оларды бұғаттау (офертаның 7-бөлімі);
- өтініштерге жауап беру және сұрақтардағы қателерді түзету;
- заңнаманың, оның ішінде салық заңнамасының талаптарын орындау.

4. Негіздер және келісім мерзімі
4.1. Тіркелу кезінде («Қабылдаймын» белгісі) немесе кіргенде беретін келісіміңіз және оферта-шартты орындау.
4.2. Келісім аккаунт бар болғанша немесе сіз оны кері қайтарып алғанша қолданылады. Келісім күнін және құжаттардың редакциясын сақтаймыз.
4.3. Деректеріңізді жалпыға қолжетімді көздерде жарияламаймыз.

5. Деректер қайда сақталады. Трансшекаралық беру
5.1. Деректер Google Firebase қызметінде (Google LLC және оның үлестес тұлғалары) Қазақстан Республикасынан тыс серверлерде сақталады және өңделеді. Еске салуды GitHub (GitHub, Inc., АҚШ) серверлеріндегі бағдарлама жібереді: ол үшін email, атыңызды, жазылым мерзімін, соңғы тест күнін және еске салу баптауларын оқиды.
5.2. Осы саясатты қабылдай отырып, сіз дербес деректеріңізді сайттың жұмысына қажетті көлемде трансшекаралық беруге келісесіз.

6. Деректерді кім көреді
6.1. Protocol75 әкімшілері - сайттың жұмысына қажетті көлемде.
6.2. Google - деректерді сақтау (Firebase) және келу статистикасы (Google Analytics) қызметтерін жеткізуші ретінде, өзінің деректерді қорғау ережелері бойынша.
6.3. Мемлекеттік органдар - тек заңда көзделген жағдайларда.
6.4. Топ мүшелері - егер топты өзіңіз құрсаңыз немесе оған қосылсаңыз: атыңыз, апталық ұпайыңыз, сондай-ақ дұрыс жауап пайызы мен симулятордағы үздік нәтиже (пайыздарды жасыруға болады). Топ жауаптар мен қателерді көрмейді. Шақыру сілтемесін ашқан адам топтың атауын, бос емес орын санын және жазылым мерзімін көреді. Топтар рейтингінде барлық кірген пайдаланушы топтың атауын, мүшелер санын, апталық жалпы ұпайын және дұрыс жауаптардың орташа пайызын есімдерсіз көреді.
6.5. Еске салу үшін: GitHub (жіберуді іске қосу), хат жіберілетін пошта қызметі (email, атыңыз және хат мәтіні) және хабарландыруды қоссаңыз, браузеріңіздің хабарландыру қызметі (Google, Mozilla, Microsoft немесе Apple).
Біз деректерді сатпаймыз және жоғарыда аталғандардан басқа ешкімге бермейміз.

7. Қанша уақыт сақтаймыз
7.1. Аккаунт бар болғанша.
7.2. Аккаунтты «Үлгерім» бөлімінде өзіңіз жоя аласыз: профиль, нәтижелер, қателер, бетбелгілер, жазбалар, сұрақтарға шағымдар және топ кестесіндегі жол бірден жойылады. Сұрауыңыз бойынша біз жойсақ - 15 жұмыс күнінен кешіктірмейміз. Төлем өтінімдері мен жазылымдар журналын Қазақстан Республикасының салық заңнамасы талап ететін мерзімде сақтаймыз; қабылданбаған өтінімдер аккаунтпен бірге жойылады. Еске салу баптаулары аккаунтпен бірге, ал соңғы еске салу туралы жазба (ID, күні және нөмірі) одан кейін шамамен 30 күннен соң жойылады.
7.3. Материалдарды таратқаны үшін бұғаттау туралы мәліметтерді (ID, email, күні мен себебі) бұзушының қайта тіркелуіне жол бермеу үшін сақтаймыз.

8. Сіздің құқықтарыңыз
Сіз өзіңіз туралы қандай деректер сақталатынын біле аласыз, оларды түзетуді немесе жоюды талап ете аласыз және келісіміңізді, соның ішінде трансшекаралық беруге келісімді кері қайтарып ала аласыз. Telegram @protocol_75 немесе akkty80@gmail.com мекенжайына жазыңыз - 3 жұмыс күні ішінде жауап береміз. Келісім кері қайтарылғанда, заң бойынша сақтауға міндетті деректерді қоспағанда, аккаунтты жойып, өңдеуді 15 жұмыс күнінен кешіктірмей тоқтатамыз. Төленген қолжетімділік жабылады, пайдаланылмаған күндердің ақшасы офертаның 5-бөлімі бойынша қайтарылады.

9. Қорғау
Деректерге қолжетімділік Firebase қауіпсіздік ережелерімен шектелген: әр пайдаланушы тек өз деректерін (және топта болса, өз тобының кестесін) көреді, толық қолжетімділік тек әкімшілерде. Сайтпен байланыс қорғалған (HTTPS). Деректер қауіпсіздігінің бұзылғанын анықтасақ, бір жұмыс күні ішінде уәкілетті органға хабарлаймыз.

10. Өзгерістер
Жаңа редакция сайтта күнімен жарияланады. Елеулі өзгерістер туралы сайтта хабарлаймыз.`,
});
Object.assign(I18N.en, {
  offerText: `Protocol75 public offer
Version of 15.12.2026

1. Who we are
The provider is Daniil Andreyevich Varshavsky, IIN 061021551114, a self-employed person under the special tax regime (the "Provider", "we").
Site: protocol-75.surge.sh. Contact: Telegram @protocol_75, email akkty80@gmail.com.

2. What this agreement is
2.1. This is a public offer - a proposal to conclude an agreement on the terms below (Article 395 of the Civil Code of the Republic of Kazakhstan).
2.2. You accept the offer when you register on the site and tick the consent box, sign in with Google or pay for a subscription. From that moment the agreement is concluded.
2.3. If you do not agree with the terms, do not use the site.

3. What we provide
3.1. Access to materials for preparing on your own for the NCIE knowledge assessment: question sets, an exam simulator, mistake review and statistics.
3.2. The questions were written and paraphrased by the Protocol75 team based on exam topics. The site is not affiliated with the NCIE (National Center for Independent Examination), is not an official source and contains no official exam materials.
3.3. We do not guarantee that the same questions will appear on your exam and are not responsible for your exam result.
3.4. Two Mini-NCIE practice tests ("Trial test 1" and "Trial test 2", 20 questions each) are free and need no registration. The other sets, your own test and the exam simulators need a subscription.
3.5. The site works around the clock, except during maintenance and outages.

4. Subscription and price
4.1. Full access (VIP) costs 4,990 ₸ for 30 days.
4.2. You pay by Kaspi QR on the "Subscription" page. The amount to pay is shown there: it may be 1-99 ₸ less than the price - this is how we find your payment.
4.3. After paying, press "I have paid". An administrator checks the payment and opens access for your account, usually within a day. The 30 days start when access is opened.
4.4. The subscription does not renew automatically, and no money is charged without your action.
4.5. We may change the price. A new price does not affect a period you have already paid for.
4.6. A group subscription is for a group of 5 to 10 people for 30 days. Price per person: 5 people - 4,000 ₸, 6 - 3,900 ₸, 7 - 3,800 ₸, 8 - 3,700 ₸, 9 - 3,600 ₸, 10 - 3,500 ₸. One member (the group owner) pays a single amount for all seats, including empty ones. Clauses 4.2-4.5 apply here too: the exact amount is shown on the "Group" page.
4.7. Once the payment is checked, everyone who has already joined the group gets access. Those who join later by the link get access at once, but only until the end of the group's period: it is not extended for them.
4.8. While the group subscription is active, one member cannot be replaced by another; only empty seats can be filled. If a member leaves the group, their access stays until the end of the period, the seat is not freed and there is no separate refund for it.
4.9. Every payment comes with a receipt. If you have not received it, write to Telegram @protocol_75 and we will send it.

5. Refunds
5.1. You may cancel the subscription on any day. Within 1 hour of payment we refund the full amount. Later we refund the unused days: the amount paid is divided by 30 and multiplied by the number of full days left until the end of the period. Write to Telegram @protocol_75 or akkty80@gmail.com with your account email and the time of payment. Access is then closed.
5.2. While access has not been opened yet, we refund on request at any time. If paid access is not opened through our fault within 24 hours, we refund in full.
5.3. Money is returned the same way you paid, usually within 3 business days and no later than 10 calendar days after your request.
5.4. These terms do not limit any other refund rights you have under the law of the Republic of Kazakhstan.
5.5. If an account is blocked for violating section 7, the unused days are refunded on request, less confirmed losses caused by the violation.
5.6. A group subscription is refunded only for the whole group and only to the person who paid for it, under clauses 5.1-5.4. The one hour for a full refund starts at the time of payment. On a refund, access is closed for all members. If one member is blocked, the others keep using the subscription.

6. Account
6.1. One account is for one person. An account works on one device at a time: signing in on a new device ends the session on the previous one.
6.2. You are responsible for keeping your password safe and for actions under your account.
6.3. Use a real email - confirmation and password reset emails are sent to it.

7. Rules of use. Ban on distributing questions
7.1. All questions, answer options, explanations and question sets are the work of the Protocol75 team. They are provided only for your personal preparation.
7.2. It is prohibited to:
- copy, photograph, screenshot or record the screen with questions;
- forward, publish or sell questions in any form: in chats, Telegram channels, social networks, files or on other sites;
- give your account or password to others, or share one account between two or more people;
- download materials automatically, bypass the site's protection or interfere with its operation.
7.3. Screens with questions show a watermark with your account identifier (ID). We use it to identify the account from which materials were distributed.
7.4. For violating clause 7.2 we permanently block the violator's account and all of their other accounts without warning. New registrations by a blocked person are also blocked. If you think the block is a mistake, write to us and we will check.
7.5. We may claim compensation for losses caused by distributing the materials, as provided by the law of the Republic of Kazakhstan.

8. Liability
8.1. We try to keep the site running without interruptions but are not responsible for outages at the hosting provider, Google Firebase, banks or internet providers that are not our fault.
8.2. If paid access did not work through our fault for more than 24 hours in a row, we extend the subscription by that time.
8.3. Our liability is limited to the amount you paid for the current subscription period, except where the law does not allow such a limit.

9. Changes to the terms
9.1. We may change the offer. A new version is published on the site with its date and applies from publication. If the new terms are worse for you, the terms in force at the time of payment apply to a period already paid.

10. Disputes
10.1. You can send a claim to Telegram @protocol_75 or akkty80@gmail.com. We usually reply within 3 business days and no later than 10 calendar days.
10.2. If we cannot agree, you may apply to the Consumer Protection Committee of the Ministry of Trade and Integration of the Republic of Kazakhstan (contacts of the Committee and of pre-trial dispute resolution bodies: www.gov.kz/memleket/entities/mti-kzpp) or to a court.`,
  privacyText: `Protocol75 privacy policy
Version of 15.12.2026

1. Who processes the data
The personal data operator is Daniil Andreyevich Varshavsky, IIN 061021551114 (self-employed). Contact: Telegram @protocol_75, email akkty80@gmail.com.
This policy follows the Law of the Republic of Kazakhstan "On Personal Data and Their Protection".

2. What data we collect
2.1. Account: email and name. If you sign in with Google - the name and email from your Google account. Your password is stored encrypted by Google Firebase; we never see it.
2.2. Account service data: identifier (ID), registration date, sign-in and last activity time, current device marker (sign-in time) for the one-device rule, role, subscription status and period, block status, the date of consent and the version of the documents you accepted.
2.3. Learning: which sets and simulators you took, results and completion time, the list of questions you got wrong, bookmarks and your notes on questions.
2.4. Payment: email, amount, status and time of the "I have paid" request, and a log of subscriptions granted and removed. Card and bank account details never reach us - they are processed by Kaspi and the bank.
2.5. Requests: question reports (report text, question, email) and correspondence with support.
2.6. Technical data: when you sign in, Google Firebase processes your IP address and browser details to protect accounts. When fonts load, your browser contacts Google Fonts.
2.7. In your browser (not with us): language, theme, unfinished sets and simulators.
2.8. Visit statistics: the site uses Google Analytics. It receives non-identifying information - which screens you open, test starts and finishes, sign-ups, "I have paid" clicks, question reports, plus device and browser type and approximate region. Google Analytics cookies are stored in your browser for this. Your email, name and account ID are not sent to analytics. You can turn off cookies in your browser settings. We do not use ads or advertising cookies.
2.9. Group: which group you are in, its name, your points and figures in the group table, and the group payment request.
2.10. Reminders: whether emails are on, the language, the notification address issued by your browser (only if you turned notifications on), and the date and sequence number of the last reminder.

3. Why
- registration, sign-in and password recovery;
- opening paid access and recording payments;
- statistics and "My progress";
- non-identifying visit statistics to improve the site;
- study reminders: if your subscription is active and you have taken no tests for 3 days, we send an email to your account address, at most once every 3 days. Emails are on for everyone with a subscription until you turn them off. Browser notifications arrive only if you allowed them. Reminders contain no advertising. To turn them off: "Progress" → "Reminders";
- enforcing the one-account-one-device rule;
- protecting materials: a watermark with the account ID on screens with questions, finding accounts that distributed materials, and blocking them (section 7 of the offer);
- answering requests and fixing errors in questions;
- meeting legal requirements, including tax law.

4. Legal basis and term of consent
4.1. The consent you give when registering (the "I accept…" box) or signing in, and performance of the offer agreement.
4.2. The consent is valid while the account exists or until you withdraw it. We keep the date of consent and the version of the documents.
4.3. We do not publish your data in publicly available sources.

5. Where data is stored. Cross-border transfer
5.1. Data is stored and processed in Google Firebase (Google LLC and its affiliates) on servers outside the Republic of Kazakhstan. Reminders are sent by a program running on GitHub servers (GitHub, Inc., USA): to do this it reads your email, name, subscription period, last test date and reminder settings.
5.2. By accepting this policy, you consent to the cross-border transfer of your personal data to the extent needed for the site to work.

6. Who can see the data
6.1. Protocol75 administrators - to the extent needed for the site to work.
6.2. Google - as the provider of data storage (Firebase) and visit statistics (Google Analytics), under its own data protection rules.
6.3. Government authorities - only where required by law.
6.4. Members of your group - if you created a group or joined one: your name, weekly points, percentage of correct answers and best simulator result (percentages can be hidden). The group does not see your answers or mistakes. Anyone who opens the invitation link sees the group name, the number of seats taken and the subscription period. In the group ranking all signed-in users see the group name, number of members, its total weekly points and average percentage of correct answers, without names.
6.5. For reminders: GitHub (runs the mailing), the email service that delivers the message (email, name and message text), and your browser's notification service (Google, Mozilla, Microsoft or Apple) if you turned notifications on.
We do not sell data or share it with anyone other than those listed above.

7. How long we keep it
7.1. As long as the account exists.
7.2. You can delete your account yourself in the "Progress" section: your profile, results, mistakes, bookmarks, notes, question reports and your row in the group table are deleted at once. If we delete it at your request, this takes no more than 15 business days. Payment requests and the subscription log are kept for as long as Kazakhstan tax law requires; declined requests are deleted with the account. Reminder settings are deleted with the account; the record of the last reminder (ID, date and number) is deleted about 30 days after it was sent.
7.3. Records of blocks for distributing materials (ID, email, date and reason) are kept to prevent the violator from registering again.

8. Your rights
You may find out what data we hold about you, ask us to correct or delete it, and withdraw your consent, including consent to cross-border transfer. Write to Telegram @protocol_75 or akkty80@gmail.com - we reply within 3 business days. If you withdraw consent, we delete the account and stop processing within 15 business days, except for data the law requires us to keep. Paid access ends, and unused days are refunded under section 5 of the offer.

9. Security
Access to data is limited by Firebase security rules: each user sees only their own data (and their group's table, if they are in a group), and only administrators have full access. The connection to the site is protected (HTTPS). If we discover a data security breach, we will notify the authorised body within one business day.

10. Changes
A new version is published on the site with its date. We will announce significant changes on the site.`,
});

// Карточка «Скоро новые сборники» в конце списка сборников.
Object.assign(UI_EXTRA.ru, { soonBadge: 'Скоро', soonTitle: 'Новые сборники', soonText: 'Готовим и проверяем новые сборники. Они появятся здесь, следите за обновлениями.' });
Object.assign(UI_EXTRA.kk, { soonBadge: 'Жақында', soonTitle: 'Жаңа жинақтар', soonText: 'Жаңа жинақтарды дайындап, тексеріп жатырмыз. Олар осында пайда болады, жаңартуларды қадағалаңыз.' });
Object.assign(UI_EXTRA.en, { soonBadge: 'Soon', soonTitle: 'New collections', soonText: 'We are preparing and checking new collections. They will appear here, stay tuned.' });

// Короткие подписи для нижней панели разделов на телефоне.
// Групповые тарифы (карточка «Тариф» на главной и экран оплаты). {n} — число человек.
Object.assign(UI_EXTRA.ru, { groupTitle: 'Группой дешевле', groupRow: '{n} человек', groupEach: 'с каждого / мес', groupNote: 'Один платит сразу за всех, остальные вступают по ссылке.', groupNoteMine: 'Участники, рейтинг недели и общая цель вашей группы.' });
Object.assign(UI_EXTRA.kk, { groupTitle: 'Топпен арзанырақ', groupRow: '{n} адам', groupEach: 'әр адамнан / ай', groupNote: 'Бір адам бәрі үшін төлейді, қалғандары сілтеме арқылы қосылады.', groupNoteMine: 'Тобыңыздың мүшелері, апта рейтингі және ортақ мақсаты.' });
Object.assign(UI_EXTRA.en, { groupTitle: 'Cheaper as a group', groupRow: '{n} people', groupEach: 'per person / mo', groupNote: 'One person pays for everyone, the rest join by link.', groupNoteMine: 'Members, weekly ranking and shared goal of your group.' });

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
  payReqRejected: 'Заявка от {date} отклонена: перевод не найден. Проверьте, что указали email в комментарии, и отправьте заявку снова или напишите @protocol_75 в Telegram.',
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
  payReqRejected: '{date} өтінімі қабылданбады: аударым табылмады. Түсініктемеде email жазылғанын тексеріп, өтінімді қайта жіберіңіз немесе Telegram-да @protocol_75-ге жазыңыз.',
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
  payReqRejected: 'The request from {date} was declined: the transfer was not found. Check that you put your email in the comment and send the request again, or message @protocol_75 on Telegram.',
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
  pfMiniEmpty: 'Вы ещё не проходили Мини-НЦНЭ. В сборнике 20 вопросов: удобно тренироваться понемногу.',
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
  pfMiniEmpty: 'Мини-НЦНЭ-ні әлі өтпедіңіз. Бір жинақта 20 сұрақ: аз-аздан жаттығуға ыңғайлы.',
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
  pfMiniEmpty: 'You have not taken a Mini-NCIE yet. A collection has 20 questions, so it is easy to practise a little at a time.',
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
  payReqRejected: 'Заявка от {date} отклонена: платёж не найден. Проверьте, что перевели ровно указанную сумму, и отправьте заявку снова или напишите @protocol_75 в Telegram.',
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
  payReqRejected: '{date} өтінімі қабылданбады: төлем табылмады. Көрсетілген соманы дәл аударғаныңызды тексеріп, өтінімді қайта жіберіңіз немесе Telegram-да @protocol_75-ге жазыңыз.',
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
  payReqRejected: 'The request from {date} was declined: the payment was not found. Check that you paid exactly the amount shown and send the request again, or message @protocol_75 on Telegram.',
});

// Согласие с офертой и политикой при регистрации / входе; строка о запрете распространения на экране теста
Object.assign(I18N.ru, {
  authConsentPrefixReg: "Я принимаю ", authConsentPrefixLogin: "Продолжая, вы принимаете ",
  authConsentOffer: "условия оферты", authConsentMiddle: " и ", authConsentPrivacy: "политику конфиденциальности",
  authConsentSuffixReg: ", в том числе согласие на обработку и трансграничную передачу персональных данных.", authConsentSuffixLogin: ", в том числе согласие на обработку и трансграничную передачу персональных данных.",
  authConsentRequired: "Отметьте, что принимаете условия оферты и политику конфиденциальности.",
  testCopyNotice: "Вопросы - только для личной подготовки. Копировать и распространять их запрещено: аккаунт блокируется навсегда (оферта, раздел 7).",
});
Object.assign(I18N.kk, {
  authConsentPrefixReg: "", authConsentPrefixLogin: "Жалғастыра отырып, сіз ",
  authConsentOffer: "Оферта шарттарын", authConsentMiddle: " және ", authConsentPrivacy: "құпиялылық саясатын",
  authConsentSuffixReg: ", соның ішінде дербес деректерді өңдеуге және трансшекаралық беруге келісімді қабылдаймын.", authConsentSuffixLogin: ", соның ішінде дербес деректерді өңдеуге және трансшекаралық беруге келісімді қабылдайсыз.",
  authConsentRequired: "Оферта шарттары мен құпиялылық саясатын қабылдайтыныңызды белгілеңіз.",
  testCopyNotice: "Сұрақтар тек жеке дайындыққа арналған. Оларды көшіруге және таратуға тыйым салынады: аккаунт біржола бұғатталады (оферта, 7-бөлім).",
});
Object.assign(I18N.en, {
  authConsentPrefixReg: "I accept the ", authConsentPrefixLogin: "By continuing, you accept the ",
  authConsentOffer: "terms of the offer", authConsentMiddle: " and the ", authConsentPrivacy: "privacy policy",
  authConsentSuffixReg: ", including consent to the processing and cross-border transfer of my personal data.", authConsentSuffixLogin: ", including consent to the processing and cross-border transfer of your personal data.",
  authConsentRequired: "Please confirm that you accept the terms of the offer and the privacy policy.",
  testCopyNotice: "Questions are for your personal preparation only. Copying and sharing them is prohibited: the account is blocked permanently (offer, section 7).",
});

// Закладки, заметки, «Продолжить подготовку», приложение на телефон, удаление аккаунта
Object.assign(UI_EXTRA.ru, {
  bookmarkAdd: 'В закладки',
  bookmarkOn: 'В закладках',
  noteTitle: 'Моя заметка',
  notePlaceholder: 'Например: запомнить, что при ... выбирают ...',
  noteHint: 'Видна только вам. Сохраняется сама.',
  noteFull: 'Заметок уже 200 - это максимум. Удалите ненужные, чтобы добавить новую.',
  bookmarksTitle: 'Мои закладки',
  bookmarksRepeat: 'Пройти закладки',
  bookmarksSub: 'Вопросов в закладках: {n}, заметок: {notes}. Тест берёт первые 50 закладок; неверные ответы попадают в «Мои ошибки».',
  bookmarksNoneYet: 'Закладок пока нет. Во время теста нажмите «В закладки» под вопросом, чтобы вернуться к нему позже.',
  bookmarksExitConfirm: 'Выйти из теста по закладкам? Ответы этого прохождения не сохранятся.',
  bookmarksResultSub: 'Тест по вашим закладкам. Неверные ответы добавлены в «Мои ошибки».',
  bookmarksRetry: 'Пройти закладки ещё раз',
  continueHello: 'С возвращением, {name}!',
  continueHelloNoName: 'С возвращением!',
  continueDays: 'До НЦНЭ примерно {n} дн.',
  continueExam: 'Продолжить симулятор НЦНЭ',
  continueCollection: 'Продолжить: {title}',
  continueAnswered: 'Отвечено {n} из {total}',
  continueNothing: 'Незаконченных тестов нет. Выберите следующий сборник или повторите ошибки.',
  continueToCollections: 'К сборникам',
  installTitle: 'Приложение на телефон',
  installBtn: 'Установить',
  installSub: 'Установите Protocol75 как приложение: иконка на экране телефона, открывается без браузера.',
  installSubManual: 'Добавьте Protocol75 на экран телефона: в меню браузера выберите «Установить приложение» или «Добавить на главный экран».',
  installHowIos: 'На iPhone: откройте сайт в Safari, нажмите «Поделиться» (квадрат со стрелкой) и выберите «На экран Домой».',
  installHowOther: 'Откройте меню браузера (три точки) и выберите «Установить приложение» или «Добавить на главный экран».',
  accountDeleteTitle: 'Удалить аккаунт',
  accountDeleteSub: 'Удалятся профиль, результаты тестов, ошибки, закладки и заметки. Оплаченный доступ закроется. Чтобы вернуть деньги за оставшиеся дни, сначала напишите в Telegram @protocol_75. Отменить нельзя.',
  accountDeleteAdmin: 'Админ не может удалить свой аккаунт. Сначала другой админ должен снять с вас права.',
  accountDeletePassword: 'Ваш пароль',
  accountDeleteBtn: 'Удалить аккаунт навсегда',
  accountDeleteNeedPassword: 'Введите пароль, чтобы подтвердить удаление.',
  accountDeleteConfirmTitle: 'Удалить аккаунт?',
  accountDeleteConfirmBody: 'Профиль, результаты, закладки и заметки удалятся навсегда. Восстановить их будет нельзя.',
  accountDeleting: 'Удаляем аккаунт…',
  accountDeleteWrongPassword: 'Неверный пароль.',
  accountDeletedTitle: 'Аккаунт удалён',
  accountDeletedBody: 'Ваш аккаунт и данные удалены. Спасибо, что готовились с Protocol75.',
});
Object.assign(UI_EXTRA.kk, {
  bookmarkAdd: 'Бетбелгіге',
  bookmarkOn: 'Бетбелгіде',
  noteTitle: 'Менің жазбам',
  notePlaceholder: 'Мысалы: ... кезінде ... таңдалатынын есте сақтау',
  noteHint: 'Тек сізге көрінеді. Өзі сақталады.',
  noteFull: 'Жазбалар саны 200 - бұл ең көбі. Жаңасын қосу үшін керек еместерін өшіріңіз.',
  bookmarksTitle: 'Менің бетбелгілерім',
  bookmarksRepeat: 'Бетбелгілерді өту',
  bookmarksSub: 'Бетбелгідегі сұрақтар: {n}, жазбалар: {notes}. Тест алғашқы 50 бетбелгіні алады; қате жауаптар «Менің қателерім» тізіміне түседі.',
  bookmarksNoneYet: 'Әзірге бетбелгі жоқ. Тест кезінде сұрақтың астындағы «Бетбелгіге» батырмасын басыңыз, кейін оған қайта ораласыз.',
  bookmarksExitConfirm: 'Бетбелгілер бойынша тесттен шығасыз ба? Бұл өтудің жауаптары сақталмайды.',
  bookmarksResultSub: 'Бетбелгілеріңіз бойынша тест. Қате жауаптар «Менің қателерім» тізіміне қосылды.',
  bookmarksRetry: 'Бетбелгілерді қайта өту',
  continueHello: 'Қош келдіңіз, {name}!',
  continueHelloNoName: 'Қош келдіңіз!',
  continueDays: 'НЦНЭ-ге шамамен {n} күн қалды',
  continueExam: 'НЦНЭ симуляторын жалғастыру',
  continueCollection: 'Жалғастыру: {title}',
  continueAnswered: '{total} сұрақтың {n} жауап берілді',
  continueNothing: 'Аяқталмаған тест жоқ. Келесі жинақты таңдаңыз немесе қателерді қайталаңыз.',
  continueToCollections: 'Жинақтарға',
  installTitle: 'Телефонға қосымша',
  installBtn: 'Орнату',
  installSub: 'Protocol75-ті қосымша ретінде орнатыңыз: телефон экранында белгіше пайда болады, браузерсіз ашылады.',
  installSubManual: 'Protocol75-ті телефон экранына қосыңыз: браузер мәзірінен «Қосымшаны орнату» немесе «Басты экранға қосу» тармағын таңдаңыз.',
  installHowIos: 'iPhone-да: сайтты Safari-де ашып, «Бөлісу» (көрсеткісі бар шаршы) батырмасын басыңыз да, «Басты экранға» тармағын таңдаңыз.',
  installHowOther: 'Браузер мәзірін (үш нүкте) ашып, «Қосымшаны орнату» немесе «Басты экранға қосу» тармағын таңдаңыз.',
  accountDeleteTitle: 'Аккаунтты жою',
  accountDeleteSub: 'Профиль, тест нәтижелері, қателер, бетбелгілер мен жазбалар жойылады. Төленген қолжетімділік жабылады. Қалған күндердің ақшасын қайтару үшін алдымен Telegram @protocol_75 арқылы жазыңыз. Аккаунтты қалпына келтіру мүмкін емес.',
  accountDeleteAdmin: 'Әкімші өз аккаунтын жоя алмайды. Алдымен басқа әкімші сізден құқықтарды алуы керек.',
  accountDeletePassword: 'Құпиясөзіңіз',
  accountDeleteBtn: 'Аккаунтты біржола жою',
  accountDeleteNeedPassword: 'Жоюды растау үшін құпиясөзді енгізіңіз.',
  accountDeleteConfirmTitle: 'Аккаунтты жоясыз ба?',
  accountDeleteConfirmBody: 'Профиль, нәтижелер, бетбелгілер мен жазбалар біржола жойылады. Оларды қалпына келтіру мүмкін болмайды.',
  accountDeleting: 'Аккаунт жойылуда…',
  accountDeleteWrongPassword: 'Құпиясөз қате.',
  accountDeletedTitle: 'Аккаунт жойылды',
  accountDeletedBody: 'Аккаунтыңыз бен деректеріңіз жойылды. Protocol75-пен дайындалғаныңыз үшін рахмет.',
});
Object.assign(UI_EXTRA.en, {
  bookmarkAdd: 'Bookmark',
  bookmarkOn: 'Bookmarked',
  noteTitle: 'My note',
  notePlaceholder: 'For example: remember that with ... you choose ...',
  noteHint: 'Only you can see it. Saved automatically.',
  noteFull: 'You already have 200 notes, the maximum. Delete some to add a new one.',
  bookmarksTitle: 'My bookmarks',
  bookmarksRepeat: 'Practice bookmarks',
  bookmarksSub: 'Bookmarked questions: {n}, notes: {notes}. The test takes the first 50 bookmarks; wrong answers go to "My mistakes".',
  bookmarksNoneYet: 'No bookmarks yet. During a test, press "Bookmark" under a question to come back to it later.',
  bookmarksExitConfirm: 'Leave the bookmarks test? Answers from this run will not be saved.',
  bookmarksResultSub: 'Test from your bookmarks. Wrong answers were added to "My mistakes".',
  bookmarksRetry: 'Practice bookmarks again',
  continueHello: 'Welcome back, {name}!',
  continueHelloNoName: 'Welcome back!',
  continueDays: 'About {n} days to the NCIE',
  continueExam: 'Continue the NCIE simulator',
  continueCollection: 'Continue: {title}',
  continueAnswered: '{n} of {total} answered',
  continueNothing: 'No unfinished tests. Pick the next set or practice your mistakes.',
  continueToCollections: 'Go to sets',
  installTitle: 'App for your phone',
  installBtn: 'Install',
  installSub: 'Install Protocol75 as an app: an icon on your phone screen that opens without the browser.',
  installSubManual: 'Add Protocol75 to your phone screen: in the browser menu choose "Install app" or "Add to Home screen".',
  installHowIos: 'On iPhone: open the site in Safari, tap "Share" (the square with an arrow) and choose "Add to Home Screen".',
  installHowOther: 'Open the browser menu (three dots) and choose "Install app" or "Add to Home screen".',
  accountDeleteTitle: 'Delete account',
  accountDeleteSub: 'Your profile, test results, mistakes, bookmarks and notes will be deleted. Paid access ends. To get a refund for the remaining days, write to Telegram @protocol_75 first. This cannot be undone.',
  accountDeleteAdmin: 'An admin cannot delete their own account. Another admin must remove your rights first.',
  accountDeletePassword: 'Your password',
  accountDeleteBtn: 'Delete account permanently',
  accountDeleteNeedPassword: 'Enter your password to confirm deletion.',
  accountDeleteConfirmTitle: 'Delete your account?',
  accountDeleteConfirmBody: 'Your profile, results, bookmarks and notes will be deleted permanently. They cannot be restored.',
  accountDeleting: 'Deleting account…',
  accountDeleteWrongPassword: 'Wrong password.',
  accountDeletedTitle: 'Account deleted',
  accountDeletedBody: 'Your account and data have been deleted. Thank you for preparing with Protocol75.',
});

// Попытки в сборниках, которые раньше были по 50 вопросов («Последние попытки» в профиле)
Object.assign(UI_EXTRA.ru, { pfOldSet: 'старый, 50 вопросов' });
Object.assign(UI_EXTRA.kk, { pfOldSet: 'ескі, 50 сұрақ' });
Object.assign(UI_EXTRA.en, { pfOldSet: 'old, 50 questions' });

// Заголовки вкладок браузера: по одному на страницу (src/shared/pages.ts)
Object.assign(I18N.ru, {
  pageTitle_landing: 'Protocol75 — подготовка к НЦНЭ',
  pageTitle_collections: 'Мини-НЦНЭ: вопросы по предметам | Protocol75',
  pageTitle_exam: 'Симулятор НЦНЭ на 150 вопросов | Protocol75',
  pageTitle_payment: 'Подписка | Protocol75',
  pageTitle_login: 'Вход | Protocol75',
  pageTitle_register: 'Регистрация | Protocol75',
  pageTitle_group: 'Группа | Protocol75',
  pageTitle_profile: 'Мой прогресс | Protocol75',
  pageTitle_admin: 'Админка | Protocol75',
  pageTitle_test: 'Тест | Protocol75',
  pageTitle_result: 'Результат теста | Protocol75',
});
Object.assign(I18N.kk, {
  pageTitle_landing: 'Protocol75 — НЦНЭ-ге дайындық',
  pageTitle_collections: 'Мини-НЦНЭ: пәндер бойынша сұрақтар | Protocol75',
  pageTitle_exam: '150 сұрақтық НЦНЭ симуляторы | Protocol75',
  pageTitle_payment: 'Жазылым | Protocol75',
  pageTitle_login: 'Кіру | Protocol75',
  pageTitle_register: 'Тіркелу | Protocol75',
  pageTitle_group: 'Топ | Protocol75',
  pageTitle_profile: 'Менің үлгерімім | Protocol75',
  pageTitle_admin: 'Әкімші панелі | Protocol75',
  pageTitle_test: 'Тест | Protocol75',
  pageTitle_result: 'Тест нәтижесі | Protocol75',
});
Object.assign(I18N.en, {
  pageTitle_landing: 'Protocol75 — NCIE preparation',
  pageTitle_collections: 'Mini-NCIE: questions by subject | Protocol75',
  pageTitle_exam: 'NCIE simulator, 150 questions | Protocol75',
  pageTitle_payment: 'Subscription | Protocol75',
  pageTitle_login: 'Sign in | Protocol75',
  pageTitle_register: 'Sign up | Protocol75',
  pageTitle_group: 'Group | Protocol75',
  pageTitle_profile: 'My progress | Protocol75',
  pageTitle_admin: 'Admin | Protocol75',
  pageTitle_test: 'Test | Protocol75',
  pageTitle_result: 'Test result | Protocol75',
});

// Страница «Моя группа» (src/features/group)
Object.assign(UI_EXTRA.ru, {
  grNav: 'Группа',
  grAllTitle: 'Рейтинг групп',
  grAllColName: 'Группа',
  grAllColScore: 'Очки на человека',
  grPeople: '{n} чел.',
  grAllPct: 'верно {n}%',
  grAllYours: 'ваша группа',
  grAllMine: 'Место вашей группы',
  grAllNext: 'До {p} места не хватает очков на человека: {n}',
  grAllFirst: 'Впереди никого нет',
  grAllHidden: 'Администратор скрыл вашу группу из общего рейтинга. Таблица внутри группы работает как раньше.',
  grAllZero: 'Вашей группы пока нет в рейтинге. Пройдите любой тест, и она появится здесь.',
  grAllNoGroup: 'Соберите свою группу, чтобы попасть в рейтинг.',
  grAllEmpty: 'На этой неделе ещё ни одна группа не решала тесты. Первое место свободно.',
  grAllRules: 'Все очки группы за неделю делятся на число участников, минимум на 5. Поэтому маленькая группа может обогнать большую. С понедельника счёт с нуля.',
  grSeesAll: 'В рейтинге групп все пользователи видят название группы, число участников, общие очки и средний процент. Имён там нет.',
  grTitle: 'Моя группа',
  groupCta: 'Создать группу',
  grAbout: 'Соберите от 5 до 10 человек: чем больше группа, тем дешевле каждому, а вместе видно прогресс друг друга, общую цель и рейтинг недели.',
  grInviteGuestTitle: 'Вас пригласили в группу',
  grInviteGuestText: 'Войдите или создайте аккаунт, чтобы увидеть группу и вступить в неё. После входа приглашение откроется само.',
  grInviteOver: 'Вас приглашают в группу',
  grCreateTitle: 'Создать группу',
  grNameLabel: 'Название группы',
  grNamePlaceholder: 'Например, 305 ОМ',
  grNameNeed: 'Введите название группы.',
  grSizeLabel: 'Сколько человек',
  grSize: '{n} человек',
  grTotal: 'За всех на 30 дней',
  grEach: 'по {each} с каждого',
  grCreateBtn: 'Создать группу',
  grCreateHint: 'После создания вы получите ссылку для остальных. Оплатить можно сразу или когда все соберутся.',
  grConsent: 'Я согласен, что участники группы видят моё имя и результаты',
  grConsentNeed: 'Отметьте согласие: без него в группу не вступить.',
  grSeesTitle: 'Что увидит группа',
  grSees1: 'Ваше имя',
  grSees2: 'Очки за неделю',
  grSees3: 'Процент верных за неделю и лучший НЦНЭ',
  grSeesNot: 'Проценты можно скрыть. Сами ответы и ошибки видите только вы.',
  grSeats: 'Занято мест',
  grOf: '{n} из {total}',
  grSeatsOf: 'Занято мест: {n} из {total}',
  grPaidUntil: 'оплачена до {date}',
  grNotPaid: 'ещё не оплачена',
  grSubUntil: 'Подписка до {date}',
  grNotPaidYet: 'Подписка не оплачена',
  grHide: 'Скрыть мои проценты от группы',
  grHiddenCell: 'скрыто',
  grJoinBtn: 'Вступить в группу',
  grFull: 'В группе нет свободных мест.',
  grNotFound: 'Группа не найдена. Проверьте ссылку у того, кто её прислал.',
  grError: 'Не получилось. Обновите страницу и попробуйте ещё раз.',
  grOther: 'Вы уже состоите в другой группе. Чтобы вступить в эту, сначала выйдите из своей.',
  grOpenMine: 'Открыть мою группу',
  grGoal: 'Цель недели',
  grDaysLeft: 'Дней до конца недели: {n}',
  grTogether: 'верных ответов вместе',
  grMine: 'Тёмный отрезок ваш: {n}',
  grGoalDone: 'Цель недели выполнена',
  grColName: 'Участник',
  grColPoints: 'Очки',
  grColPct: 'Верно',
  grYou: 'Вы',
  grNext: 'До {p} места не хватает очков: {n}',
  grFirst: 'Вы на первом месте',
  grNobody: 'На этой неделе ещё никто не начал',
  grShowAll: 'Показать всех',
  grCollapse: 'Свернуть',
  grRules: 'Очки - верные ответы за первое на этой неделе прохождение каждого теста. С понедельника счёт с нуля. НЦНЭ - лучший результат симулятора.',
  grSolve: 'Решать дальше',
  grLinkTitle: 'Пригласить в группу',
  grLinkText: 'Отправьте ссылку в чат. Свободных мест: {n}.',
  grPayPending: 'Заявка на оплату группы отправлена. Проверим перевод и откроем доступ всем участникам, обычно в течение суток.',
  grOwner: 'старший группы',
  grPayOwner: 'Группа ещё не оплачена. За всех платит {name}.',
  grPayTitle: 'Оплатить за группу',
  grPayRenew: 'Продлить группу на 30 дней',
  grPayText: 'Один платёж за все места: {n}. Доступ получат все участники, а кто вступит позже - сразу при вступлении.',
  grPayRejected: 'Перевод не найден. Проверьте сумму и отправьте заявку ещё раз или напишите нам в Telegram @protocol_75.',
  grPayWarn: 'Введите сумму точно, до тенге: по ней мы находим платёж вашей группы. Пока группа оплачена, состав менять нельзя, можно только занять свободные места.',
  grPayStep4: 'Вернитесь сюда и нажмите «Я оплатил»',
  grRemove: 'Убрать',
  grRemoveTitle: 'Убрать из группы?',
  grRemoveBody: '{name} больше не увидит группу. Место освободится.',
  grLeave: 'Выйти из группы',
  grLeaveTitle: 'Выйти из группы?',
  grLeaveBody: 'Ваша строка исчезнет из таблицы. Вернуться можно по ссылке.',
  grLeavePaid: 'Ваша строка исчезнет из таблицы. Ваша подписка останется до конца срока, а место в группе не освободится.',
});
Object.assign(UI_EXTRA.kk, {
  grNav: 'Топ',
  grAllTitle: 'Топтар рейтингі',
  grAllColName: 'Топ',
  grAllColScore: 'Бір адамға ұпай',
  grPeople: '{n} адам',
  grAllPct: 'дұрыс {n}%',
  grAllYours: 'сіздің топ',
  grAllMine: 'Тобыңыздың орны',
  grAllNext: '{p}-орынға дейін бір адамға жетпейтін ұпай: {n}',
  grAllFirst: 'Алда ешкім жоқ',
  grAllHidden: 'Әкімші тобыңызды жалпы рейтингтен жасырды. Топ ішіндегі кесте бұрынғыдай жұмыс істейді.',
  grAllZero: 'Тобыңыз әзірге рейтингте жоқ. Кез келген тестті тапсырыңыз, сонда ол осында шығады.',
  grAllNoGroup: 'Рейтингке кіру үшін өз тобыңызды жинаңыз.',
  grAllEmpty: 'Бұл аптада әлі бірде-бір топ тест шешкен жоқ. Бірінші орын бос.',
  grAllRules: 'Топтың апталық ұпайы мүшелер санына бөлінеді, кемінде 5-ке. Сондықтан шағын топ үлкенінен оза алады. Дүйсенбіден бастап есеп нөлден.',
  grSeesAll: 'Топтар рейтингінде барлық пайдаланушы топтың атауын, мүшелер санын, жалпы ұпайын және орташа пайызын көреді. Онда есімдер жоқ.',
  grTitle: 'Менің тобым',
  groupCta: 'Топ құру',
  grAbout: '5-тен 10-ға дейін адам жинаңыз: топ үлкен болған сайын әр адамға арзанырақ, бірге бір-біріңіздің нәтижеңізді, ортақ мақсатты және апта рейтингін көресіздер.',
  grInviteGuestTitle: 'Сізді топқа шақырды',
  grInviteGuestText: 'Топты көріп, қосылу үшін кіріңіз немесе аккаунт ашыңыз. Кіргеннен кейін шақыру өзі ашылады.',
  grInviteOver: 'Сізді топқа шақырады',
  grCreateTitle: 'Топ құру',
  grNameLabel: 'Топтың атауы',
  grNamePlaceholder: 'Мысалы, 305 ЖМ',
  grNameNeed: 'Топтың атауын енгізіңіз.',
  grSizeLabel: 'Неше адам',
  grSize: '{n} адам',
  grTotal: 'Бәрі үшін 30 күнге',
  grEach: 'әр адамнан {each}',
  grCreateBtn: 'Топ құру',
  grCreateHint: 'Топ құрылғаннан кейін басқаларға арналған сілтеме аласыз. Бірден немесе бәрі жиналғанда төлеуге болады.',
  grConsent: 'Топ мүшелері менің атымды және нәтижелерімді көретініне келісемін',
  grConsentNeed: 'Келісімді белгілеңіз: онсыз топқа қосылу мүмкін емес.',
  grSeesTitle: 'Топ не көреді',
  grSees1: 'Сіздің атыңыз',
  grSees2: 'Апталық ұпай',
  grSees3: 'Апталық дұрыс жауап пайызы және үздік НЦНЭ',
  grSeesNot: 'Пайыздарды жасыруға болады. Жауаптар мен қателерді тек өзіңіз көресіз.',
  grSeats: 'Бос емес орын',
  grOf: '{n} / {total}',
  grSeatsOf: 'Бос емес орын: {n} / {total}',
  grPaidUntil: '{date} дейін төленген',
  grNotPaid: 'әлі төленбеген',
  grSubUntil: 'Жазылым {date} дейін',
  grNotPaidYet: 'Жазылым төленбеген',
  grHide: 'Пайыздарымды топтан жасыру',
  grHiddenCell: 'жасырын',
  grJoinBtn: 'Топқа қосылу',
  grFull: 'Топта бос орын жоқ.',
  grNotFound: 'Топ табылмады. Сілтемені жіберген адамнан тексеріңіз.',
  grError: 'Болмады. Бетті жаңартып, қайталап көріңіз.',
  grOther: 'Сіз басқа топтасыз. Бұл топқа қосылу үшін алдымен өз тобыңыздан шығыңыз.',
  grOpenMine: 'Менің тобымды ашу',
  grGoal: 'Апта мақсаты',
  grDaysLeft: 'Апта соңына дейін күн: {n}',
  grTogether: 'бірге дұрыс жауап',
  grMine: 'Қою бөлік сіздікі: {n}',
  grGoalDone: 'Апта мақсаты орындалды',
  grColName: 'Мүше',
  grColPoints: 'Ұпай',
  grColPct: 'Дұрыс',
  grYou: 'Сіз',
  grNext: '{p}-орынға дейін жетпейтін ұпай: {n}',
  grFirst: 'Сіз бірінші орындасыз',
  grNobody: 'Бұл аптада әлі ешкім бастаған жоқ',
  grShowAll: 'Бәрін көрсету',
  grCollapse: 'Жию',
  grRules: 'Ұпай - осы аптада әр тестті бірінші рет тапсырғандағы дұрыс жауаптар. Дүйсенбіден бастап есеп нөлден. НЦНЭ - симулятордағы үздік нәтиже.',
  grSolve: 'Әрі қарай шешу',
  grLinkTitle: 'Топқа шақыру',
  grLinkText: 'Сілтемені чатқа жіберіңіз. Бос орын: {n}.',
  grPayPending: 'Топты төлеу туралы өтінім жіберілді. Аударымды тексеріп, барлық мүшеге қолжетімділік ашамыз, әдетте бір тәулік ішінде.',
  grOwner: 'топ басшысы',
  grPayOwner: 'Топ әлі төленбеген. Бәрі үшін төлейтін адам: {name}.',
  grPayTitle: 'Топ үшін төлеу',
  grPayRenew: 'Топты 30 күнге ұзарту',
  grPayText: 'Барлық орынға бір төлем: {n}. Қолжетімділікті барлық мүше алады, кейін қосылғандар қосылған сәтте алады.',
  grPayRejected: 'Аударым табылмады. Соманы тексеріп, өтінімді қайта жіберіңіз немесе Telegram @protocol_75 жазыңыз.',
  grPayWarn: 'Соманы теңгесіне дейін дәл енгізіңіз: топтың төлемін сол бойынша табамыз. Топ төленген кезде құрамды өзгертуге болмайды, тек бос орындарға қосылуға болады.',
  grPayStep4: 'Осында оралып, «Мен төледім» батырмасын басыңыз',
  grRemove: 'Шығару',
  grRemoveTitle: 'Топтан шығару керек пе?',
  grRemoveBody: '{name} топты бұдан былай көрмейді. Орын босайды.',
  grLeave: 'Топтан шығу',
  grLeaveTitle: 'Топтан шығасыз ба?',
  grLeaveBody: 'Сіздің жолыңыз кестеден жойылады. Сілтеме арқылы оралуға болады.',
  grLeavePaid: 'Сіздің жолыңыз кестеден жойылады. Жазылымыңыз мерзім соңына дейін қалады, ал топтағы орын босамайды.',
});
Object.assign(UI_EXTRA.en, {
  grNav: 'Group',
  grAllTitle: 'Group ranking',
  grAllColName: 'Group',
  grAllColScore: 'Points per person',
  grPeople: '{n} people',
  grAllPct: '{n}% correct',
  grAllYours: 'your group',
  grAllMine: 'Your group\'s place',
  grAllNext: 'Points per person to place {p}: {n}',
  grAllFirst: 'Nobody is ahead of you',
  grAllHidden: 'An administrator has hidden your group from the overall ranking. The table inside your group works as before.',
  grAllZero: 'Your group is not in the ranking yet. Take any test and it will appear here.',
  grAllNoGroup: 'Gather your own group to get into the ranking.',
  grAllEmpty: 'No group has taken a test this week yet. First place is free.',
  grAllRules: 'The group\'s weekly points are divided by the number of members, by at least 5. So a small group can beat a big one. The count restarts on Monday.',
  grSeesAll: 'In the group ranking all users see the group name, number of members, total points and average percentage. No names are shown.',
  grTitle: 'My group',
  groupCta: 'Create a group',
  grAbout: 'Gather 5 to 10 people: the bigger the group, the less each person pays, and you see each other\'s progress, a shared goal and a weekly ranking.',
  grInviteGuestTitle: 'You are invited to a group',
  grInviteGuestText: 'Sign in or create an account to see the group and join it. The invitation will open after you sign in.',
  grInviteOver: 'You are invited to',
  grCreateTitle: 'Create a group',
  grNameLabel: 'Group name',
  grNamePlaceholder: 'For example, 305 GM',
  grNameNeed: 'Enter a group name.',
  grSizeLabel: 'How many people',
  grSize: '{n} people',
  grTotal: 'For everyone, 30 days',
  grEach: '{each} per person',
  grCreateBtn: 'Create group',
  grCreateHint: 'You will get a link for the others. Pay right away or when everyone has joined.',
  grConsent: 'I agree that group members see my name and results',
  grConsentNeed: 'Please tick the consent box to continue.',
  grSeesTitle: 'What the group sees',
  grSees1: 'Your name',
  grSees2: 'Points this week',
  grSees3: 'Correct answers this week (%) and best NCIE',
  grSeesNot: 'You can hide percentages. Only you see your answers and mistakes.',
  grSeats: 'Seats taken',
  grOf: '{n} of {total}',
  grSeatsOf: 'Seats taken: {n} of {total}',
  grPaidUntil: 'paid until {date}',
  grNotPaid: 'not paid yet',
  grSubUntil: 'Subscription until {date}',
  grNotPaidYet: 'Subscription not paid',
  grHide: 'Hide my percentages from the group',
  grHiddenCell: 'hidden',
  grJoinBtn: 'Join the group',
  grFull: 'There are no free seats in this group.',
  grNotFound: 'Group not found. Check the link with the person who sent it.',
  grError: 'Something went wrong. Refresh the page and try again.',
  grOther: 'You are already in another group. Leave it first to join this one.',
  grOpenMine: 'Open my group',
  grGoal: 'Weekly goal',
  grDaysLeft: 'Days left this week: {n}',
  grTogether: 'correct answers together',
  grMine: 'The dark part is yours: {n}',
  grGoalDone: 'Weekly goal reached',
  grColName: 'Member',
  grColPoints: 'Points',
  grColPct: 'Correct',
  grYou: 'You',
  grNext: 'Points to place {p}: {n}',
  grFirst: 'You are in first place',
  grNobody: 'Nobody has started this week yet',
  grShowAll: 'Show everyone',
  grCollapse: 'Collapse',
  grRules: 'Points are correct answers from your first attempt at each test this week. The count restarts on Monday. NCIE is the best simulator result.',
  grSolve: 'Keep practising',
  grLinkTitle: 'Invite to the group',
  grLinkText: 'Send the link to your chat. Free seats: {n}.',
  grPayPending: 'The group payment request has been sent. We will check the transfer and open access for all members, usually within a day.',
  grOwner: 'the group owner',
  grPayOwner: 'The group is not paid yet. {name} pays for everyone.',
  grPayTitle: 'Pay for the group',
  grPayRenew: 'Extend the group for 30 days',
  grPayText: 'One payment for all seats: {n}. All members get access; those who join later get it on joining.',
  grPayRejected: 'Transfer not found. Check the amount and send the request again, or message us on Telegram @protocol_75.',
  grPayWarn: 'Enter the exact amount: we use it to find your group payment. While the group is paid, members cannot be replaced; only free seats can be filled.',
  grPayStep4: 'Come back here and tap "I have paid"',
  grRemove: 'Remove',
  grRemoveTitle: 'Remove from the group?',
  grRemoveBody: '{name} will no longer see the group. The seat becomes free.',
  grLeave: 'Leave group',
  grLeaveTitle: 'Leave the group?',
  grLeaveBody: 'Your row will disappear from the table. You can come back by the link.',
  grLeavePaid: 'Your row will disappear from the table. Your subscription stays until the end of its term, but the seat is not freed.',
});
// Мини-НЦНЭ по предметам (src/features/collections/contents.ts, custom.ts). Формы числа - через «|» (plural).
Object.assign(UI_EXTRA.ru, {
  miniQ: 'вопрос|вопроса|вопросов', miniS: 'сборник|сборника|сборников',
  miniTabs: 'Как показать сборники', miniTabSubjects: 'По дисциплинам', miniTabAll: 'Все темы',
  miniSubjectsSub: 'Нажмите на предмет, чтобы открыть его сборники.', miniAllSub: 'Вопросы всех предметов вперемешку, по 20 в сборнике.',
  miniRange: 'Сборники {a}-{b}', miniPassedOf: 'Пройдено {n} из {total}', miniMine: 'Средний результат {p} % · попыток: {n}',
  miniLocked: 'по подписке', miniFree: 'бесплатно', miniStart: 'начать', miniAgain: 'ещё раз', miniContinue: 'продолжить',
  miniTrials: 'Пробники',
  miniTrialHint: 'Два пробника во вкладке «Все темы» открыты всем, даже без регистрации. Остальное по подписке.', miniFreeStart: 'Пройти бесплатно',
  miniCustomOpen: 'Собрать свой тест', miniCustomTitle: 'Свой тест', miniCustomBack: 'К предметам',
  miniCustomSub: 'Выберите предметы и число вопросов. Вопросы каждый раз случайные, с каждого предмета поровну.',
  miniCustomSubjects: 'Предметы', miniCustomAll: 'Выбрать все', miniCustomNone: 'Снять все', miniCustomCount: 'Сколько вопросов',
  miniCustomPick: 'Выберите хотя бы один предмет', miniCustomStart: 'Начать', miniCustomNeedSub: 'Свой тест доступен по подписке.',
  miniCustomFew: 'В выбранных предметах всего {n}.',
  miniCustomExit: 'Выйти из своего теста? Ответы этого прохождения не сохранятся.',
  miniCustomResultSub: 'Ваш тест по выбранным предметам. Неверные ответы добавлены в «Мои ошибки».', miniCustomRetry: 'Новый тест по тем же предметам',
  pfSubjTable: 'По предметам', pfSubjTableSub: 'Одно деление - один сборник. Закрашены пройденные.',
  pfSubjName: 'Предмет', pfSubjPassed: 'Пройдено', pfSubjPct: 'Средний', pfOldMini: 'старый сборник',
});
Object.assign(UI_EXTRA.kk, {
  miniQ: 'сұрақ', miniS: 'жинақ',
  miniTabs: 'Жинақтарды көрсету тәсілі', miniTabSubjects: 'Пәндер бойынша', miniTabAll: 'Барлық тақырып',
  miniSubjectsSub: 'Жинақтарын ашу үшін пәнді басыңыз.', miniAllSub: 'Барлық пәннің сұрақтары аралас, бір жинақта 20 сұрақ.',
  miniRange: '{a}-{b} жинақтар', miniPassedOf: '{total} жинақтан {n} өтілді', miniMine: 'Орташа нәтиже {p} % · әрекет: {n}',
  miniLocked: 'жазылыммен', miniFree: 'тегін', miniStart: 'бастау', miniAgain: 'қайта өту', miniContinue: 'жалғастыру',
  miniTrials: 'Сынақ нұсқалары',
  miniTrialHint: '«Барлық тақырып» бөліміндегі екі сынақ нұсқасы бәріне ашық, тіркелмей-ақ өтуге болады. Қалғаны жазылыммен.', miniFreeStart: 'Тегін өту',
  miniCustomOpen: 'Өз тестіңізді құру', miniCustomTitle: 'Өз тестім', miniCustomBack: 'Пәндерге',
  miniCustomSub: 'Пәндер мен сұрақ санын таңдаңыз. Сұрақтар әр жолы кездейсоқ, әр пәннен бірдей алынады.',
  miniCustomSubjects: 'Пәндер', miniCustomAll: 'Барлығын таңдау', miniCustomNone: 'Барлығын алып тастау', miniCustomCount: 'Сұрақ саны',
  miniCustomPick: 'Кемінде бір пәнді таңдаңыз', miniCustomStart: 'Бастау', miniCustomNeedSub: 'Өз тестіңізді құру жазылыммен қолжетімді.',
  miniCustomFew: 'Таңдалған пәндерде барлығы {n} бар.',
  miniCustomExit: 'Өз тестіңізден шығасыз ба? Бұл өтудің жауаптары сақталмайды.',
  miniCustomResultSub: 'Таңдалған пәндер бойынша тестіңіз. Қате жауаптар «Менің қателерім» тізіміне қосылды.', miniCustomRetry: 'Сол пәндерден жаңа тест',
  pfSubjTable: 'Пәндер бойынша', pfSubjTableSub: 'Бір бөлік - бір жинақ. Өтілгендері боялған.',
  pfSubjName: 'Пән', pfSubjPassed: 'Өтілді', pfSubjPct: 'Орташа', pfOldMini: 'ескі жинақ',
});
Object.assign(UI_EXTRA.en, {
  miniQ: 'question|questions', miniS: 'set|sets',
  miniTabs: 'How to show the sets', miniTabSubjects: 'By subject', miniTabAll: 'All topics',
  miniSubjectsSub: 'Tap a subject to open its sets.', miniAllSub: 'Questions from all subjects mixed, 20 per set.',
  miniRange: 'Sets {a}-{b}', miniPassedOf: '{n} of {total} passed', miniMine: 'Average result {p} % · attempts: {n}',
  miniLocked: 'subscription', miniFree: 'free', miniStart: 'start', miniAgain: 'try again', miniContinue: 'continue',
  miniTrials: 'Trial tests',
  miniTrialHint: 'Two trial tests under "All topics" are open to everyone, no sign-up needed. The rest needs a subscription.', miniFreeStart: 'Take it for free',
  miniCustomOpen: 'Build your own test', miniCustomTitle: 'Your own test', miniCustomBack: 'Back to subjects',
  miniCustomSub: 'Choose subjects and the number of questions. Questions are random every time, taken evenly from each subject.',
  miniCustomSubjects: 'Subjects', miniCustomAll: 'Select all', miniCustomNone: 'Clear all', miniCustomCount: 'Number of questions',
  miniCustomPick: 'Choose at least one subject', miniCustomStart: 'Start', miniCustomNeedSub: 'Your own test needs a subscription.',
  miniCustomFew: 'The chosen subjects have only {n}.',
  miniCustomExit: 'Leave your test? Answers from this run will not be saved.',
  miniCustomResultSub: 'Your test on the chosen subjects. Wrong answers were added to "My mistakes".', miniCustomRetry: 'New test on the same subjects',
  pfSubjTable: 'By subject', pfSubjTableSub: 'One mark is one set. Passed sets are filled.',
  pfSubjName: 'Subject', pfSubjPassed: 'Passed', pfSubjPct: 'Average', pfOldMini: 'old set',
});
// Преподаватели и напоминания «давно не занимались» (src/features/profile/reminders.ts)
Object.assign(UI_EXTRA.ru, {
  teacherBadge: 'Преподаватель', miniGiven: 'Отдельные сборники', miniTeacherSub: 'Предметы, которые вам открыл администратор.',
  remTitle: 'Напоминания', remSub: 'Если есть подписка, а тестов не было 3 дня, мы напомним. Пока вы занимаетесь, ничего не придёт.',
  remEmail: 'Письмо на почту', remPush: 'Уведомление в этом браузере', remPushSub: 'Придёт, даже если сайт закрыт.',
  remPushDenied: 'Уведомления запрещены в браузере. Разрешите их в настройках сайта (значок слева от адреса) и обновите страницу.',
  remPushIos: 'На iPhone сначала добавьте сайт на экран «Домой», потом включите здесь.', remPushNone: 'Этот браузер не поддерживает уведомления.',
  remPushFailed: 'Не получилось включить уведомления. Обновите страницу и попробуйте ещё раз.',
  remOffer: 'Напомнить, если пропаду на 3 дня', remOfferDone: 'Готово, напомним. Отключить можно в «Прогрессе».',
});
Object.assign(UI_EXTRA.kk, {
  teacherBadge: 'Оқытушы', miniGiven: 'Жеке жинақтар', miniTeacherSub: 'Әкімші сізге ашқан пәндер.',
  remTitle: 'Еске салу', remSub: 'Жазылым бар болып, 3 күн тест өтпесеңіз, еске саламыз. Айналысып жүргенде ештеңе келмейді.',
  remEmail: 'Поштаға хат', remPush: 'Осы браузердегі хабарландыру', remPushSub: 'Сайт жабық болса да келеді.',
  remPushDenied: 'Браузерде хабарландыруға тыйым салынған. Сайт баптауында (мекенжайдың сол жағындағы белгіше) рұқсат беріп, бетті жаңартыңыз.',
  remPushIos: 'iPhone-да алдымен сайтты «Үй» экранына қосыңыз, содан кейін осында қосыңыз.', remPushNone: 'Бұл браузер хабарландыруды қолдамайды.',
  remPushFailed: 'Хабарландыруды қосу мүмкін болмады. Бетті жаңартып, қайталап көріңіз.',
  remOffer: '3 күн кірмесем, еске салыңыз', remOfferDone: 'Дайын, еске саламыз. «Үлгерім» бөлімінде өшіруге болады.',
});
Object.assign(UI_EXTRA.en, {
  teacherBadge: 'Teacher', miniGiven: 'Separate sets', miniTeacherSub: 'Subjects the administrator opened for you.',
  remTitle: 'Reminders', remSub: 'If you have a subscription but take no tests for 3 days, we will remind you. While you study, nothing is sent.',
  remEmail: 'Email', remPush: 'Notification in this browser', remPushSub: 'Arrives even when the site is closed.',
  remPushDenied: 'Notifications are blocked in the browser. Allow them in the site settings (icon to the left of the address) and reload the page.',
  remPushIos: 'On iPhone, first add the site to the Home Screen, then turn this on here.', remPushNone: 'This browser does not support notifications.',
  remPushFailed: 'Could not turn notifications on. Reload the page and try again.',
  remOffer: 'Remind me if I disappear for 3 days', remOfferDone: 'Done, we will remind you. You can turn it off in "Progress".',
});
Object.assign(UI_EXTRA.ru, {
  remAskTitle: 'Хотите получать уведомления на почту и на сайте?', remAskText: 'Напомним о тестах, если не занимались 3 дня. Другого присылать не будем.',
  remAskYes: 'Да, включить', remAskNo: 'Нет, спасибо', remAskLater: 'Спросить позже', remAskOff: 'Хорошо, не будем. Включить можно в «Прогрессе».',
  remAskDone: 'Готово: напомним письмом и уведомлением.', remAskDoneMail: 'Готово: напомним письмом. Уведомления этого браузера можно включить в «Прогрессе».',
  remAskDoneIos: 'Готово: напомним письмом. Чтобы приходили и уведомления, добавьте сайт на экран «Домой» и включите их в «Прогрессе».',
});
Object.assign(UI_EXTRA.kk, {
  remAskTitle: 'Поштаға және сайтта хабарландыру алғыңыз келе ме?', remAskText: '3 күн айналыспасаңыз, тесттерді еске саламыз. Басқа ештеңе жібермейміз.',
  remAskYes: 'Иә, қосу', remAskNo: 'Жоқ, рақмет', remAskLater: 'Кейінірек сұрау', remAskOff: 'Жақсы, жібермейміз. «Үлгерім» бөлімінде қосуға болады.',
  remAskDone: 'Дайын: хатпен және хабарландырумен еске саламыз.', remAskDoneMail: 'Дайын: хатпен еске саламыз. Осы браузердің хабарландыруын «Үлгерім» бөлімінде қосуға болады.',
  remAskDoneIos: 'Дайын: хатпен еске саламыз. Хабарландыру да келуі үшін сайтты «Үй» экранына қосып, «Үлгерім» бөлімінде іске қосыңыз.',
});
Object.assign(UI_EXTRA.en, {
  remAskTitle: 'Would you like reminders by email and on the site?', remAskText: 'We will remind you about tests if you have not studied for 3 days. Nothing else.',
  remAskYes: 'Yes, turn on', remAskNo: 'No, thanks', remAskLater: 'Ask me later', remAskOff: 'All right, we will not. You can turn them on in "Progress".',
  remAskDone: 'Done: we will remind you by email and notification.', remAskDoneMail: 'Done: we will remind you by email. Browser notifications can be turned on in "Progress".',
  remAskDoneIos: 'Done: we will remind you by email. To get notifications too, add the site to the Home Screen and turn them on in "Progress".',
});
Object.assign(UI_EXTRA.ru, { miniView: 'Вид сборников', miniViewList: 'Список', miniViewGrid: 'Сетка' });
Object.assign(UI_EXTRA.kk, { miniView: 'Жинақтар көрінісі', miniViewList: 'Тізім', miniViewGrid: 'Тор' });
Object.assign(UI_EXTRA.en, { miniView: 'Sets layout', miniViewList: 'List', miniViewGrid: 'Grid' });
Object.assign(UI_EXTRA.ru, { grTabInvite: 'Пригласить', grShare: 'Отправить ссылку', grShareText: 'Вступай в группу «{name}», готовимся к НЦНЭ вместе' });
Object.assign(UI_EXTRA.kk, { grTabInvite: 'Шақыру', grShare: 'Сілтемені жіберу', grShareText: '«{name}» тобына қосыл, НЦНЭ-ге бірге дайындаламыз' });
Object.assign(UI_EXTRA.en, { grTabInvite: 'Invite', grShare: 'Send the link', grShareText: 'Join the group "{name}", let us prepare for the NCIE together' });

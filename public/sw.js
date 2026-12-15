// Service worker Protocol75. Нужен, чтобы сайт можно было установить на телефон как приложение,
// и чтобы оболочка сайта открывалась при плохом интернете.
// Кэшируются ТОЛЬКО свои статические файлы (страница и файлы сборки /assets/). Запросы к Firebase
// (вопросы, профиль, оплата) не трогаются и не кэшируются — платные вопросы на устройстве не сохраняются.
const CACHE = 'p75-shell-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Напоминание «давно не занимались» (шлёт reminders/send.mjs). Текст приходит готовым, адрес - только свой сайт.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    /* пустое или чужое сообщение - покажем запасной текст */
  }
  event.waitUntil(self.registration.showNotification(data.title || 'Protocol75', {
    body: data.body || 'Давно вас не видели. Тесты ждут!',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'p75-reminder', // новое напоминание заменяет старое, а не копится
    data: { url: data.url || '/collections/' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin);
  if (url.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((tabs) => {
      // открытую вкладку только показываем: вдруг там идёт тест
      const tab = tabs.find((c) => new URL(c.url).origin === self.location.origin);
      return tab ? tab.focus() : self.clients.openWindow(url.href);
    }),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Страница — сначала из сети (после выкладки сразу новая версия), без сети — последняя сохранённая.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          // У каждой страницы свой файл: сохраняем по адресу без параметров (?collection=…).
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match('/'))),
    );
    return;
  }
  // Файлы сборки с хешем в имени не меняются — берём из кэша, иначе из сети и сохраняем.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })),
    );
  }
});

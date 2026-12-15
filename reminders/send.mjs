// Рассылка «давно не занимались»: раз в день её запускает GitHub Actions (.github/workflows/reminders.yml).
// Настройка и ключи - docs/REMINDERS.md. Проверка без отправки: DRY_RUN=1.
// В журнал GitHub не пишем ни почту, ни имена, ни uid: только количество.
import { FieldValue, Firestore } from '@google-cloud/firestore';
import nodemailer from 'nodemailer';
import * as webpush from 'web-push';
import { IDLE_DAYS, isDue, nextCount, pushTarget, textFor, wantsEmail } from './logic.mjs';
import { MAIL } from './texts.mjs';

const SITE = 'https://protocol-75.surge.sh';
const DAY = 86_400_000;
/** Столько храним запись о последнем напоминании. Срок обещан в политике (п. 7.2). */
const LOG_DAYS = 30;
const env = process.env;
const dryRun = env.DRY_RUN === '1' || env.DRY_RUN === 'true';
const now = Date.now();

const emulator = Boolean(env.FIRESTORE_EMULATOR_HOST);
if (!env.FIREBASE_SERVICE_ACCOUNT && !emulator) {
  console.log('Напоминания не настроены: нет секрета FIREBASE_SERVICE_ACCOUNT (docs/REMINDERS.md). Ничего не отправлено.');
  process.exit(0);
}
let db;
if (emulator) db = new Firestore({ projectId: env.FIREBASE_PROJECT || 'demo-medaccred' });
else {
  const key = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT);
  db = new Firestore({ projectId: key.project_id, credentials: { client_email: key.client_email, private_key: key.private_key } });
}

const mailer = env.SMTP_USER && env.SMTP_PASS
  ? nodemailer.createTransport({ host: env.SMTP_HOST || 'smtp.gmail.com', port: 465, secure: true, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } })
  : null;
const pushOn = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
if (pushOn) webpush.setVapidDetails(SITE, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function sendMail(user, text, locale) {
  const m = MAIL[locale];
  const url = `${SITE}/collections/`;
  const hello = `${m.hello}${user.name ? `, ${user.name}` : ''}!`;
  await mailer.sendMail({
    from: { name: 'Protocol75', address: env.SMTP_USER },
    to: user.email,
    subject: text.title,
    text: `${hello}\n\n${text.body}\n\n${m.button}: ${url}\n\n${m.why}`,
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0f172a;max-width:520px">
<p>${esc(hello)}</p><p><b>${esc(text.title)}</b><br>${esc(text.body)}</p>
<p><a href="${url}" style="display:inline-block;padding:12px 20px;background:#2563eb;color:#ffffff;border-radius:8px;text-decoration:none;font-weight:bold">${esc(m.button)}</a></p>
<p style="font-size:13px;color:#5b6577">${esc(m.why)}</p></div>`,
  });
}

const [vips, grants] = await Promise.all([
  db.collection('users').where('vipUntil', '>', now).get(),
  db.collection('vipLog').where('createdAt', '>', now - IDLE_DAYS * DAY).get(),
]);
const grantedAt = new Map();
for (const g of grants.docs) {
  const { userId, createdAt, action } = g.data();
  if (action === 'add' || action === 'set') grantedAt.set(userId, Math.max(grantedAt.get(userId) ?? 0, createdAt));
}

const stat = { vip: vips.size, due: 0, mail: 0, push: 0, failed: 0 };
for (const d of vips.docs) {
  const user = d.data();
  if (!isDue(user, undefined, grantedAt.get(d.id), now)) continue;
  const logRef = db.doc(`reminderLog/${d.id}`);
  const [logSnap, prefsSnap] = await db.getAll(logRef, db.doc(`reminderPrefs/${d.id}`));
  const log = logSnap.data();
  if (!isDue(user, log, grantedAt.get(d.id), now)) continue;
  const prefs = prefsSnap.data();
  const target = pushOn ? pushTarget(prefs) : null;
  const byMail = Boolean(mailer) && wantsEmail(user, prefs);
  if (!target && !byMail) continue;
  stat.due += 1;
  if (dryRun) continue;
  const count = nextCount(user, log);
  const locale = MAIL[prefs?.locale] ? prefs.locale : 'ru';
  const text = textFor(count, locale);
  let sent = false;
  if (target) {
    try {
      await webpush.sendNotification(target, JSON.stringify({ ...text, url: '/collections/' }), { TTL: 86_400, timeout: 15_000 });
      stat.push += 1;
      sent = true;
    } catch (e) {
      // 404 и 410: браузер отозвал разрешение, адрес больше не действует
      if (e.statusCode === 404 || e.statusCode === 410) {
        await prefsSnap.ref.update({ push: FieldValue.delete() });
      } else stat.failed += 1;
    }
  }
  if (byMail) {
    try {
      await sendMail(user, text, locale);
      stat.mail += 1;
      sent = true;
    } catch {
      stat.failed += 1;
    }
  }
  if (sent) await logRef.set({ lastAt: now, count });
}
if (!dryRun) {
  const old = await db.collection('reminderLog').where('lastAt', '<', now - LOG_DAYS * DAY).limit(400).get();
  const batch = db.batch();
  old.docs.forEach((d) => batch.delete(d.ref));
  if (!old.empty) await batch.commit();
}
console.log(`${dryRun ? 'Проверка без отправки. ' : ''}С VIP: ${stat.vip}, пора напомнить: ${stat.due}, писем: ${stat.mail}, уведомлений: ${stat.push}, ошибок: ${stat.failed}.`);
if (!mailer) console.log('Почта не настроена: нет секретов SMTP_USER и SMTP_PASS.');
if (!pushOn) console.log('Уведомления в браузере не настроены: нет секретов VAPID_PUBLIC_KEY и VAPID_PRIVATE_KEY.');
if (stat.failed) process.exitCode = 1;

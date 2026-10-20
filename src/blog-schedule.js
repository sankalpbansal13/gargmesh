/**
 * Drip-publish queue. Dates are calendar days in Asia/Kolkata.
 * The public site hides a post until that morning. No external job is required.
 */
const START = '2026-10-22';
const EVERY_DAYS = 2;

function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function displayDate(iso) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [y, m, d] = iso.split('-').map(Number);
  return months[m - 1] + ' ' + d + ', ' + y;
}

function stampQueue(list) {
  list.forEach((p, i) => {
    p.publish_on = addDays(START, i * EVERY_DAYS);
    p.date = displayDate(p.publish_on);
  });
  return list;
}

function todayKolkata(now) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now || new Date());
}

function isLive(post, today) {
  if (!post || !post.publish_on) return true;
  return String(post.publish_on) <= String(today || todayKolkata());
}

module.exports = {
  START,
  EVERY_DAYS,
  addDays,
  displayDate,
  stampQueue,
  todayKolkata,
  isLive
};

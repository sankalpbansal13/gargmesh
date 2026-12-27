const db = require('./db');
const intervalMs = 2 * 24 * 60 * 60 * 1000;
const dateLabel = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric'
});

/**
 * Idempotent import of JS module posts into SQLite.
 * Inserts missing slugs. Refreshes seeded posts. Skips any post saved in the admin panel.
 */
function ensureBlogPosts() {
  let modules;
  let scheduledPosts;
  try {
    ({ posts: modules, scheduledPosts } = require('./blog-data'));
  } catch (e) {
    console.warn('Seed blog: could not load blog-data modules:', e.message);
    return;
  }
  if (!modules.length) return;

  const schedule = db.prepare('INSERT OR IGNORE INTO blog_schedule (id, started_at) VALUES (1, ?)');
  const getSchedule = db.prepare('SELECT started_at FROM blog_schedule WHERE id = 1');
  const scheduledSlugs = new Set(scheduledPosts.map(post => post.slug));
  const latestRelease = db.prepare('SELECT MAX(publish_at) AS publish_at FROM posts');
  const exists = db.prepare('SELECT id, admin_edited, publish_at FROM posts WHERE slug = ?');
  const softDeleted = db.prepare(
    "SELECT id FROM posts WHERE deleted = 1 AND (slug = ? OR slug LIKE ?)"
  );
  const insert = db.prepare(`
    INSERT INTO posts (slug, title, date, author, excerpt, meta_description, meta_keywords, tldr, body, faq, deleted, admin_edited, publish_at)
    VALUES (@slug, @title, @date, @author, @excerpt, @meta_description, @meta_keywords, @tldr, @body, @faq, 0, 0, @publish_at)
  `);
  const update = db.prepare(`
    UPDATE posts SET title=@title, date=@date, author=@author, excerpt=@excerpt,
      meta_description=@meta_description, meta_keywords=@meta_keywords, tldr=@tldr, body=@body, faq=@faq, publish_at=@publish_at
    WHERE id=@id AND IFNULL(admin_edited, 0) = 0
  `);

  let added = 0;
  let refreshed = 0;
  const tx = db.transaction(() => {
    const now = Date.now();
    schedule.run(new Date(now).toISOString());
    let lastRelease = Math.max(now, Date.parse(getSchedule.get().started_at), Date.parse(latestRelease.get().publish_at) || 0);
    for (const p of modules) {
      if (!p || !p.slug || !p.title) continue;
      const current = exists.get(p.slug);
      if (!current && softDeleted.get(p.slug, p.slug + '-deleted-%')) continue;
      // Preserve assigned release times across restarts and edits. An existing live slug stays live.
      let publishAt = current ? current.publish_at : null;
      if (!current && scheduledSlugs.has(p.slug)) {
        lastRelease += intervalMs;
        publishAt = new Date(lastRelease).toISOString();
      }
      const row = {
        slug: p.slug,
        title: p.title,
        date: publishAt ? dateLabel.format(new Date(publishAt)) : p.date || '',
        publish_at: publishAt,
        author: p.author || 'Garg Industrial Mesh Team',
        excerpt: p.excerpt || '',
        meta_description: p.meta_description || '',
        meta_keywords: p.meta_keywords || '',
        tldr: JSON.stringify(Array.isArray(p.tldr) ? p.tldr : []),
        body: JSON.stringify(Array.isArray(p.body) ? p.body : []),
        faq: JSON.stringify(Array.isArray(p.faq) ? p.faq : [])
      };
      if (current) {
        if (current.admin_edited) continue;
        const result = update.run(Object.assign({ id: current.id }, row));
        if (result.changes) refreshed++;
        continue;
      }
      insert.run(row);
      added++;
    }
  });
  tx();

  const total = db.prepare('SELECT COUNT(*) as c FROM posts WHERE deleted = 0').get().c;
  if (added || refreshed) {
    console.log('Seed: blog posts added ' + added + ', refreshed ' + refreshed + ' (total in blog: ' + total + ').');
  } else {
    console.log('Seed: blog posts already present (' + total + ').');
  }
}

module.exports = { ensureBlogPosts };

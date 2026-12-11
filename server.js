const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');
const multer = require('multer');

const db = require('./src/db');
const {
  slugify,
  verifyPassword,
  hashPassword,
  generateToken,
  PROMISE_ICONS
} = require('./src/helpers');
const {
  renderHomePage,
  renderNewsArchive,
  renderArticlePage,
  renderNotFound
} = require('./src/renderPublic');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE = 'union_cms_sid';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '4mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure database schema & seed data are initialized before handling requests
app.use(async (req, res, next) => {
  try {
    await db.ensureReady();
    next();
  } catch (err) {
    next(err);
  }
});

const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ==================== Multer Memory Upload (DB-Backed for Serverless Persistence) ====================
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif|svg\+xml)$/i.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('শুধুমাত্র ছবি (JPG, PNG, WebP, GIF, SVG) আপলোড করা যাবে।'));
    }
  }
});

// ==================== Auth Middleware ====================
async function getSessionAdmin(req) {
  const token = req.cookies[SESSION_COOKIE];
  if (!token) return null;
  const now = Date.now();
  const row = await db.get(
    `SELECT a.id, a.username, a.email, s.expires_at
     FROM sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token = ?`,
    [token]
  );
  if (!row || Number(row.expires_at) < now) {
    if (row) await db.run('DELETE FROM sessions WHERE token = ?', [token]);
    return null;
  }
  return { id: row.id, username: row.username, email: row.email };
}

const requireAdmin = wrap(async (req, res, next) => {
  const admin = await getSessionAdmin(req);
  if (!admin) {
    return res.status(401).json({ error: 'অনুগ্রহ করে অ্যাডমিন প্যানেলে লগইন করুন।' });
  }
  req.admin = admin;
  next();
});

// ==================== Public Data Loader ====================
async function loadPublicData() {
  const [settings, facts, promises, posts, gallery] = await Promise.all([
    db.getSettings(),
    db.all('SELECT * FROM bio_facts ORDER BY sort_order ASC, id ASC'),
    db.all('SELECT * FROM promises WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'),
    db.all('SELECT * FROM posts WHERE is_published = 1 ORDER BY published_at DESC, id DESC'),
    db.all('SELECT * FROM gallery_items WHERE is_active = 1 ORDER BY sort_order ASC, id ASC')
  ]);
  return { settings, facts, promises, posts, gallery };
}

// ==================== Uploaded Media Serving Route ====================
app.get('/api/media/:id', wrap(async (req, res) => {
  const file = await db.get('SELECT mime_type, data_base64 FROM media_files WHERE id = ?', [req.params.id]);
  if (!file) return res.status(404).send('Not found');
  res.setHeader('Content-Type', file.mime_type);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.send(Buffer.from(file.data_base64, 'base64'));
}));

// ==================== Public Website Routes ====================
app.get('/favicon.ico', wrap(async (req, res) => {
  const settings = await db.getSettings();
  res.redirect(302, settings.symbol_photo || '/uploads/campaign/symbol-paddy.jpg');
}));

function handleHome(lang) {
  return wrap(async (req, res) => {
    const data = await loadPublicData();
    res.send(renderHomePage({ lang, ...data }));
  });
}

function handleNewsArchive(lang) {
  return wrap(async (req, res) => {
    const { settings, posts } = await loadPublicData();
    res.send(renderNewsArchive({ lang, settings, posts }));
  });
}

function handleArticle(lang) {
  return wrap(async (req, res) => {
    const settings = await db.getSettings();
    const post = await db.get(
      'SELECT * FROM posts WHERE slug = ? AND is_published = 1',
      [req.params.slug]
    );
    if (!post) {
      return res.status(404).send(renderNotFound({ lang, settings }));
    }
    const fullUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
    res.send(renderArticlePage({ lang, settings, post, fullUrl }));
  });
}

app.get('/', handleHome('bn'));
app.get('/en', handleHome('en'));
app.get('/news', handleNewsArchive('bn'));
app.get('/en/news', handleNewsArchive('en'));
app.get('/news/:slug', handleArticle('bn'));
app.get('/en/news/:slug', handleArticle('en'));

// Public Citizen Message Submission
const handleCreateMessage = wrap(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const message = String(req.body.message || '').trim();
  const lang = req.body.lang === 'en' ? 'en' : 'bn';

  if (name.length < 2 || name.length > 80) {
    return res.status(400).json({
      error: lang === 'en' ? 'Please enter your name (2-80 chars).' : 'অনুগ্রহ করে আপনার নাম লিখুন (২-৮০ অক্ষর)।'
    });
  }
  if (phone.length < 6 || phone.length > 20) {
    return res.status(400).json({
      error: lang === 'en' ? 'Please enter a valid mobile number.' : 'অনুগ্রহ করে সঠিক মোবাইল নম্বর লিখুন।'
    });
  }
  if (message.length < 5 || message.length > 2000) {
    return res.status(400).json({
      error: lang === 'en' ? 'Please write your message (min 5 chars).' : 'অনুগ্রহ করে আপনার বার্তা লিখুন (কমপক্ষে ৫ অক্ষর)।'
    });
  }

  const created = await db.insertAndGet(
    'messages',
    ['name', 'phone', 'message', 'lang', 'is_read'],
    [name, phone, message, lang, 0]
  );

  res.status(201).json({ ok: true, id: created.id });
});

app.post('/api/messages', handleCreateMessage);
app.post('/message', handleCreateMessage);

// ==================== Admin Auth Routes ====================
app.get(['/admin', '/admin/', '/admin/login'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'));
});

app.get('/api/auth/me', wrap(async (req, res) => {
  const admin = await getSessionAdmin(req);
  if (!admin) return res.json({ authenticated: false });
  res.json({ authenticated: true, admin });
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const identifier = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!identifier || !password) {
    return res.status(400).json({ error: 'ইউজারনেম এবং পাসওয়ার্ড দিন।' });
  }
  const admin = await db.get(
    'SELECT * FROM admins WHERE username = ? OR email = ?',
    [identifier, identifier]
  );
  if (!admin || !verifyPassword(password, admin.password_hash)) {
    return res.status(401).json({ error: 'ইউজারনেম অথবা পাসওয়ার্ড ভুল হয়েছে।' });
  }
  const token = generateToken();
  const expiresAt = Date.now() + SESSION_TTL_MS;
  await db.run(
    'INSERT INTO sessions (token, admin_id, expires_at) VALUES (?, ?, ?)',
    [token, admin.id, expiresAt]
  );
  const isSecure = Boolean(process.env.VERCEL || req.secure || req.headers['x-forwarded-proto'] === 'https');
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    maxAge: SESSION_TTL_MS,
    path: '/'
  });
  res.json({
    ok: true,
    admin: { id: admin.id, username: admin.username, email: admin.email }
  });
}));

app.post('/api/auth/logout', wrap(async (req, res) => {
  const token = req.cookies[SESSION_COOKIE];
  if (token) await db.run('DELETE FROM sessions WHERE token = ?', [token]);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
}));

app.put('/api/admin/account', requireAdmin, wrap(async (req, res) => {
  const username = String(req.body.username || '').trim();
  const email = String(req.body.email || '').trim();
  const currentPassword = String(req.body.current_password || '');
  const newPassword = String(req.body.new_password || '');

  const existing = await db.get('SELECT * FROM admins WHERE id = ?', [req.admin.id]);
  if (!existing) return res.status(404).json({ error: 'অ্যাডমিন পাওয়া যায়নি।' });

  if (username && username !== existing.username) {
    const clash = await db.get('SELECT id FROM admins WHERE username = ? AND id != ?', [username, req.admin.id]);
    if (clash) return res.status(409).json({ error: 'এই ইউজারনেম ইতিমধ্যে ব্যবহৃত হচ্ছে।' });
  }

  let nextHash = existing.password_hash;
  if (newPassword) {
    if (!verifyPassword(currentPassword, existing.password_hash)) {
      return res.status(400).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    }
    nextHash = hashPassword(newPassword);
  }

  await db.run(
    'UPDATE admins SET username = ?, email = ?, password_hash = ? WHERE id = ?',
    [username || existing.username, email, nextHash, req.admin.id]
  );
  res.json({ ok: true, username: username || existing.username, email });
}));

// ==================== Admin Bootstrap & Settings ====================
app.get('/api/admin/bootstrap', requireAdmin, wrap(async (req, res) => {
  const [settings, facts, promises, posts, gallery, messages] = await Promise.all([
    db.getSettings(),
    db.all('SELECT * FROM bio_facts ORDER BY sort_order ASC, id ASC'),
    db.all('SELECT * FROM promises ORDER BY sort_order ASC, id ASC'),
    db.all('SELECT * FROM posts ORDER BY published_at DESC, id DESC'),
    db.all('SELECT * FROM gallery_items ORDER BY sort_order ASC, id ASC'),
    db.all('SELECT * FROM messages ORDER BY id DESC')
  ]);
  const unreadCount = messages.filter(m => !m.is_read).length;

  res.json({
    admin: req.admin,
    settings,
    facts,
    promises,
    posts,
    gallery,
    messages,
    unreadCount,
    icons: Object.entries(PROMISE_ICONS).map(([key, val]) => ({
      key,
      label_bn: val.label_bn,
      label_en: val.label_en,
      svg: val.svg
    }))
  });
}));

app.put('/api/admin/settings', requireAdmin, wrap(async (req, res) => {
  if (!req.body || typeof req.body !== 'object') {
    return res.status(400).json({ error: 'Invalid settings payload' });
  }
  await db.updateSettings(req.body);
  res.json({ ok: true, settings: await db.getSettings() });
}));

// ==================== Persistent DB Image Upload ====================
app.post('/api/admin/upload', requireAdmin, (req, res, next) => {
  upload.single('file')(req, res, async err => {
    if (err) {
      return res.status(400).json({ error: err.message || 'ফাইল আপলোড ব্যর্থ হয়েছে।' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'কোনো ফাইল নির্বাচন করা হয়নি।' });
    }
    try {
      const id = crypto.randomBytes(10).toString('hex');
      const base64 = req.file.buffer.toString('base64');
      await db.run(
        'INSERT INTO media_files (id, mime_type, data_base64) VALUES (?, ?, ?)',
        [id, req.file.mimetype, base64]
      );
      res.status(201).json({ ok: true, url: `/api/media/${id}` });
    } catch (e) {
      next(e);
    }
  });
});

// ==================== Bio Facts CRUD ====================
app.post('/api/admin/facts', requireAdmin, wrap(async (req, res) => {
  const { label_bn = '', label_en = '', value_bn = '', value_en = '' } = req.body;
  const maxOrder = Number((await db.get('SELECT COALESCE(MAX(sort_order), 0) as m FROM bio_facts')).m);
  const created = await db.insertAndGet(
    'bio_facts',
    ['label_bn', 'label_en', 'value_bn', 'value_en', 'sort_order'],
    [label_bn.trim(), label_en.trim(), value_bn.trim(), value_en.trim(), maxOrder + 1]
  );
  res.status(201).json(created);
}));

app.put('/api/admin/facts/:id', requireAdmin, wrap(async (req, res) => {
  const row = await db.get('SELECT * FROM bio_facts WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Fact not found' });
  const { label_bn = '', label_en = '', value_bn = '', value_en = '', sort_order } = req.body;
  await db.run(
    'UPDATE bio_facts SET label_bn = ?, label_en = ?, value_bn = ?, value_en = ?, sort_order = ? WHERE id = ?',
    [
      label_bn.trim(),
      label_en.trim(),
      value_bn.trim(),
      value_en.trim(),
      sort_order !== undefined ? Number(sort_order) : row.sort_order,
      row.id
    ]
  );
  res.json(await db.get('SELECT * FROM bio_facts WHERE id = ?', [row.id]));
}));

app.delete('/api/admin/facts/:id', requireAdmin, wrap(async (req, res) => {
  await db.run('DELETE FROM bio_facts WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

app.post('/api/admin/facts/reorder', requireAdmin, wrap(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  for (let i = 0; i < ids.length; i++) {
    await db.run('UPDATE bio_facts SET sort_order = ? WHERE id = ?', [i + 1, Number(ids[i])]);
  }
  res.json({ ok: true });
}));

// ==================== Promises CRUD ====================
app.post('/api/admin/promises', requireAdmin, wrap(async (req, res) => {
  const { icon = 'shield', title_bn = '', title_en = '', desc_bn = '', desc_en = '', is_active = 1 } = req.body;
  if (!title_bn.trim() && !title_en.trim()) {
    return res.status(400).json({ error: 'প্রতিশ্রুতির শিরোনাম দিন।' });
  }
  const maxOrder = Number((await db.get('SELECT COALESCE(MAX(sort_order), 0) as m FROM promises')).m);
  const created = await db.insertAndGet(
    'promises',
    ['icon', 'title_bn', 'title_en', 'desc_bn', 'desc_en', 'sort_order', 'is_active'],
    [icon, title_bn.trim(), title_en.trim(), desc_bn.trim(), desc_en.trim(), maxOrder + 1, is_active ? 1 : 0]
  );
  res.status(201).json(created);
}));

app.put('/api/admin/promises/:id', requireAdmin, wrap(async (req, res) => {
  const row = await db.get('SELECT * FROM promises WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Promise not found' });
  const {
    icon = row.icon,
    title_bn = row.title_bn,
    title_en = row.title_en,
    desc_bn = row.desc_bn,
    desc_en = row.desc_en,
    is_active = row.is_active
  } = req.body;
  await db.run(
    'UPDATE promises SET icon = ?, title_bn = ?, title_en = ?, desc_bn = ?, desc_en = ?, is_active = ? WHERE id = ?',
    [icon, title_bn.trim(), title_en.trim(), desc_bn.trim(), desc_en.trim(), is_active ? 1 : 0, row.id]
  );
  res.json(await db.get('SELECT * FROM promises WHERE id = ?', [row.id]));
}));

app.delete('/api/admin/promises/:id', requireAdmin, wrap(async (req, res) => {
  await db.run('DELETE FROM promises WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

app.post('/api/admin/promises/reorder', requireAdmin, wrap(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  for (let i = 0; i < ids.length; i++) {
    await db.run('UPDATE promises SET sort_order = ? WHERE id = ?', [i + 1, Number(ids[i])]);
  }
  res.json({ ok: true });
}));

// ==================== Posts / Activities CRUD ====================
async function ensureUniqueSlug(desired, excludeId = null) {
  const base = slugify(desired);
  let candidate = base;
  let counter = 2;
  while (true) {
    const clash = excludeId
      ? await db.get('SELECT id FROM posts WHERE slug = ? AND id != ?', [candidate, excludeId])
      : await db.get('SELECT id FROM posts WHERE slug = ?', [candidate]);
    if (!clash) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

app.post('/api/admin/posts', requireAdmin, wrap(async (req, res) => {
  const {
    slug = '',
    title_bn = '',
    title_en = '',
    excerpt_bn = '',
    excerpt_en = '',
    body_bn = '',
    body_en = '',
    image = '',
    published_at = new Date().toISOString().slice(0, 10),
    is_published = 1
  } = req.body;

  if (!title_bn.trim() && !title_en.trim()) {
    return res.status(400).json({ error: 'খবর বা কার্যক্রমের শিরোনাম দিন।' });
  }

  const finalSlug = await ensureUniqueSlug(slug || title_en || title_bn);
  const autoExcerptBn = excerpt_bn.trim() || body_bn.trim().slice(0, 140);
  const autoExcerptEn = excerpt_en.trim() || body_en.trim().slice(0, 140);

  const created = await db.insertAndGet(
    'posts',
    ['slug', 'title_bn', 'title_en', 'excerpt_bn', 'excerpt_en', 'body_bn', 'body_en', 'image', 'published_at', 'is_published'],
    [
      finalSlug,
      title_bn.trim(),
      title_en.trim(),
      autoExcerptBn,
      autoExcerptEn,
      body_bn.trim(),
      body_en.trim(),
      image.trim(),
      published_at || new Date().toISOString().slice(0, 10),
      is_published ? 1 : 0
    ]
  );
  res.status(201).json(created);
}));

app.put('/api/admin/posts/:id', requireAdmin, wrap(async (req, res) => {
  const row = await db.get('SELECT * FROM posts WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Post not found' });

  const {
    slug = row.slug,
    title_bn = row.title_bn,
    title_en = row.title_en,
    excerpt_bn = row.excerpt_bn,
    excerpt_en = row.excerpt_en,
    body_bn = row.body_bn,
    body_en = row.body_en,
    image = row.image,
    published_at = row.published_at,
    is_published = row.is_published
  } = req.body;

  const finalSlug = await ensureUniqueSlug(slug || title_en || row.slug, row.id);
  await db.run(
    `UPDATE posts
     SET slug = ?, title_bn = ?, title_en = ?, excerpt_bn = ?, excerpt_en = ?, body_bn = ?, body_en = ?, image = ?, published_at = ?, is_published = ?
     WHERE id = ?`,
    [
      finalSlug,
      title_bn.trim(),
      title_en.trim(),
      excerpt_bn.trim(),
      excerpt_en.trim(),
      body_bn.trim(),
      body_en.trim(),
      image.trim(),
      published_at,
      is_published ? 1 : 0,
      row.id
    ]
  );
  res.json(await db.get('SELECT * FROM posts WHERE id = ?', [row.id]));
}));

app.delete('/api/admin/posts/:id', requireAdmin, wrap(async (req, res) => {
  await db.run('DELETE FROM posts WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

// ==================== Gallery CRUD ====================
app.post('/api/admin/gallery', requireAdmin, wrap(async (req, res) => {
  const {
    type = 'photo',
    image = '',
    video_url = '',
    caption_bn = '',
    caption_en = '',
    is_featured = 0,
    is_active = 1
  } = req.body;

  if (type === 'photo' && !image.trim()) {
    return res.status(400).json({ error: 'ছবি আপলোড করুন।' });
  }
  if (type === 'video' && !video_url.trim()) {
    return res.status(400).json({ error: 'ইউটিউব ভিডিওর লিংক দিন।' });
  }

  const maxOrder = Number((await db.get('SELECT COALESCE(MAX(sort_order), 0) as m FROM gallery_items')).m);
  if (is_featured) {
    await db.run('UPDATE gallery_items SET is_featured = 0');
  }
  const created = await db.insertAndGet(
    'gallery_items',
    ['type', 'image', 'video_url', 'caption_bn', 'caption_en', 'is_featured', 'sort_order', 'is_active'],
    [
      type === 'video' ? 'video' : 'photo',
      image.trim(),
      video_url.trim(),
      caption_bn.trim(),
      caption_en.trim(),
      is_featured ? 1 : 0,
      maxOrder + 1,
      is_active ? 1 : 0
    ]
  );
  res.status(201).json(created);
}));

app.put('/api/admin/gallery/:id', requireAdmin, wrap(async (req, res) => {
  const row = await db.get('SELECT * FROM gallery_items WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Gallery item not found' });

  const {
    type = row.type,
    image = row.image,
    video_url = row.video_url,
    caption_bn = row.caption_bn,
    caption_en = row.caption_en,
    is_featured = row.is_featured,
    is_active = row.is_active
  } = req.body;

  if (is_featured) {
    await db.run('UPDATE gallery_items SET is_featured = 0 WHERE id != ?', [row.id]);
  }

  await db.run(
    `UPDATE gallery_items
     SET type = ?, image = ?, video_url = ?, caption_bn = ?, caption_en = ?, is_featured = ?, is_active = ?
     WHERE id = ?`,
    [
      type === 'video' ? 'video' : 'photo',
      image.trim(),
      video_url.trim(),
      caption_bn.trim(),
      caption_en.trim(),
      is_featured ? 1 : 0,
      is_active ? 1 : 0,
      row.id
    ]
  );
  res.json(await db.get('SELECT * FROM gallery_items WHERE id = ?', [row.id]));
}));

app.delete('/api/admin/gallery/:id', requireAdmin, wrap(async (req, res) => {
  await db.run('DELETE FROM gallery_items WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

app.post('/api/admin/gallery/reorder', requireAdmin, wrap(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  for (let i = 0; i < ids.length; i++) {
    await db.run('UPDATE gallery_items SET sort_order = ? WHERE id = ?', [i + 1, Number(ids[i])]);
  }
  res.json({ ok: true });
}));

// ==================== Messages Inbox CRUD ====================
app.patch('/api/admin/messages/:id', requireAdmin, wrap(async (req, res) => {
  const row = await db.get('SELECT * FROM messages WHERE id = ?', [req.params.id]);
  if (!row) return res.status(404).json({ error: 'Message not found' });
  const isRead = req.body.is_read ? 1 : 0;
  await db.run('UPDATE messages SET is_read = ? WHERE id = ?', [isRead, row.id]);
  res.json(await db.get('SELECT * FROM messages WHERE id = ?', [row.id]));
}));

app.delete('/api/admin/messages/:id', requireAdmin, wrap(async (req, res) => {
  await db.run('DELETE FROM messages WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
}));

// ==================== Backup & Reset ====================
app.get('/api/admin/export', requireAdmin, wrap(async (req, res) => {
  const payload = {
    exported_at: new Date().toISOString(),
    settings: await db.getSettings(),
    bio_facts: await db.all('SELECT * FROM bio_facts ORDER BY sort_order ASC'),
    promises: await db.all('SELECT * FROM promises ORDER BY sort_order ASC'),
    posts: await db.all('SELECT * FROM posts ORDER BY published_at DESC'),
    gallery_items: await db.all('SELECT * FROM gallery_items ORDER BY sort_order ASC'),
    messages: await db.all('SELECT * FROM messages ORDER BY id DESC')
  };
  res.setHeader('Content-Disposition', 'attachment; filename="union-cms-backup.json"');
  res.json(payload);
}));

app.post('/api/admin/reset-demo', requireAdmin, wrap(async (req, res) => {
  await db.resetDemoData();
  res.json({ ok: true });
}));

// ==================== 404 & Error Handling ====================
app.use(wrap(async (req, res) => {
  const lang = req.path.startsWith('/en') ? 'en' : 'bn';
  const settings = await db.getSettings();
  res.status(404).send(renderNotFound({ lang, settings }));
}));

app.use((err, req, res, _next) => {
  console.error('Server error:', err);
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ error: 'সার্ভারে সাময়িক সমস্যা হয়েছে।' });
  }
  res.status(500).send('Internal Server Error');
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Union Election CMS running at http://localhost:${PORT}`);
    console.log(`Admin Panel: http://localhost:${PORT}/admin`);
  });
}

module.exports = app;

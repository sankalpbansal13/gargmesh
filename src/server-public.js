const buyingCopy = require('./catalog-buying-copy');
const express = require('express');
const session = require('express-session');
const methodOverride = require('method-override');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const zlib = require('zlib');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { imageSize } = require('image-size');

const db = require('./db');
const { run: seedRun } = require('./seed');
const { requireAuth } = require('./middleware/auth');
const { listPosts, findBySlug: findBlogPost } = require('./posts');
const { profiles, guideGroups } = require('./blog-buying-guides');
const { findByName: findCity, cities: cityCatalog } = require('./city-data');
const { sectors: sectorList, findBySlug: findSector, byCity: localitiesByCity, groupedByCity, relatedLocalities } = require('./sector-data');
const { safeRedirectPath } = require('./safe-redirect');
const { createSqliteSessionStore } = require('./session-store');
const { GUIDE_SECTIONS, materialBySlug, buildDesignTech, faqsForDesign } = require('./seed-data');
const { categoryGroup, GROUP_LABELS } = require('./catalog');
const { patternPreviews: laserPatternPreviews, formedPanelPreviews } = require('./catalog/laser-cut-panels');
const { products: localProducts, cities: localCities } = require('./local-product-pages');

seedRun();

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';
const isDebug = /^(1|true|yes|on)$/i.test(String(process.env.DEBUG || ''));

const siteUrlRaw = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
if (isProd) {
  if (!process.env.SITE_URL || /localhost|127\.0\.0\.1/i.test(siteUrlRaw) || !/^https:\/\//i.test(siteUrlRaw)) {
    console.error('FATAL: In production set SITE_URL to your HTTPS origin (e.g. https://gargindustrialmesh.com).');
    process.exit(1);
  }
  const secret = process.env.SESSION_SECRET || '';
  if (!secret || secret.length < 32 || secret === 'garg-mesh-secret-2026') {
    console.error('FATAL: In production set a strong SESSION_SECRET (min 32 chars). Do not use the documented default.');
    process.exit(1);
  }
}

if (isDebug) {
  console.log('[debug] DEBUG mode ON', {
    NODE_ENV,
    PORT,
    SITE_URL: siteUrlRaw,
    TRUST_PROXY: process.env.TRUST_PROXY || '',
    hasSessionSecret: !!(process.env.SESSION_SECRET),
    hasAdminPassword: !!(process.env.ADMIN_PASSWORD)
  });
}

const sessionSecret = process.env.SESSION_SECRET
  || ('garg-mesh-dev-' + crypto.createHash('sha256').update(__dirname).digest('hex'));
if (!process.env.SESSION_SECRET) {
  console.warn('[auth] SESSION_SECRET unset — using derived local secret (sessions reset if path changes). Set SESSION_SECRET for stable sessions.');
}

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
// Needed so secure cookies + rate-limit see the real client IP behind Nginx/Render/etc.
if (isProd || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

if (isDebug) {
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      console.log(`[debug] ${req.method} ${req.originalUrl} → ${res.statusCode} ${Date.now() - start}ms`);
    });
    next();
  });
}

// Security headers (helmet) with a permissive CSP that keeps inline JSON-LD + Google Fonts working.
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'fonts.googleapis.com'],
      fontSrc: ["'self'", 'fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https://www.googletagmanager.com', 'https://www.google-analytics.com'],
      connectSrc: ["'self'", 'https://www.google-analytics.com', 'https://analytics.google.com', 'https://www.googletagmanager.com', 'https://region1.google-analytics.com'],
      frameSrc: ["'self'", 'https://www.google.com'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));

const SqliteStore = createSqliteSessionStore(session, db);
const useSecureCookie = isProd || /^https:\/\//i.test(siteUrlRaw);
app.use(session({
  store: new SqliteStore(),
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 1000 * 60 * 60 * 8,
    sameSite: 'strict',
    secure: useSecureCookie,
    httpOnly: true
  }
}));

// CSRF: synchronizer-token pattern. Initialise a per-session token and expose it to all views.
app.use((req, res, next) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(16).toString('hex');
  res.locals.csrfToken = req.session.csrfToken;
  next();
});

// CSRF verification middleware — apply to admin mutation routes (POST/PUT/DELETE).
function checkCsrf(req, res, next) {
  const token = (req.body && req.body._csrf) || req.headers['x-csrf-token'];
  if (token && req.session.csrfToken && token === req.session.csrfToken) return next();
  return res.status(403).send('CSRF token mismatch. Please refresh the page and try again.');
}

/** After multer: verify CSRF and delete any uploaded files on failure. */
function checkCsrfCleanupUploads(req, res, next) {
  const token = (req.body && req.body._csrf) || req.headers['x-csrf-token'];
  if (token && req.session.csrfToken && token === req.session.csrfToken) return next();
  const files = Array.isArray(req.files) ? req.files : [];
  files.forEach((f) => {
    try { if (f.path && fs.existsSync(f.path)) fs.unlinkSync(f.path); } catch (e) { /* ignore */ }
  });
  req.files = [];
  return res.status(403).send('CSRF token mismatch. Please refresh the page and try again.');
}

const uploadDir = path.join(__dirname, '..', 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

function safeUploadPath(filename) {
  const base = path.basename(filename || '');
  if (!base || base === '.' || base === '..') return null;
  const resolved = path.resolve(uploadDir, base);
  const rel = path.relative(path.resolve(uploadDir), resolved);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return resolved;
}

// Helper: filter out product_images whose file no longer exists on disk (prevents broken <img>).
function existingImages(images) {
  return (images || []).filter(img => {
    try {
      const fp = safeUploadPath(img.filename);
      return fp && fs.existsSync(fp);
    } catch (e) { return false; }
  });
}

// Content fingerprint so identical bytes under different names don't blink.
const uploadHashCache = new Map();
function uploadContentKey(filename) {
  const base = path.basename(filename || '');
  if (!base) return '';
  if (uploadHashCache.has(base)) return uploadHashCache.get(base);
  const fp = safeUploadPath(base);
  let key = base;
  try {
    if (fp && fs.existsSync(fp)) {
      key = crypto.createHash('md5').update(fs.readFileSync(fp)).digest('hex');
    }
  } catch (e) { /* keep basename */ }
  uploadHashCache.set(base, key);
  return key;
}

/** Keep first occurrence of each distinct image (by filename + content hash). */
function dedupeImageRows(images) {
  const seen = new Set();
  return (images || []).filter((img) => {
    const base = path.basename(img.filename || '');
    if (!base) return false;
    const key = uploadContentKey(base);
    if (seen.has(base) || seen.has(key)) return false;
    seen.add(base);
    seen.add(key);
    return true;
  });
}

// Attach cover + gallery URLs onto design rows for listing cards / auto-sliders.
// Deduplicate by filename + file contents — same/near-same files must not blink.
function attachDesignCovers(designs) {
  if (!designs || !designs.length) return designs || [];
  const ids = designs.map(d => d.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = db.prepare(
    `SELECT design_id, filename FROM design_images
     WHERE design_id IN (${placeholders})
     ORDER BY is_cover DESC, sort_order ASC, id ASC`
  ).all(...ids);
  const galleryById = {};
  const seenById = {};
  for (const row of rows) {
    if (!existingImages([row]).length) continue;
    const base = path.basename(row.filename);
    const contentKey = uploadContentKey(base);
    const url = '/uploads/' + base;
    if (!galleryById[row.design_id]) {
      galleryById[row.design_id] = [];
      seenById[row.design_id] = new Set();
    }
    const seen = seenById[row.design_id];
    if (seen.has(base) || seen.has(contentKey)) continue;
    seen.add(base);
    seen.add(contentKey);
    if (galleryById[row.design_id].length < 6) galleryById[row.design_id].push(url);
  }
  return designs.map(d => {
    const gallery = galleryById[d.id] || [];
    if (gallery.length) {
      d.image = gallery[0];
      // Only expose a multi-image gallery when there are truly distinct files
      d.images = gallery.length > 1 ? gallery : [gallery[0]];
    }
    return d;
  });
}

/** @deprecated legacy product covers — kept for any leftover callers */
function attachCoverImages(products) {
  return attachDesignCovers(products);
}

// Lightweight zero-dependency gzip compression for text responses (HTML/CSS/JS/XML/JSON/SVG).
const COMPRESSIBLE_RE = /^(?:text\/|application\/(?:javascript|x-javascript|json|xml)|image\/svg\+xml)/i;
app.use((req, res, next) => {
  if (req.method === 'HEAD' || req.headers.range) return next();
  const accept = String(req.headers['accept-encoding'] || '');
  if (!/\bgzip\b/i.test(accept)) return next();

  const origWriteHead = res.writeHead;
  const origWrite = res.write;
  const origEnd = res.end;
  let gzip = null;
  let decided = false;

  function shouldCompress() {
    if (decided) return !!gzip;
    decided = true;
    const status = res.statusCode || 200;
    if (status === 204 || status === 304 || status < 200) return false;
    if (res.getHeader('Content-Encoding')) return false;
    const ct = String(res.getHeader('Content-Type') || '');
    if (!COMPRESSIBLE_RE.test(ct)) return false;
    const cl = Number(res.getHeader('Content-Length'));
    if (Number.isFinite(cl) && cl > 0 && cl < 1024) return false;
    res.removeHeader('Content-Length');
    res.setHeader('Content-Encoding', 'gzip');
    res.append('Vary', 'Accept-Encoding');
    gzip = zlib.createGzip({ level: 6 });
    gzip.on('data', (chunk) => origWrite.call(res, chunk));
    gzip.on('drain', () => res.emit('drain'));
    gzip.on('end', () => origEnd.call(res));
    gzip.on('error', () => {
      if (!res.headersSent) origEnd.call(res);
      else res.destroy();
    });
    res.on('close', () => {
      if (gzip && !gzip.destroyed) gzip.destroy();
    });
    return true;
  }

  res.writeHead = function writeHeadWrapped(...args) {
    // Allow explicit status/headers in writeHead to be inspected before deciding
    if (typeof args[0] === 'number') res.statusCode = args[0];
    const last = args[args.length - 1];
    if (last && typeof last === 'object' && !Array.isArray(last)) {
      for (const [k, v] of Object.entries(last)) res.setHeader(k, v);
      args = [res.statusCode];
    }
    shouldCompress();
    return origWriteHead.apply(res, args);
  };
  res.write = function writeWrapped(chunk, encoding, cb) {
    if (!decided) shouldCompress();
    if (gzip) return gzip.write(chunk, encoding, cb);
    return origWrite.call(res, chunk, encoding, cb);
  };
  res.end = function endWrapped(chunk, encoding, cb) {
    if (!decided) shouldCompress();
    if (gzip) {
      if (chunk !== undefined) return gzip.end(chunk, encoding, cb);
      return gzip.end(cb);
    }
    return origEnd.call(res, chunk, encoding, cb);
  };
  next();
});

// Long-cache immutable static assets (CSS/JS). 1 year.
const oneYear = { maxAge: '1y', immutable: true, fallthrough: true };
app.use('/css', express.static(path.join(__dirname, '..', 'public', 'css'), oneYear));
app.use('/js', express.static(path.join(__dirname, '..', 'public', 'js'), oneYear));
const uploadMime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
app.use('/uploads', express.static(uploadDir, {
  ...oneYear,
  setHeaders(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    if (uploadMime[ext]) res.setHeader('Content-Type', uploadMime[ext]);
    res.setHeader('X-Content-Type-Options', 'nosniff');
  }
}));
const publicDir = path.join(__dirname, '..', 'public');
const thumbsDir = path.join(publicDir, 'thumbs');
const STATIC_ASSET_RE = /\.(?:jpg|jpeg|png|webp|avif|svg|ico|woff2)$/i;
const IMMUTABLE_ASSET_RE = /(?:-(?:768|1280|q\d+)\.(?:webp|jpg)|[\\/]thumbs[\\/].+\.webp)$/i;
app.use(express.static(publicDir, {
  setHeaders(res, filePath) {
    if (!STATIC_ASSET_RE.test(filePath)) return;
    const hasVer = Boolean(res.req && res.req.query && res.req.query.v);
    if (hasVer || IMMUTABLE_ASSET_RE.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=2592000');
    }
  }
}));

// Map /uploads/<stem>.<ext> to /thumbs/<stem>.webp when pre-generated thumbnail exists.
function attachCategoryThumbs(categories) {
  return (categories || []).map((c) => {
    if (!c || !c.image || !String(c.image).startsWith('/uploads/')) return c;
    const stem = path.basename(c.image, path.extname(c.image));
    const thumbFile = path.join(thumbsDir, stem + '.webp');
    try {
      if (fs.existsSync(thumbFile)) return { ...c, thumb: '/thumbs/' + stem + '.webp' };
    } catch (e) { /* keep original image */ }
    return c;
  });
}

// Rate limiters
const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10, // 10 submissions per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many enquiries from this IP, please try again later.'
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts, please try again later.'
});

const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MIME_TO_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const mimeExt = MIME_TO_EXT[file.mimetype];
    const origExt = path.extname(file.originalname || '').toLowerCase();
    if (!mimeExt || !ALLOWED_EXT.has(origExt)) {
      return cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
    if (mimeExt === '.jpg') {
      if (origExt !== '.jpg' && origExt !== '.jpeg') return cb(new Error('File extension does not match image type'));
    } else if (origExt !== mimeExt) {
      return cb(new Error('File extension does not match image type'));
    }
    cb(null, 'prod-' + Date.now() + '-' + Math.round(Math.random() * 1e6) + mimeExt);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpe?g|png|webp)$/.test(file.mimetype) && ALLOWED_EXT.has(path.extname(file.originalname || '').toLowerCase())) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  }
});

/** Drop uploads that fail magic-byte / dimension checks (real image parse). */
function validateUploadedImages(req, res, next) {
  const files = Array.isArray(req.files) ? req.files : [];
  const kept = [];
  for (const f of files) {
    const fp = f.path || safeUploadPath(f.filename);
    try {
      const buf = fs.readFileSync(fp);
      const d = imageSize(buf);
      if (d && d.width && d.height) {
        kept.push(f);
      } else {
        try { fs.unlinkSync(fp); } catch (e) { /* ignore */ }
      }
    } catch (e) {
      try { if (fp) fs.unlinkSync(fp); } catch (e2) { /* ignore */ }
    }
  }
  req.files = kept;
  next();
}

// Safe JSON-LD for <script> embedding (escapes </script> breakouts)
app.locals.safeJsonLd = function safeJsonLd(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
};

// Site-wide config available to all views
app.use((req, res, next) => {
  const gstRaw = (process.env.GST_NUMBER || '').trim();
  // Accept either bare GSTIN or a value already prefixed with "GSTIN:"
  const gstNumber = gstRaw.replace(/^GSTIN:\s*/i, '').trim();
  res.locals.site = {
    name: 'GARG INDUSTRIAL MESH',
    phone: '9910238277',
    whatsapp: '919910238277',
    address: 'G-25, G Block, Sector 9, Noida, Uttar Pradesh 201301',
    gstNumber, // empty when unset — views show "GST Verified" badge only
    gstLabel: gstNumber ? ('GSTIN: ' + gstNumber) : '',
    gstVerified: true,
    domain: 'gargindustrialmesh.com',
    url: siteUrlRaw,
    hours: 'Mon–Sat, 9:30 AM – 7:30 PM',
    year: new Date().getFullYear(),
    gaId: (process.env.GA_MEASUREMENT_ID || '').trim(),
    googleReviewUrl: 'https://www.google.com/search?q=GARG+INDUSTRIAL+MESH+G-25+Sector+9+Noida+reviews'
  };
  // Default WhatsApp prefill; product/blog/locality pages override via res.locals.waText
  res.locals.waText = 'Hi Garg Industrial Mesh, I would like to know more about your products.';
  res.locals.path = req.path;
  res.locals.isAdmin = !!(req.session && req.session.isAdmin);
  res.locals.flash = req.session.flash || null;
  req.session.flash = null;
  next();
});

function waLink(productName) {
  const msg = `Hi Garg Industrial Mesh, I'm interested in ${productName}. Please share price & availability.`;
  return 'https://wa.me/919910238277?text=' + encodeURIComponent(msg);
}
app.locals.waLink = waLink;
app.locals.slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const MATERIAL_PILL = {
  'mild-steel': 'MS',
  gi: 'GI',
  'stainless-steel': 'SS',
  aluminium: 'Al',
  copper: 'Copper',
  brass: 'Brass',
  'ss-304': 'SS 304',
  'ss-201': 'SS 201',
  'ss-202': 'SS 202',
  polycarbonate: 'PC',
  'nylon-net': 'Net',
  'pvc-hdpe': 'PVC'
};

function enrichCategories(categories) {
  categories.forEach((cat) => {
    const d = attachDesignCovers(db.prepare(
      'SELECT * FROM designs WHERE category_id = ? AND deleted = 0 ORDER BY featured DESC, sort_order ASC LIMIT 1'
    ).all(cat.id))[0];
    if (d && d.image) cat.image = d.image;
    cat.design_count = db.prepare(
      'SELECT COUNT(*) AS c FROM designs WHERE category_id = ? AND deleted = 0'
    ).get(cat.id).c;
    const mats = db.prepare(`
      SELECT DISTINCT m.slug, m.name, MIN(m.sort_order) AS sort_order
      FROM design_materials m
      JOIN designs d ON d.id = m.design_id
      WHERE d.category_id = ? AND d.deleted = 0 AND m.deleted = 0
      GROUP BY m.slug, m.name
      ORDER BY sort_order ASC, m.name ASC
    `).all(cat.id);
    cat.materials = mats.map((m) => ({
      slug: m.slug,
      name: m.name,
      label: MATERIAL_PILL[m.slug] || m.name
    }));
  });
  return categories;
}

// ---------- PUBLIC ROUTES ----------

function catalogSchema(type, base, entries) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    itemListElement: entries.map(({ name, href }, index) => ({
      '@type': 'ListItem', position: index + 1, name, item: base + href
    }))
  };
}

const catalogTrail = [
  { name: 'Home', href: '/' },
  { name: 'Products', href: '/products' }
];

const priorityDeliveryCities = [
  { slug: 'noida', name: 'Noida', description: 'Visit our Sector 9 shop or request a local delivery quote for mesh, perforated sheets or fencing.' },
  { slug: 'greater-noida', name: 'Greater Noida', description: 'Browse mesh, fencing and sheets for factory and construction orders. Include your site PIN and required delivery date.' },
  { slug: 'delhi', name: 'Delhi', description: 'Request supply of mesh, perforated sheets or fencing to your Delhi workshop, property or project. Include the receiving address and unloading requirements.' },
  { slug: 'gurugram', name: 'Gurugram (Gurgaon)', description: 'Explore mesh, perforated sheets and fencing for Gurgaon and Manesar. Include your site PIN and any delivery access restrictions.' }
];

app.get('/', (req, res) => {
  const categories = enrichCategories(db.prepare(
    'SELECT * FROM categories WHERE deleted = 0 ORDER BY featured DESC, sort_order ASC, name ASC'
  ).all());
  // Featured = product types (categories), never individual designs
  // Prefer sort_order so all 3 perforated + key types appear; allow up to 12 featured cards
  const featured = categories.filter((c) => c.featured).sort((a, b) => a.sort_order - b.sort_order).slice(0, 12);
  const featuredTypes = attachCategoryThumbs(featured.length ? featured : categories.slice(0, 12));
  res.render('home', {
    title: 'Wire Mesh, Perforated Sheets & Fencing Supplier | Garg Noida',
    meta_description: 'Compare industrial wire mesh, perforated metal sheets and fencing from Garg Industrial Mesh in Sector 9, Noida. Request a wholesale quote for delivery across Delhi NCR.',
    priorityDeliveryCities, products: featuredTypes, featured: featuredTypes, categories, page: 'home',
    sent: req.query.sent === '1'
  });
});

app.get('/products', (req, res) => {
  const categories = enrichCategories(db.prepare(
    'SELECT * FROM categories WHERE deleted = 0 ORDER BY sort_order ASC, name ASC'
  ).all());
  const searchDesigns = db.prepare(`
    SELECT d.category_id, d.slug, d.name, d.hole_shape, d.hole_mm, d.pitch_mm,
      GROUP_CONCAT(m.name, ' ') AS materials
    FROM designs d
    LEFT JOIN design_materials m ON m.design_id = d.id AND m.deleted = 0
    WHERE d.deleted = 0
    GROUP BY d.id
  `).all();
  const designsByCategory = new Map();
  for (const design of searchDesigns) {
    const terms = [design.name, design.hole_shape, design.materials,
      design.hole_mm && `${design.hole_mm} mm`, design.pitch_mm && `${design.pitch_mm} mm`]
      .filter(Boolean).join(' ');
    if (!designsByCategory.has(design.category_id)) designsByCategory.set(design.category_id, []);
    designsByCategory.get(design.category_id).push({ slug: design.slug, terms });
  }
  categories.forEach((c) => {
    c.searchDesigns = designsByCategory.get(c.id) || [];
    c.catalogTitle = buyingCopy[c.slug]?.title || c.name;
    c.group = categoryGroup(c.slug);
    c.group_label = GROUP_LABELS[c.group] || c.group;
  });
  const recommended = categories.filter(c => c.recommended && c.group !== 'fencing');
  const groups = [
    { key: 'recommended', label: 'Recommended', categories: recommended },
    ...Object.entries(GROUP_LABELS).map(([key, label]) => ({
      key, label, categories: categories.filter(c => c.group === key && !recommended.includes(c))
    }))
  ].filter((g) => g.categories.length);
  res.locals.path = '/products';
  const base = res.locals.site.url;
  const extraLd = [
    catalogSchema('BreadcrumbList', base, catalogTrail),
    catalogSchema('ItemList', base, groups.flatMap(group => group.categories.map(category => ({
      name: category.catalogTitle, href: '/products/' + category.slug
    }))))
  ];
  res.render('products', {
    title: 'Wire Mesh, Perforated Sheets & Fencing Catalogue | GARG Noida',
    meta_description: 'Browse the Garg Industrial Mesh catalogue for wire mesh, perforated sheets, fencing, laser-cut panels and netting. Compare designs and request a quote from Noida.',
    breadcrumbs: catalogTrail, extraLd, categories, groups, page: 'products'
  });
});

// Legacy redirects
app.get('/products/perforated-sheets', (req, res) => {
  res.redirect(301, '/products/perforated-ms-gi-ss-al');
});
app.get('/products/bird-monkey-spikes', (req, res) => {
  res.redirect(301, '/products/bird-spikes');
});
app.get('/products/bird-monkey-spikes/:designSlug', (req, res) => {
  res.redirect(301, '/products/bird-spikes');
});

app.get('/products/:categorySlug', (req, res) => {
  if (req.params.categorySlug === 'perforated-sheets') {
    return res.redirect(301, '/products/perforated-ms-gi-ss-al');
  }
  if (req.params.categorySlug === 'bird-monkey-spikes') {
    return res.redirect(301, '/products/bird-spikes');
  }
  const category = db.prepare(
    'SELECT * FROM categories WHERE slug = ? AND deleted = 0'
  ).get(req.params.categorySlug);
  if (!category) return res.status(404).render('404', { title: 'Category Not Found' });

  const shape = typeof req.query.shape === 'string' ? req.query.shape.trim() : '';
  let sql = 'SELECT * FROM designs WHERE category_id = ? AND deleted = 0';
  const params = [category.id];
  if (category.slug === 'perforated-sheets' || String(category.slug).startsWith('perforated-')) {
    if (shape === 'round-60') { sql += ' AND hole_shape = ? AND angle_deg = 60'; params.push('Round'); }
    else if (shape === 'round-90') { sql += ' AND hole_shape = ? AND angle_deg = 90'; params.push('Round'); }
    else if (shape === 'square') { sql += ' AND hole_shape = ?'; params.push('Square'); }
    else if (shape === 'hex') { sql += " AND hole_shape LIKE 'Hex%'"; }
  } else if (category.slug === 'ss-welded-mesh') {
    if (shape === 'square') { sql += ' AND hole_shape = ?'; params.push('Square'); }
    else if (shape === 'rect' || shape === 'rectangular') { sql += ' AND hole_shape = ?'; params.push('Rectangular'); }
  }
  sql += ' ORDER BY sort_order ASC, name ASC';

  const designs = attachDesignCovers(db.prepare(sql).all(...params));
  designs.forEach((d) => {
    if (category.slug === 'laser-cut-panels' && !d.image) {
      d.patternPreview = laserPatternPreviews.get(d.slug);
      d.formedPreview = formedPanelPreviews.get(d.slug);
      d.image = d.patternPreview || d.formedPreview?.src;
    }
    const mats = db.prepare(
      'SELECT slug, name FROM design_materials WHERE design_id = ? AND deleted = 0 ORDER BY sort_order ASC, name ASC'
    ).all(d.id);
    d.materials = mats.map((m) => ({
      slug: m.slug,
      name: m.name,
      label: MATERIAL_PILL[m.slug] || m.name
    }));
  });

  let guideSections = [];
  try { guideSections = category.guide_sections ? JSON.parse(category.guide_sections) : []; } catch (e) { guideSections = []; }

  res.locals.waText = [
    'Hello Garg Industrial Mesh, I would like a quote for ' + category.name + '.',
    '', 'Size or specification —', 'Quantity —', 'Delivery PIN —', '',
    'Please confirm price, availability, GST and freight.'
  ].join('\n');
  const buyingGuide = buyingCopy[category.slug];
  const productTitle = buyingGuide?.title || category.name;
  const buyingIntro = buyingGuide?.intro || 'Compare available options and request a quote for your dimensions and quantity.';
  const categoryPath = '/products/' + category.slug;
  res.locals.path = categoryPath;
  const base = res.locals.site.url;
  const breadcrumbs = [...catalogTrail, { name: productTitle, href: categoryPath }];
  const extraLd = [catalogSchema('BreadcrumbList', base, breadcrumbs)];
  if (designs.length) {
    extraLd.push(catalogSchema('ItemList', base, designs.map(d => ({
      name: d.name, href: categoryPath + '/' + d.slug
    }))));
  }
  const activeCategory = db.prepare('SELECT name FROM categories WHERE slug = ? AND deleted = 0');
  const relatedCategories = (buyingGuide?.related || []).flatMap(slug => {
    const related = activeCategory.get(slug);
    return related ? [{ name: buyingCopy[slug]?.title || related.name, href: '/products/' + slug }] : [];
  });
  res.render('category', {
    productTitle, buyingIntro, buyingGuide, relatedCategories, breadcrumbs, extraLd,
    title: buyingGuide?.metaTitle || (buyingGuide ? `${productTitle} in Delhi NCR | GARG` : (category.meta_title || productTitle)),
    meta_description: buyingGuide?.metaDescription || (buyingGuide ? `${buyingIntro} Request a quote from Garg Industrial Mesh in Noida.` : (category.meta_description || buyingIntro)),
    meta_keywords: category.meta_keywords,
    category, designs, shape, guideSections, localProducts, priorityDeliveryCities, page: 'products'
  });
});

const perforatedFamilies = {
  'perforated-ms-gi-ss-al': 'MS, GI, stainless steel and aluminium',
  'perforated-copper': 'Copper',
  'perforated-brass': 'Brass'
};

function validPerforation(design) {
  return ['Round', 'Square', 'Hexagonal'].includes(design.hole_shape) &&
    [60, 90].includes(design.angle_deg) &&
    Number.isFinite(design.hole_mm) && design.hole_mm > 0 &&
    Number.isFinite(design.pitch_mm) && design.pitch_mm >= design.hole_mm;
}

function nearbySizes(entries, size, getSize) {
  const ordered = [...entries].sort((a, b) => getSize(a) - getSize(b));
  return [
    ordered.findLast(entry => getSize(entry) < size),
    ordered.find(entry => getSize(entry) > size)
  ].filter(Boolean);
}

function birdPanelSize(design) {
  const match = /^bird-panel-([1-9]\d?)x([1-9]\d?)$/.exec(design.slug);
  if (!match || design.name !== `Bird net panel ${match[1]}×${match[2]} ft`) return null;
  return { width: Number(match[1]), length: Number(match[2]) };
}

function catalogComparison(category, design) {
  const categoryPath = '/products/' + category.slug;
  if (Object.hasOwn(perforatedFamilies, category.slug) && validPerforation(design)) {
    const peers = db.prepare(`
      SELECT slug, name, hole_shape, hole_mm, pitch_mm, angle_deg, open_area_pct
      FROM designs WHERE deleted = 0 AND category_id = ? AND hole_shape = ? AND angle_deg = ?
      ORDER BY sort_order, slug
    `).all(category.id, design.hole_shape, design.angle_deg).filter(validPerforation);
    const alternatives = nearbySizes(peers, design.hole_mm, row => row.hole_mm);
    const exactPattern = db.prepare(`
      SELECT c.slug AS category_slug, d.slug
      FROM designs d JOIN categories c ON c.id = d.category_id
      WHERE c.slug IN (?, ?, ?) AND c.id != ? AND c.deleted = 0 AND d.deleted = 0
        AND d.slug = ? AND d.hole_shape = ? AND d.angle_deg = ? AND d.hole_mm = ? AND d.pitch_mm = ?
      ORDER BY c.sort_order, c.slug
    `).all(...Object.keys(perforatedFamilies), category.id, design.slug, design.hole_shape,
      design.angle_deg, design.hole_mm, design.pitch_mm);
    return {
      nearby: alternatives.map(row => {
        const dimensions = [`${row.hole_mm} mm opening`, `${row.pitch_mm} mm pitch`, `${row.angle_deg}° layout`];
        if (Number.isFinite(row.open_area_pct) && row.open_area_pct > 0 && row.open_area_pct <= 100) {
          dimensions.push(`${row.open_area_pct}% open area`);
        }
        return { name: row.name, href: categoryPath + '/' + row.slug, detail: dimensions.join(' · ') };
      }),
      materials: exactPattern.map(row => ({
        name: perforatedFamilies[row.category_slug],
        href: '/products/' + row.category_slug + '/' + row.slug
      }))
    };
  }

  if (category.slug === 'anti-bird-net') {
    const size = birdPanelSize(design);
    if (!size) return null;
    const rows = db.prepare('SELECT slug, name FROM designs WHERE deleted = 0 AND category_id = ?').all(category.id);
    const panels = rows.map(row => ({ ...row, size: birdPanelSize(row) }))
      .filter(row => row.size?.width === size.width);
    const nearby = nearbySizes(panels, size.length, row => row.size.length)
      .map(row => ({ name: row.name, href: categoryPath + '/' + row.slug }));
    const roll = rows.find(row => row.name.startsWith(`Bird net ${size.width} ft × `) && row.name.endsWith(' ft roll'));
    if (roll) nearby.push({ name: roll.name, href: categoryPath + '/' + roll.slug });
    return { area: size.width * size.length, nearby };
  }
  return null;
}

app.get('/products/:categorySlug/:designSlug', (req, res) => {
  const category = db.prepare(
    'SELECT * FROM categories WHERE slug = ? AND deleted = 0'
  ).get(req.params.categorySlug);
  if (!category) return res.status(404).render('404', { title: 'Category Not Found' });

  const design = db.prepare(
    'SELECT * FROM designs WHERE category_id = ? AND slug = ? AND deleted = 0'
  ).get(category.id, req.params.designSlug);
  if (!design) {
    const retired = db.prepare(
      'SELECT id FROM designs WHERE category_id = ? AND slug = ? AND deleted = 1'
    ).get(category.id, req.params.designSlug);
    if (retired) return res.redirect(301, '/products/' + category.slug);
    return res.status(404).render('404', { title: 'Design Not Found' });
  }

  const materials = db.prepare(
    'SELECT * FROM design_materials WHERE design_id = ? AND deleted = 0 ORDER BY sort_order ASC, name ASC'
  ).all(design.id);

  const selected = materials.find(m => m.slug === req.query.material) || materials[0] || null;
  const chainColours = ['green', 'blue', 'grey'];
  const chainColour = category.slug === 'chain-link-mesh' && selected && selected.slug === 'pvc-coated'
    ? (chainColours.includes(req.query.color) ? req.query.color : 'green') : null;
  const birdDuty = category.slug === 'bird-spikes' && design.slug === 'polycarbonate-bird-spikes' && ['medium', 'heavy'].includes(req.query.duty)
    ? req.query.duty : null;

  let images = db.prepare(
    'SELECT * FROM design_images WHERE design_id = ? ORDER BY is_cover DESC, sort_order ASC, id ASC'
  ).all(design.id);
  images = existingImages(images);

  // Same design gallery for every material — do not swap photos when material changes.
  // Drop duplicate / identical-content files (same pattern under different names).
  const displayImages = dedupeImageRows(images);
  const patternPreview = category.slug === 'laser-cut-panels' && !displayImages.length
    ? laserPatternPreviews.get(design.slug) : null;
  const formedPreview = category.slug === 'laser-cut-panels' && !displayImages.length
    ? formedPanelPreviews.get(design.slug) : null;

  const label = selected ? `${design.name} — ${selected.name}${chainColour ? ' — ' + chainColour : ''}${birdDuty ? ' — ' + birdDuty + ' duty' : ''}` : design.name;
  const tech = buildDesignTech(design, category);
  const materialInfo = selected ? (materialBySlug(selected.slug, category.slug) || selected) : null;
  const faqs = faqsForDesign(design);
  let guideSections = [];
  try { guideSections = category.guide_sections ? JSON.parse(category.guide_sections) : []; } catch (e) { guideSections = []; }
  if (
    (category.slug === 'perforated-sheets' || String(category.slug).startsWith('perforated-')) &&
    (!guideSections || !guideSections.length)
  ) {
    guideSections = GUIDE_SECTIONS;
  }

  res.locals.waText = `Hi Garg Industrial Mesh, I'm interested in ${label}. Please share price & availability.`;
  const buyingGuide = buyingCopy[category.slug];
  const productTitle = buyingGuide?.title || category.name;
  const designSummary = [design.short_desc, materials.length ? 'Options: ' + materials.map(material => material.name).join(', ') : ''].filter(Boolean).join('. ');
  const categoryPath = '/products/' + category.slug;
  const canonicalPath = categoryPath + '/' + design.slug;
  const redirectQuery = new URLSearchParams();
  if (selected) redirectQuery.set('material', selected.slug);
  if (chainColour) redirectQuery.set('color', chainColour);
  if (birdDuty) redirectQuery.set('duty', birdDuty);
  redirectQuery.set('sent', '1');
  const quoteRedirect = canonicalPath + '?' + redirectQuery + '#product-quote';
  res.locals.path = canonicalPath;
  const base = res.locals.site.url;
  const breadcrumbs = [...catalogTrail, { name: productTitle, href: categoryPath }, { name: design.name, href: canonicalPath }];
  const extraLd = [catalogSchema('BreadcrumbList', base, breadcrumbs)];
  const description = design.meta_description || designSummary || design.name;
  if (category.slug !== 'laser-cut-panels') {
    extraLd.push({
      '@context': 'https://schema.org', '@type': 'Product',
      name: design.name, description, url: base + canonicalPath
    });
  }
  const packageOptions = buyingGuide?.quoteFields?.find(field => field.name === 'fence_package')?.options;
  const selectedFencePackage = packageOptions?.includes(req.query.package) ? req.query.package : '';
  res.render('design', {
    selectedFencePackage,
    designSummary, buyingGuide, breadcrumbs, extraLd, quoteLabel: label, quoteRedirect,
    pinError: req.query.pin_error === '1',
    title: design.meta_title || `${design.name} | ${productTitle} in Noida`,
    meta_description: description,
    meta_keywords: design.meta_keywords,
    category, design, materials, selected, images: displayImages, patternPreview, formedPreview, chainColour, birdDuty,
    tech, materialInfo, guideSections, faqs,
    comparison: catalogComparison(category, design),
    concertinaProject: category.slug === 'barbed-wire' && ['concertina-1-5', 'concertina-2-5'].includes(design.slug),
    page: 'product', sent: req.query.sent === '1'
  });
});

app.get('/areas', (req, res) => {
  const cities = Object.keys(cityCatalog);
  res.render('areas', {
    title: 'Areas We Serve — Noida, Greater Noida, Delhi NCR | Garg Industrial Mesh',
    cities,
    localityGroups: groupedByCity(),
    page: 'areas'
  });
});

app.get('/areas/:city/:product', (req, res) => {
  const city = Object.hasOwn(localCities, req.params.city) ? localCities[req.params.city] : null;
  const product = Object.hasOwn(localProducts, req.params.product) ? localProducts[req.params.product] : null;
  if (!city || !product || (product.cities && !product.cities.includes(req.params.city))) return res.status(404).render('404', { title: 'Page Not Found' });
  const category = db.prepare('SELECT * FROM categories WHERE slug = ? AND deleted = 0').get(product.category);
  if (!category) return res.status(404).render('404', { title: 'Category Not Found' });
  const designs = attachDesignCovers(db.prepare('SELECT * FROM designs WHERE category_id = ? AND deleted = 0 ORDER BY sort_order, name').all(category.id));
  const materials = db.prepare('SELECT name FROM design_materials WHERE design_id = ? AND deleted = 0 ORDER BY sort_order, name');
  designs.forEach((design) => { design.materials = materials.all(design.id); });
  const localPath = `/areas/${req.params.city}/${req.params.product}`;
  const base = res.locals.site.url;
  const localities = city.localities.map(findSector).filter(Boolean);
  const guide = product.guide ? findBlogPost(product.guide) : null;
  const extraLd = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: base + '/' },
    { '@type': 'ListItem', position: 2, name: 'Areas served', item: base + '/areas' },
    { '@type': 'ListItem', position: 3, name: city.name, item: base + '/areas/' + req.params.city },
    { '@type': 'ListItem', position: 4, name: product.name, item: base + localPath }
  ] }];
  res.locals.waText = `Hi Garg Industrial Mesh, I need ${product.name} in ${city.name}. Please share a quote.`;
  res.render('local-product', {
    title: `${product.name} Supplier in ${city.label} | Garg Industrial Mesh`,
    meta_description: `${product.name} for ${city.label}. Compare catalogue options and request a quote with delivery from Sector 9, Noida.`,
    city, citySlug: req.params.city, product, productSlug: req.params.product,
    category, designs, localPath, localities, guide, extraLd,
    noindex: !product.indexable || !designs.length, sent: req.query.sent === '1', pinError: req.query.pin_error === '1', page: 'area'
  });
});

app.get('/areas/:city', (req, res) => {
  const cityData = findCity(req.params.city.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())) ||
    (function () {
      const map = { 'noida':'Noida','greater-noida':'Greater Noida','delhi':'Delhi','ghaziabad':'Ghaziabad','faridabad':'Faridabad','gurugram':'Gurugram' };
      const name = map[req.params.city];
      return name ? findCity(name) : null;
    })();
  if (!cityData) return res.status(404).render('404', { title: 'Area Not Found' });
  const isGurugram = cityData.slug === 'gurugram';
  const allCategories = enrichCategories(db.prepare(
    'SELECT * FROM categories WHERE deleted = 0 ORDER BY sort_order ASC, name ASC'
  ).all());
  let categories = allCategories;
  let categoryGroups = [];
  let selectedGroup = 'all';
  let selectedGroupLabel = '';
  if (isGurugram) {
    allCategories.forEach((c) => {
      c.group = categoryGroup(c.slug);
      c.group_label = GROUP_LABELS[c.group] || c.group;
    });
    categoryGroups = Object.keys(GROUP_LABELS)
      .map((key) => ({
        key,
        label: GROUP_LABELS[key] || key,
        count: allCategories.filter((c) => c.group === key).length
      }))
      .filter((g) => g.count > 0);
    const requestedGroup = String(req.query.group || '').trim().toLowerCase();
    const matchedGroup = categoryGroups.find((g) => g.key === requestedGroup);
    if (matchedGroup) {
      selectedGroup = matchedGroup.key;
      selectedGroupLabel = matchedGroup.label;
      categories = allCategories.filter((c) => c.group === selectedGroup);
    }
  }
  const featuredByCity = {
    noida: ['perforated-ms-gi-ss-al', 'ss-welded-mesh', 'laser-cut-panels'],
    'greater-noida': ['3d-fence', 'chain-link-mesh', 'construction-net'],
    delhi: ['perforated-ms-gi-ss-al', 'laser-cut-panels', 'door-machhar-jali'],
    gurugram: ['3d-fence', 'chain-link-mesh', 'anti-bird-net'],
    ghaziabad: ['ss-welded-mesh', 'expanded-mesh', 'fine-mesh'],
    faridabad: ['expanded-mesh', 'ss-welded-mesh', 'perforated-ms-gi-ss-al']
  };
  const featuredSlugs = featuredByCity[cityData.slug] || [];
  categories = [
    ...featuredSlugs.flatMap(slug => categories.filter(category => category.slug === slug)),
    ...categories.filter(category => !featuredSlugs.includes(category.slug))
  ];
  const localities = localitiesByCity(cityData.slug);
  const city = cityData.slug === 'greater-noida' ? 'Greater Noida' : (cityData.slug.charAt(0).toUpperCase()+cityData.slug.slice(1));
  const breadcrumb = {
    "@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
      {"@type":"ListItem","position":1,"name":"Home","item":res.locals.site.url},
      {"@type":"ListItem","position":2,"name":"Areas We Serve","item":res.locals.site.url+"/areas"},
      {"@type":"ListItem","position":3,"name":city,"item":res.locals.site.url+"/areas/"+cityData.slug}
    ]
  };
  const localBusiness = {
    "@context":"https://schema.org","@type":"HardwareStore",
    "name":"GARG INDUSTRIAL MESH","telephone":"+91"+res.locals.site.phone,
    "address":{"@type":"PostalAddress","streetAddress":"G-25, G Block, Sector 9","addressLocality":"Noida","addressRegion":"Uttar Pradesh","postalCode":"201301","addressCountry":"IN"},
    "url":res.locals.site.url,"areaServed":city,
    "openingHours":"Mo-Sa 09:30-19:30","priceRange":"₹₹"
  };
  const deliveryCity = priorityDeliveryCities.find(area => area.slug === cityData.slug);
  const searchCity = deliveryCity?.name || city;
  const areaHeading = `Wire Mesh, Perforated Sheets & Fencing Supplier in ${searchCity}`;
  const faqLd = cityData.faq.length ? {"@context":"https://schema.org","@type":"FAQPage","mainEntity":cityData.faq.map(f=>({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))} : null;
  const extraLd = faqLd ? [breadcrumb, localBusiness, faqLd] : [breadcrumb, localBusiness];
  res.locals.waText = `Hi Garg Industrial Mesh, I need wire mesh in ${city}. Please share price & availability.`;
  res.render('area', {
    title: `${areaHeading} | GARG`,
    meta_description: deliveryCity?.description || `Browse wire mesh, perforated sheets, fencing and netting for delivery to ${city}. Request a quote from Garg Industrial Mesh in Sector 9, Noida.`,
    city, cityData, areaHeading, categories, allCategoriesCount: allCategories.length,
    categoryGroups, selectedGroup, selectedGroupLabel,
    localities, extraLd, localProducts, localCities, page: 'area',
    sent: req.query.sent === '1',
    pinError: req.query.pin_error === '1'
  });
});

app.get('/sectors/:slug', (req, res) => {
  const sector = findSector(req.params.slug);
  if (!sector) return res.status(404).render('404', { title: 'Locality Not Found' });
  const categories = enrichCategories(db.prepare(
    'SELECT * FROM categories WHERE deleted = 0 ORDER BY sort_order ASC, name ASC'
  ).all());
  const featured = sector.featuredCategorySlugs?.flatMap(slug => categories.filter(category => category.slug === slug)) || [];
  const related = relatedLocalities(sector);
  const locName = sector.locality || sector.sector;
  const breadcrumb = {
    "@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
      {"@type":"ListItem","position":1,"name":"Home","item":res.locals.site.url},
      {"@type":"ListItem","position":2,"name":"Areas We Serve","item":res.locals.site.url+"/areas"},
      {"@type":"ListItem","position":3,"name":sector.city,"item":res.locals.site.url+"/areas/"+sector.citySlug},
      {"@type":"ListItem","position":4,"name":locName,"item":res.locals.site.url+"/sectors/"+sector.slug}
    ]
  };
  const localBusiness = {
    "@context":"https://schema.org","@type":"HardwareStore",
    "name":"GARG INDUSTRIAL MESH","telephone":"+91"+res.locals.site.phone,
    "address":{"@type":"PostalAddress","streetAddress":"G-25, G Block, Sector 9","addressLocality":"Noida","addressRegion":"Uttar Pradesh","postalCode":"201301","addressCountry":"IN"},
    "url":res.locals.site.url,
    "areaServed":[locName, sector.city, "Delhi NCR"],
    "openingHours":"Mo-Sa 09:30-19:30","priceRange":"₹₹"
  };
  const faqLd = sector.faq && sector.faq.length ? {"@context":"https://schema.org","@type":"FAQPage","mainEntity":sector.faq.map(f=>({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))} : null;
  const extraLd = faqLd ? [breadcrumb, localBusiness, faqLd] : [breadcrumb, localBusiness];
  const metaDesc = sector.meta_description || `Wire mesh, perforated sheet, welded mesh & fencing supplier in ${locName}, ${sector.city}. Garg Industrial Mesh delivers across ${locName}. Get a quote.`;
  res.locals.waText = `Hi Garg Industrial Mesh, I need wire mesh in ${locName}, ${sector.city}. Please share price & availability.`;
  if (featured.length) {
    res.locals.waText = [
      'Hello Garg Industrial Mesh, I need a delivery quote for ' + locName + ', ' + sector.city + '.',
      '', 'Product and specifications —', 'Quantity and unit —', 'Delivery PIN —',
      'Plot or receiving details —', '', 'Please confirm price, availability and freight.'
    ].join('\n');
  }
  res.render('sector', {
    title: sector.title + ' | Garg Industrial Mesh',
    meta_description: metaDesc.length > 155 ? metaDesc.slice(0, 152) + '…' : metaDesc,
    sector, categories: featured.length ? featured : categories, related, extraLd, page: 'sector',
    sent: req.query.sent === '1', pinError: req.query.pin_error === '1'
  });
});

app.get('/about', (req, res) => {
  res.render('about', {
    title: 'About Us | Wire Mesh Supplier in Noida | Garg Industrial Mesh',
    page: 'about',
    sent: req.query.sent === '1'
  });
});

app.get('/projects', (req, res) => {
  res.render('projects', {
    title: 'Completed Projects | Garg Industrial Mesh',
    meta_description: 'See completed supply projects for corrugated perforated sheets, 3D welded fencing, chain link mesh and concertina coil.',
    page: 'projects'
  });
});

app.get('/privacy', (req, res) => {
  res.render('privacy', {
    title: 'Privacy Policy | Garg Industrial Mesh',
    page: 'privacy'
  });
});

app.get('/contact', (req, res) => {
  const contactLd = {
    "@context":"https://schema.org","@type":"ContactPage",
    "name":"Contact Garg Industrial Mesh",
    "description":"Contact Garg Industrial Mesh — wire mesh & perforated sheet supplier in Noida. Call 9910238277 or WhatsApp for a quote.",
    "url":res.locals.site.url+"/contact",
    "mainEntity":{
      "@type":"LocalBusiness",
      "name":"GARG INDUSTRIAL MESH",
      "telephone":"+91"+res.locals.site.phone,
      "email":"info@gargindustrialmesh.com",
      "address":{"@type":"PostalAddress","streetAddress":"G-25, G Block, Sector 9","addressLocality":"Noida","addressRegion":"Uttar Pradesh","postalCode":"201301","addressCountry":"IN"},
      "openingHours":"Mo-Sa 09:30-19:30",
      "url":res.locals.site.url
    }
  };
  res.render('contact', { title: 'Contact Us — Garg Industrial Mesh, Noida', page: 'contact', extraLd: [contactLd], sent: req.query.sent === '1' });
});

function parseBlogPage(rawPage, totalPages) {
  const maxPage = Math.max(1, totalPages || 1);
  if (typeof rawPage !== 'string') return 1;
  const trimmed = rawPage.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return 1;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1) return 1;
  return Math.min(parsed, maxPage);
}

app.get('/blog', (req, res) => {
  const perPage = 9;
  const all = listPosts({ includeDeleted: false });
  const total = all.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = parseBlogPage(req.query.page, totalPages);
  const canonicalPath = currentPage > 1 ? `/blog?page=${currentPage}` : '/blog';
  const pagePosts = all.slice((currentPage - 1) * perPage, currentPage * perPage);
  const guides = currentPage === 1 ? guideGroups.map(group => ({
    title: group.title,
    posts: group.slugs.map(slug => all.find(post => post.slug === slug)).filter(Boolean)
  })).filter(group => group.posts.length) : [];
  res.locals.path = canonicalPath;
  res.render('blog', {
    title: 'Blog — Mesh Guides & Tips | Garg Industrial Mesh',
    posts: pagePosts,
    guides,
    currentPage,
    totalPages,
    total,
    page: 'blog'
  });
});

app.get('/blog/:slug', (req, res) => {
  const post = findBlogPost(req.params.slug);
  if (!post) return res.status(404).render('404', { title: 'Blog Post Not Found' });
  const profile = profiles[post.slug];
  const all = listPosts({ includeDeleted: false });
  const related = profile
    ? profile.related.map(slug => all.find(candidate => candidate.slug === slug)).filter(Boolean)
    : all.filter(candidate => candidate.slug !== post.slug).slice(0, 3);
  const { renderBody } = require('./blog-render');
  const body = post.body || [];
  const firstLine = body.findIndex(line => line.trim());
  const bodyHtml = renderBody(firstLine !== -1 && body[firstLine].trim() === post.excerpt?.trim()
    ? body.slice(firstLine + 1)
    : body);
  const breadcrumb = {
    "@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
      {"@type":"ListItem","position":1,"name":"Home","item":res.locals.site.url},
      {"@type":"ListItem","position":2,"name":"Blog","item":res.locals.site.url+"/blog"},
      {"@type":"ListItem","position":3,"name":post.title,"item":res.locals.site.url+"/blog/"+post.slug}
    ]
  };
  const articleLd = {
    "@context":"https://schema.org","@type":"Article",
    "headline":post.title,"description":post.excerpt,
    "url":res.locals.site.url+"/blog/"+post.slug,
    "author":{"@type":"Organization","name":post.author || "Garg Industrial Mesh Team"},
    "publisher":{"@type":"Organization","name":"GARG INDUSTRIAL MESH","logo":{"@type":"ImageObject","url":res.locals.site.url+"/logo.png"}}
  };
  const faqLd = (post.faq && post.faq.length) ? {"@context":"https://schema.org","@type":"FAQPage","mainEntity":post.faq.map(f=>({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))} : null;
  const extraLd = faqLd ? [breadcrumb, articleLd, faqLd] : [breadcrumb, articleLd];
  res.locals.waText = `Hi Garg Industrial Mesh, I just read your article "${post.title}" and would like a quote.`;
  if (profile) res.locals.waText += '\n\n' + profile.fields.map(field => field + ': ').join('\n');
  res.render('post', {
    title: post.title + ' | Garg Industrial Mesh Blog',
    meta_description: post.meta_description,
    meta_keywords: post.meta_keywords,
    post, related, bodyHtml, profile,
    extraLd, page: 'post'
  });
});

function buildEnquiryPinErrorRedirect(redirectTo) {
  const base = safeRedirectPath(redirectTo, '/contact?sent=1');
  const hashIdx = base.indexOf('#');
  const pathAndQuery = hashIdx >= 0 ? base.slice(0, hashIdx) : base;
  const qIdx = pathAndQuery.indexOf('?');
  const pathname = qIdx >= 0 ? pathAndQuery.slice(0, qIdx) : pathAndQuery;
  const params = new URLSearchParams(qIdx >= 0 ? pathAndQuery.slice(qIdx + 1) : '');
  params.delete('sent');
  params.set('pin_error', '1');
  const hash = pathname === '/areas/gurugram' ? '#area-quote-form' : (hashIdx >= 0 ? base.slice(hashIdx) : '');
  return safeRedirectPath(`${pathname}?${params.toString()}${hash}`, '/contact?pin_error=1');
}

// Enquiry submission (public) — honeypot + CSRF + rate limit + safe redirect
app.post('/enquiry', enquiryLimiter, (req, res) => {
  const redirectTo = safeRedirectPath(req.body && req.body.redirect, '/contact?sent=1');

  // Soft CSRF first (never redirect to attacker-controlled URL before checks)
  const token = (req.body && req.body._csrf) || '';
  if (!token || !req.session.csrfToken || token !== req.session.csrfToken) {
    return res.status(403).send('Session expired. Please go back, refresh the page, and try again.');
  }

  // Honeypot: bots fill hidden "company_website"; humans never see it
  if ((req.body.company_website || '').trim()) {
    return res.redirect(redirectTo);
  }

  const name = String(req.body.name || '').trim().slice(0, 120);
  const phone = String(req.body.phone || '').trim().slice(0, 40);
  const email = String(req.body.email || '').trim().slice(0, 120);
  const product = String(req.body.product || '').trim().slice(0, 200);
  const rawPincode = req.body.pincode;
  const pincode = typeof rawPincode === 'string'
    ? rawPincode.trim()
    : (rawPincode === undefined || rawPincode === null ? '' : String(rawPincode).trim());
  const details = typeof req.body.specifications === 'string' ? req.body.specifications.trim().slice(0, 1000) : '';
  const quantity = typeof req.body.quantity === 'string' ? req.body.quantity.trim().slice(0, 120) : '';
  const fenceDetails = buyingCopy['3d-fence'].quoteFields.flatMap(({ name, label, options }) => {
    const value = typeof req.body[name] === 'string' ? req.body[name].trim().slice(0, 120) : '';
    return value && (!options || options.includes(value)) ? [label + ': ' + value] : [];
  });
  const completeFenceKit = buyingCopy['3d-fence'].quoteFields.find(field => field.name === 'fence_package').options[1];
  const includeConcertinaBracket = req.body.fence_package === completeFenceKit && req.body.fence_concertina_bracket === 'Yes';
  const message = [
    ...fenceDetails,
    includeConcertinaBracket && 'Concertina mounting bracket: Yes',
    details && 'Specifications: ' + details,
    quantity && 'Quantity: ' + quantity,
    String(req.body.message || '').trim().slice(0, 2000)
  ].filter(Boolean).join('\n');
  if (pincode && !/^[0-9]{6}$/.test(pincode)) {
    return res.redirect(buildEnquiryPinErrorRedirect(redirectTo));
  }
  if (!name || !phone) {
    return res.redirect(redirectTo);
  }
  const pinLine = pincode ? `Delivery PIN: ${pincode}` : '';
  const baseMax = pinLine ? (2000 - pinLine.length - (message ? 1 : 0)) : 2000;
  const trimmedMessage = message.slice(0, baseMax);
  const storedMessage = pinLine
    ? (trimmedMessage ? `${trimmedMessage}\n${pinLine}` : pinLine)
    : trimmedMessage;
  db.prepare('INSERT INTO enquiries (name, phone, email, product, message) VALUES (?,?,?,?,?)')
    .run(name, phone, email, product, storedMessage);
  res.redirect(redirectTo);
});

// sitemap.xml
app.get('/sitemap.xml', (req, res) => {
  res.set('Content-Type', 'application/xml');
  const base = res.locals.site.url;
  const categories = db.prepare('SELECT slug FROM categories WHERE deleted = 0').all();
  const designs = db.prepare(`
    SELECT d.slug AS design_slug, c.slug AS category_slug
    FROM designs d JOIN categories c ON c.id = d.category_id
    WHERE d.deleted = 0 AND c.deleted = 0
  `).all();
  const categoriesWithDesigns = new Set(designs.map(d => d.category_slug));
  const localProductPaths = Object.entries(localProducts).flatMap(([slug, product]) => {
    if (!product.indexable || !categoriesWithDesigns.has(product.category)) return [];
    return Object.keys(localCities)
      .filter(city => !product.cities || product.cities.includes(city))
      .map(city => '/areas/' + city + '/' + slug);
  });
  const citySlugs = Object.values(cityCatalog).map((c) => c.slug);
  const sectorSlugs = sectorList.map(s => s.slug);
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  const staticPages = ['', '/products', '/areas', '/about', '/projects', '/contact', '/privacy', '/blog', ...localProductPaths];
  staticPages.forEach(p => {
    xml += `  <url><loc>${esc(base + p)}</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
  });
  try {
    listPosts({ includeDeleted: false }).forEach(p => {
      xml += `  <url><loc>${esc(base + '/blog/' + p.slug)}</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>\n`;
    });
  } catch (e) {}
  categories.forEach(c => {
    xml += `  <url><loc>${esc(base + '/products/' + c.slug)}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
  });
  designs.forEach(d => {
    xml += `  <url><loc>${esc(base + '/products/' + d.category_slug + '/' + d.design_slug)}</loc><changefreq>weekly</changefreq><priority>0.85</priority></url>\n`;
  });
  citySlugs.forEach(c => {
    xml += `  <url><loc>${esc(base + '/areas/' + c)}</loc><changefreq>monthly</changefreq><priority>0.7</priority></url>\n`;
  });
  sectorSlugs.forEach(s => {
    xml += `  <url><loc>${esc(base + '/sectors/' + s)}</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>\n`;
  });
  xml += '</urlset>';
  res.send(xml);
});

app.get('/robots.txt', (req, res) => {
  res.set('Content-Type', 'text/plain');
  res.send('User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ' + res.locals.site.url + '/sitemap.xml\n');
});

module.exports = {
  app, upload, db, requireAuth, PORT, loginLimiter, checkCsrf, checkCsrfCleanupUploads,
  validateUploadedImages, existingImages, safeUploadPath, safeRedirectPath
};

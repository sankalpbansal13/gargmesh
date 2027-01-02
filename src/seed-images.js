/**
 * Copy perforated pattern images from PERFORATED SHEET/ into public/uploads
 * and link them to designs (material-tagged). Idempotent.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');
const { designSlug } = require('./seed-data');

const root = path.join(__dirname, '..');
const uploadsDir = path.join(root, 'public', 'uploads');
const copperDir = path.join(root, 'PERFORATED SHEET', 'copper perforated sheets', 'images', 'copper');
const brassDir = path.join(root, 'PERFORATED SHEET', 'garg-brass-perforated-sheet-buying-guide', 'images', 'brass');
const msDir = path.join(root, 'PERFORATED SHEET', 'ms ss gi perforated sheet', 'images');

/** design n → source filenames in each material folder */
const COPPER_BRASS = {
  1: '01_R2_P3.5_60deg_OA29.6.png',
  2: '02_R3_P5_60deg_OA32.7.png',
  3: '03_R4_P5.5_60deg_OA48.0.png',
  4: '04_R5_P8_60deg_OA35.4.png',
  5: '05_R6_P9_60deg_OA40.3.png',
  6: '06_R8_P11_60deg_OA48.0.png',
  7: '07_R10_P14_60deg_OA46.3.png',
  8: '08_R12_P16_60deg_OA51.0.png',
  9: '09_R15_P21_60deg_OA46.3.png',
  10: '10_R20_P28_60deg_OA46.3.png',
  11: '11_R25_P30_60deg_OA63.0.png',
  12: '12_R30_P40_60deg_OA51.0.png',
  13: '13_R3_P8_90deg_OA11.0.png',
  14: '14_R4_P9.5_90deg_OA13.9.png',
  15: '15_R5_P14_90deg_OA10.0.png',
  16: '16_R8_P16_90deg_OA19.6.png',
  17: '17_R10_P20_90deg_OA19.6.png',
  18: '18_R12_P26_90deg_OA16.7.png',
  19: '19_SQ4_P6_90deg_OA44.4.png',
  20: '20_SQ5_P7_90deg_OA51.0.png',
  21: '21_SQ6_P8_90deg_OA56.3.png',
  22: '22_SQ8_P11_90deg_OA52.9.png',
  23: '23_SQ10_P13_90deg_OA59.2.png',
  24: '24_SQ15_P21_90deg_OA51.0.png',
  25: '25_Hex6_P8_60deg_OA56.3.png',
  26: '26_Hex7_P10_60deg_OA49.0.png',
  27: '27_Hex8_P10_60deg_OA64.0.png',
  28: '28_Hex10_P12.5_60deg_OA64.0.png',
  29: '29_Hex12_P14_60deg_OA73.5.png'
};

const MS_FILES = {
  1: 'MS_SS_GI_ALU_Perforated_Sheet_H2_P3.5_OA29.6_Round_60.png',
  2: 'MS_SS_GI_ALU_Perforated_Sheet_H3_P5_OA32.6_Round_60.png',
  3: 'MS_SS_GI_ALU_Perforated_Sheet_H4_P5.5_OA48.0_Round_60.png',
  4: 'MS_SS_GI_ALU_Perforated_Sheet_H5_P8_OA35.4_Round_60.png',
  5: 'MS_SS_GI_ALU_Perforated_Sheet_H6_P9_OA40.3_Round_60.png',
  6: 'MS_SS_GI_ALU_Perforated_Sheet_H8_P11_OA48.0_Round_60.png',
  7: 'MS_SS_GI_ALU_Perforated_Sheet_H10_P14_OA46.3_Round_60.png',
  8: 'MS_SS_GI_ALU_Perforated_Sheet_H12_P16_OA51.0_Round_60.png',
  9: 'MS_SS_GI_ALU_Perforated_Sheet_H15_P21_OA46.3_Round_60.png',
  10: 'MS_SS_GI_ALU_Perforated_Sheet_H20_P28_OA46.3_Round_60.png',
  11: 'MS_SS_GI_ALU_Perforated_Sheet_H25_P30_OA63.0_Round_60.png',
  12: 'MS_SS_GI_ALU_Perforated_Sheet_H30_P40_OA51.0_Round_60.png',
  13: 'MS_SS_GI_ALU_Perforated_Sheet_H3_P8_OA11.0_Round_90.png',
  14: 'MS_SS_GI_ALU_Perforated_Sheet_H4_P9.5_OA13.9_Round_90.png',
  15: 'MS_SS_GI_ALU_Perforated_Sheet_H5_P14_OA10.0_Round_90.png',
  16: 'MS_SS_GI_ALU_Perforated_Sheet_H8_P16_OA19.6_Round_90.png',
  17: 'MS_SS_GI_ALU_Perforated_Sheet_H10_P20_OA19.6_Round_90.png',
  18: 'MS_SS_GI_ALU_Perforated_Sheet_H12_P26_OA16.7_Round_90.png',
  19: 'MS_SS_GI_ALU_Perforated_Sheet_H4_P6_OA44.4_Square_90.png',
  20: 'MS_SS_GI_ALU_Perforated_Sheet_H5_P7_OA51.0_Square_90.png',
  21: 'MS_SS_GI_ALU_Perforated_Sheet_H6_P8_OA56.2_Square_90.png',
  22: 'MS_SS_GI_ALU_Perforated_Sheet_H8_P11_OA52.9_Square_90.png',
  23: 'MS_SS_GI_ALU_Perforated_Sheet_H10_P13_OA59.2_Square_90.png',
  24: 'MS_SS_GI_ALU_Perforated_Sheet_H15_P21_OA51.0_Square_90.png',
  25: 'MS_SS_GI_ALU_Perforated_Sheet_H6_P8_OA56.3_Hex_60.png',
  26: 'MS_SS_GI_ALU_Perforated_Sheet_H7_P10_OA49.0_Hex_60.png',
  27: 'MS_SS_GI_ALU_Perforated_Sheet_H8_P10_OA64.0_Hex_60.png',
  28: 'MS_SS_GI_ALU_Perforated_Sheet_H10_P12.5_OA64.0_Hex_60.png',
  29: 'MS_SS_GI_ALU_Perforated_Sheet_H12_P14_OA73.5_Hex_60.png'
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function copyIfNeeded(src, destName, force) {
  const dest = path.join(uploadsDir, destName);
  if (!fs.existsSync(src)) return null;
  const shouldForce = force || /^(1|true|yes)$/i.test(String(process.env.FORCE_STUDIO_COPY || ''));
  if (!fs.existsSync(dest) || shouldForce) {
    fs.copyFileSync(src, dest);
  }
  return destName;
}

function fileMd5(absPath) {
  try {
    if (!absPath || !fs.existsSync(absPath)) return null;
    return crypto.createHash('md5').update(fs.readFileSync(absPath)).digest('hex');
  } catch (e) {
    return null;
  }
}

function ensureDesignImages() {
  ensureDir(uploadsDir);
  const getDesignsBySlug = db.prepare(
    `SELECT d.id, d.name, d.slug, c.slug AS category_slug FROM designs d
     JOIN categories c ON c.id = d.category_id
     WHERE c.deleted = 0 AND d.deleted = 0 AND d.slug = ?
       AND (c.slug = 'perforated-sheets' OR c.slug LIKE 'perforated-%')`
  );
  const hasFile = db.prepare(
    'SELECT id FROM design_images WHERE design_id = ? AND filename = ?'
  );
  const hasCover = db.prepare(
    'SELECT COUNT(*) AS c FROM design_images WHERE design_id = ? AND is_cover = 1'
  );
  const insert = db.prepare(
    `INSERT INTO design_images
     (design_id, filename, caption, alt_text, sort_order, is_cover, width, height, material_slug)
     VALUES (?,?,?,?,?,?,?,?,?)`
  );
  const setCover = db.prepare(
    'UPDATE design_images SET is_cover = 1 WHERE design_id = ? AND filename = ?'
  );
  const clearCover = db.prepare('UPDATE design_images SET is_cover = 0 WHERE design_id = ?');

  let linked = 0;
  let copied = 0;

  const matsForCategory = (catSlug) => {
    if (catSlug === 'perforated-copper') return ['copper'];
    if (catSlug === 'perforated-brass') return ['brass'];
    if (catSlug === 'perforated-ms-gi-ss-al' || catSlug === 'perforated-sheets') {
      return ['mild-steel', 'gi', 'stainless-steel', 'aluminium'];
    }
    return ['mild-steel', 'gi', 'stainless-steel', 'aluminium', 'copper', 'brass'];
  };

  const tx = db.transaction(() => {
    for (let n = 1; n <= 29; n++) {
      const slug = designSlug(n);
      const designs = getDesignsBySlug.all(slug);
      if (!designs.length) continue;

      // Copy source files once per pattern
      const fileJobs = {
        copper: { src: path.join(copperDir, COPPER_BRASS[n]), dest: `perf-${String(n).padStart(2, '0')}-copper.png` },
        brass: { src: path.join(brassDir, COPPER_BRASS[n]), dest: `perf-${String(n).padStart(2, '0')}-brass.png` },
        'mild-steel': { src: path.join(msDir, MS_FILES[n]), dest: `perf-${String(n).padStart(2, '0')}-ms.png` }
      };
      for (const job of Object.values(fileJobs)) {
        const before = fs.existsSync(path.join(uploadsDir, job.dest));
        const filename = copyIfNeeded(job.src, job.dest);
        if (filename && !before) copied++;
      }

      for (const design of designs) {
        const allowed = matsForCategory(design.category_slug);
        // One cover image per perforated design — same hole pattern in different
        // metals should not create a multi-image blinker on cards/step 3.
        const coverMat = allowed.includes('mild-steel')
          ? 'mild-steel'
          : allowed.includes('copper')
            ? 'copper'
            : allowed.includes('brass')
              ? 'brass'
              : allowed[0];
        let coverName;
        if (coverMat === 'copper') coverName = fileJobs.copper.dest;
        else if (coverMat === 'brass') coverName = fileJobs.brass.dest;
        else coverName = fileJobs['mild-steel'].dest;

        // One image only — wipe material variants of the same hole pattern
        db.prepare('DELETE FROM design_images WHERE design_id = ?').run(design.id);
        if (fs.existsSync(path.join(uploadsDir, coverName))) {
          const alt = `${design.name} — perforated sheet — Garg Industrial Mesh`;
          insert.run(design.id, coverName, '', alt, 1, 1, null, null, coverMat);
          linked++;
        }
      }
    }
  });

  tx();

  // Extra sheet types from source/ (non-perforated hubs) — gallery / fallback
  const extra = ensureSourceCategoryImages();
  copied += extra.copied;
  linked += extra.linked;

  // Studio product covers (preferred for design cards)
  const studio = ensureStudioImages();
  copied += studio.copied;
  linked += studio.linked;

  // These three categories keep only their own photos. Nothing is shared across them.
  const owned = ensureExclusiveProductPhotos();
  copied += owned.copied;
  linked += owned.linked;

  if (copied || linked) {
    console.log(`Seed images: copied ${copied} file(s), linked ${linked} design image row(s).`);
  }
  return { copied, linked };
}

/**
 * Categories that get a curated studio gallery. Source-folder dumps must not
 * stack on top — that created near-identical multi-image blinkers.
 */
const STUDIO_OWNED_CATS = new Set([
  'ss-welded-mesh',
  'expanded-mesh',
  'chain-link-mesh',
  'door-machhar-jali',
  'pvc-plastic-jali',
  'bird-spikes',
  'monkey-spikes',
  'anti-bird-net'
]);

/**
 * Copy AI studio covers from assets/studio into uploads and set as design covers.
 * Each studio-owned category replaces its gallery (no leftover source duplicates).
 * - Welded: one product shot + measure diagram (skip near-same SKU+shape pair)
 * - Chain / Machhar / Net: distinct studio pack only
 * - PVC and spikes: photos assigned per design
 * - Expanded: front / back / light-through per design
 */
function ensureStudioImages() {
  const studioRoot = path.join(root, 'assets', 'studio');
  const insert = db.prepare(
    `INSERT INTO design_images
     (design_id, filename, caption, alt_text, sort_order, is_cover, width, height, material_slug)
     VALUES (?,?,?,?,?,?,?,?,?)`
  );
  const getDesignsInCat = db.prepare(
    `SELECT d.id, d.name, d.slug, COALESCE(d.admin_edited, 0) AS admin_edited, COALESCE(d.custom, 0) AS custom FROM designs d
     JOIN categories c ON c.id = d.category_id
     WHERE c.slug = ? AND d.deleted = 0`
  );
  const clearDesignGallery = db.prepare('DELETE FROM design_images WHERE design_id = ?');

  let copied = 0;
  let linked = 0;

  function wipeCat(catSlug) {
    for (const design of getDesignsInCat.all(catSlug)) {
      if (catSlug === 'ss-welded-mesh' && design.slug === 'ss-welded-04' && (design.admin_edited || design.custom)) continue;
      clearDesignGallery.run(design.id);
    }
  }

  function addImage(design, destName, alt, sortOrder, asCover, seenHashes) {
    const abs = path.join(uploadsDir, destName);
    if (!fs.existsSync(abs)) return false;
    const hash = fileMd5(abs);
    if (hash && seenHashes) {
      if (seenHashes.has(hash)) return false; // identical bytes — skip near/exact dup
      seenHashes.add(hash);
    }
    insert.run(design.id, destName, '', alt, sortOrder, asCover ? 1 : 0, null, null, null);
    linked++;
    return true;
  }

  // Welded Mesh — one mesh photo + measure (shape OR per-SKU, never both — they look nearly identical)
  wipeCat('ss-welded-mesh');
  const ssDir = path.join(studioRoot, 'ss-welded');
  const squareDest = 'studio-welded-square.png';
  const rectDest = 'studio-welded-rect.png';
  const measureDest = 'studio-welded-measure.png';
  [
    ['welded-square.png', squareDest],
    ['welded-rect.png', rectDest],
    ['welded-measure.png', measureDest]
  ].forEach(([file, dest]) => {
    const src = path.join(ssDir, file);
    if (copyIfNeeded(src, dest, true)) copied++;
  });
  for (const design of getDesignsInCat.all('ss-welded-mesh')) {
    if (design.slug === 'ss-welded-04' && (design.admin_edited || design.custom)) continue;
    const seen = new Set();
    const shapeRow = db.prepare('SELECT hole_shape FROM designs WHERE id = ?').get(design.id);
    const isRect = shapeRow && /rect/i.test(shapeRow.hole_shape || '');
    const shapeFile = isRect ? rectDest : squareDest;
    const pad = (design.slug.match(/(\d+)$/) || [])[1];
    let coverFile = shapeFile;
    if (pad && !isRect) {
      const src = path.join(ssDir, `ss-welded-${pad}.png`);
      const dest = `studio-ss-welded-${pad}.png`;
      if (copyIfNeeded(src, dest, true)) copied++;
      if (fs.existsSync(path.join(uploadsDir, dest))) coverFile = dest;
    }
    addImage(
      design,
      coverFile,
      `${design.name} — ${isRect ? 'rectangular mesh illustration' : 'square'} — Garg Industrial Mesh`,
      1,
      true,
      seen
    );
    if (!isRect) addImage(design, measureDest, `${design.name} — how to measure — Garg Industrial Mesh`, 2, false, seen);
  }

  // Replace gallery with curated studio pack (distinct views only)
  function linkPack(catSlug, files) {
    wipeCat(catSlug);
    for (const design of getDesignsInCat.all(catSlug)) {
      const seen = new Set();
      let sort = 1;
      let coverSet = false;
      files.forEach((f) => {
        const src = path.isAbsolute(f.src) ? f.src : path.join(studioRoot, f.src);
        const dest = f.dest;
        if (copyIfNeeded(src, dest, true)) copied++;
        const ok = addImage(
          design,
          dest,
          f.alt || `${design.name} — studio — Garg Industrial Mesh`,
          sort,
          !coverSet,
          seen
        );
        if (ok) {
          coverSet = true;
          sort++;
        }
      });
    }
  }

  linkPack('chain-link-mesh', [
    { src: 'shared/chain-link-shared.png', dest: 'studio-chain-link-shared.png', alt: 'Illustration of metal chain-link mesh; opening size is illustrative' }
  ]);
  linkPack('door-machhar-jali', [
    { src: 'shared/machhar-shared.png', dest: 'studio-machhar-shared.png' },
    { src: 'shared/machhar-rolls.png', dest: 'studio-machhar-rolls.png' },
    { src: 'shared/machhar-weave.png', dest: 'studio-machhar-weave.png' },
    { src: 'shared/machhar-cartons.png', dest: 'studio-machhar-cartons.png' }
  ]);
  // Replace only the shared seed photos. Keep photos uploaded for individual designs.
  const pvcReferences = new Map([
    ['pvc-jali-01', [
      ['pvc-plastic-mesh-rolls-reference.png', 'Green plastic mesh rolls'],
      ['pvc-plastic-mesh-closeup-reference.png', 'Close-up of green plastic mesh']
    ]],
    ['pvc-mini-hex', [
      ['pvc-plastic-mesh-closeup-reference.png', 'Shared PVC mesh reference showing a green mesh close-up']
    ]],
    ['pvc-rp', [
      ['pvc-plastic-mesh-rolls-reference.png', 'Shared PVC mesh reference showing green plastic mesh rolls']
    ]],
    ['pvc-mosquito-net', [
      ['pvc-plastic-mesh-fine-reference.png', 'Ivory fine plastic mosquito mesh']
    ]]
  ]);
  const removeSharedPvc = db.prepare(`
    DELETE FROM design_images WHERE design_id = ? AND filename IN (
      'pvc-jali-roll.png', 'studio-pvc-closeup.png', 'studio-pvc-rolls.png',
      'studio-pvc-hero-rolls.png', 'studio-pvc-construction.png',
      'studio-pvc-tree-guard.png', 'studio-pvc-rain-fence.png', 'studio-pvc-garden.png'
    )
  `);
  const getPvcImages = db.prepare('SELECT filename, is_cover FROM design_images WHERE design_id = ?');
  for (const design of getDesignsInCat.all('pvc-plastic-jali')) {
    if (design.custom) continue;
    removeSharedPvc.run(design.id);
    if (design.admin_edited) continue;
    const references = pvcReferences.get(design.slug) || [];
    const existingImages = getPvcImages.all(design.id);
    if (existingImages.some(({ filename }) => !references.some(([reference]) => reference === filename))) continue;
    references.forEach(([filename, alt], index) => {
      const available = copyIfNeeded(path.join(root, 'public', 'images', filename), filename);
      if (available && !existingImages.some((image) => image.filename === filename)) {
        const cover = index === 0 && !existingImages.some((image) => image.is_cover);
        addImage(design, filename, alt, index + 1, cover);
      }
    });
  }

  const spikePhotos = new Map([
    ['polycarbonate-bird-spikes', [
      ['polycarbonate-bird-spikes-measurement.png', 'Overhead photo of a clear polycarbonate bird spike strip beside a tape measure'],
      ['polycarbonate-bird-spikes-overhead.webp', 'Clear polycarbonate bird spike strip, overhead view'],
      ['polycarbonate-bird-spikes-detail.webp', 'Clear polycarbonate bird spike strip, second overhead view']
    ]],
    ['ss-304-bird-spikes', [
      ['stainless-bird-spikes-perspective.webp', 'Stainless steel bird spikes with V-shaped wires on a clear base'],
      ['stainless-bird-spikes-overhead.webp', 'Overhead view of stainless steel bird spikes on a clear base']
    ]],
    ['monkey-spikes', [
      ['monkey-spikes-studio-illustration.png', 'Studio illustration of a clear polycarbonate monkey spike strip'],
      ['monkey-spikes-overhead.webp', 'Clear polycarbonate monkey spike strip, overhead view'],
      ['monkey-spikes-side.webp', 'Side perspective of the clear polycarbonate monkey spike strip']
    ]]
  ]);
  const removeStudioSpikePhotos = db.prepare(`
    DELETE FROM design_images WHERE design_id = ? AND filename IN (
      'studio-bird-spikes-pc.png', 'studio-bird-spikes-ss.png',
      'studio-monkey-spikes-pc.png', 'studio-monkey-spikes-installed.png'
    )
  `);
  const getSpikeImages = db.prepare('SELECT filename, is_cover FROM design_images WHERE design_id = ?');
  const setSpikeCover = db.prepare('UPDATE design_images SET is_cover = (filename = ?) WHERE design_id = ?');
  for (const category of ['bird-spikes', 'monkey-spikes']) {
    for (const design of getDesignsInCat.all(category)) {
      const photos = spikePhotos.get(design.slug);
      if (!photos || design.custom) continue;
      const available = photos.filter(([filename]) =>
        copyIfNeeded(path.join(root, 'assets', 'catalog-photos', filename), filename));
      if (!available.length) continue;
      removeStudioSpikePhotos.run(design.id);
      const existing = getSpikeImages.all(design.id);
      available.forEach(([filename, alt], index) => {
        if (!existing.some((image) => image.filename === filename)) {
          addImage(design, filename, alt, index + 1, false);
        }
      });
      setSpikeCover.run(available[0][0], design.id);
    }
  }
  // Re-attached after wipeCat inside linkPack, so these survive STUDIO_OWNED.
  linkPack('anti-bird-net', [
    {
      src: path.join(root, 'assets', 'catalog-photos', 'bird-net-blue.png'),
      dest: 'bird-net-blue.png',
      alt: 'Blue anti-bird net on a balcony — Garg Industrial Mesh'
    },
    {
      src: path.join(root, 'assets', 'catalog-photos', 'bird-net-green.png'),
      dest: 'bird-net-green.png',
      alt: 'Green anti-bird net roll — Garg Industrial Mesh'
    }
  ]);

  // Expanded mesh — 3 distinct views per design
  wipeCat('expanded-mesh');
  const expDir = path.join(studioRoot, 'expanded');
  const views = [
    { key: 'front', sort: 1, cover: true },
    { key: 'back', sort: 2, cover: false },
    { key: 'light-through', sort: 3, cover: false }
  ];
  for (const design of getDesignsInCat.all('expanded-mesh')) {
    const seen = new Set();
    for (const v of views) {
      const srcName = `${design.slug}-${v.key}.png`;
      const dest = `studio-expanded-${design.slug}-${v.key}.png`;
      const src = path.join(expDir, srcName);
      if (copyIfNeeded(src, dest, true)) copied++;
      addImage(design, dest, `${design.name} — ${v.key} — Garg Industrial Mesh`, v.sort, v.cover, seen);
    }
  }

  return { copied, linked };
}

/**
 * Catalogue photos for construction net, chicken mesh, and POP jali.
 * A design saved in admin is left alone. Extra photos are not removed.
 */
function ensureExclusiveProductPhotos() {
  const photoDir = path.join(root, 'assets', 'catalog-photos');
  const sets = [
    {
      category: 'construction-net',
      images: [
        { file: 'construction-net-roll-reference.png', cover: true, alt: 'Green construction net roll, reference image' },
        { file: 'construction-net-application-reference.png', cover: false, alt: 'Construction netting on a building, application reference' }
      ]
    },
    {
      category: 'chicken-mesh',
      images: [
        { file: 'chicken-mesh.png', cover: true, alt: 'GI chicken mesh rolls — Garg Industrial Mesh' }
      ]
    },
    {
      category: 'pop-plaster-jali',
      images: [
        { file: 'pop-jali-mesh-roll.png', cover: true, alt: 'Single POP plaster jali mesh roll' },
        { file: 'pop-jali-mesh-rolls.png', cover: false, alt: 'Multiple POP plaster jali mesh rolls' }
      ]
    },
    {
      category: 'chain-link-mesh',
      sortStart: 4,
      images: [
        { file: 'chain-link-pvc-dark-green.png', cover: false, alt: 'Dark green PVC powder-coated chain link — Garg Industrial Mesh' },
        { file: 'chain-link-pvc-light-green.png', cover: false, alt: 'Light green PVC powder-coated chain link — Garg Industrial Mesh' },
        { file: 'chain-link-pvc-blue.png', cover: false, alt: 'Blue PVC powder-coated chain link — Garg Industrial Mesh' },
        { file: 'chain-link-pvc-black.png', cover: false, alt: 'Black PVC powder-coated chain link — Garg Industrial Mesh' },
        { file: 'chain-link-pvc-grey.png', cover: false, alt: 'Grey PVC powder-coated chain link — Garg Industrial Mesh' }
      ]
    },
    {
      category: 'binding-wire',
      images: [
        { file: 'binding-ms-stock.png', cover: true, alt: 'MS annealed binding wire — Garg Industrial Mesh' },
        { file: 'binding-gi-stock.jpg', cover: false, alt: 'GI binding wire — Garg Industrial Mesh' },
        { file: 'binding-tata.jpg', cover: false, alt: 'Tata binding wire coil — Garg Industrial Mesh' }
      ]
    },
    {
      category: 'fiber-mesh',
      images: [
        { file: 'fiber-mesh-roll.png', cover: true, alt: 'AR fiberglass mesh roll — Garg Industrial Mesh' },
        { file: 'fiber-mesh-closeup.png', cover: false, alt: 'Fiber mesh 5 by 5 mm grid — Garg Industrial Mesh' }
      ]
    },
    {
      category: 'corrugated-perforated',
      images: [
        { file: 'corrugated-perforated-closeup.jpg', cover: true, alt: 'Round holes on a corrugated perforated sheet — Garg Industrial Mesh' },
        { file: 'corrugated-perforated-lengths.jpg', cover: false, alt: 'Corrugated perforated sheets in long lengths — Garg Industrial Mesh' }
      ]
    },
    {
      category: 'powder-coated-welded-mesh',
      images: [
        { file: 'welded-pvc-dark-green.png', cover: true, alt: 'Dark green powder-coated welded mesh — Garg Industrial Mesh' },
        { file: 'welded-pvc-blue.png', cover: false, alt: 'Blue powder-coated welded mesh — Garg Industrial Mesh' }
      ]
    }
  ];
  const perDesign = [
    { category: '3d-fence', slug: 'v-bend-welded-panel', file: '3d-fence-panel.webp', alt: 'Stacked green V-bend welded wire fence panels' },
    { category: 'laser-cut-panels', slug: 'hexagon-square', file: 'laser-hexagon-square-preview.jpg', alt: 'Hexagon and square laser-cut panel sample' },
    { category: 'laser-cut-panels', slug: 'hexagon-square', file: 'laser-hexagon-square-detail.jpg', alt: 'Detail of the dark-finish hexagon and square panel sample' },
    { category: 'number-perforated', slug: 'mill-3', file: 'mill-3-060.png', alt: '3 No. perforated sheet, 0.60 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-4', file: 'mill-4-080.png', alt: '4 No. perforated sheet, 0.80 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-5', file: 'mill-5-100.png', alt: '5 No. perforated sheet, 1 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-5h', file: 'mill-5h-120.png', alt: '5½ No. perforated sheet, 1.2 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-6', file: 'mill-6-140.png', alt: '6 No. perforated sheet, 1.4 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-6h', file: 'mill-6h-150.png', alt: '6½ No. perforated sheet, 1.5 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-7h', file: 'mill-7h-200.png', alt: '7½ No. perforated sheet, 2 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-8h', file: 'mill-8h-250.png', alt: '8½ No. perforated sheet, 2.5 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-10', file: 'mill-10-300.png', alt: '10 No. perforated sheet, 3 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-11', file: 'mill-11-400.png', alt: '11 No. perforated sheet, 4 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-12', file: 'mill-12-500.png', alt: '12 No. perforated sheet, 5 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-13', file: 'mill-13-600.png', alt: '13 No. perforated sheet, 6 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-14', file: 'mill-14-700.png', alt: '14 No. perforated sheet, 7 mm hole — Garg Industrial Mesh' },
    { category: 'number-perforated', slug: 'mill-15', file: 'mill-15-800.png', alt: '15 No. perforated sheet, 8 mm hole — Garg Industrial Mesh' }
  ];
  const getDesigns = db.prepare(
    `SELECT d.id, d.name, d.slug, COALESCE(d.admin_edited, 0) AS admin_edited, COALESCE(d.custom, 0) AS custom FROM designs d
     JOIN categories c ON c.id = d.category_id
     WHERE c.slug = ? AND c.deleted = 0 AND d.deleted = 0`
  );
  const hasFile = db.prepare('SELECT id FROM design_images WHERE design_id = ? AND filename = ?');
  const insert = db.prepare(
    `INSERT INTO design_images
     (design_id, filename, caption, alt_text, sort_order, is_cover, width, height, material_slug)
     VALUES (?,?,?,?,?,?,?,?,?)`
  );
  const setCover = db.prepare('UPDATE design_images SET is_cover = 1 WHERE design_id = ? AND filename = ?');
  const removeOldPopImage = db.prepare("DELETE FROM design_images WHERE design_id = ? AND filename = 'pop-jali.png'");

  let copied = 0;
  let linked = 0;

  for (const set of sets) {
    const cover = set.images.find((img) => img.cover) || set.images[0];
    for (const img of set.images) {
      const src = set.category === 'construction-net' ? path.join(root, 'public', 'images', img.file) : path.join(photoDir, img.file);
      const destAbs = path.join(uploadsDir, img.file);
      const before = fs.existsSync(destAbs);
      // PVC chain-link rolls must replace the previous upload even when the dest already exists.
      if (set.category === 'chain-link-mesh' && /^chain-link-pvc-/.test(img.file) && fs.existsSync(src)) {
        fs.copyFileSync(src, destAbs);
        if (!before) copied++;
      } else if (copyIfNeeded(src, img.file, true)) {
        if (!before) copied++;
      }
    }
    for (const design of getDesigns.all(set.category)) {
      if (design.admin_edited || (set.category === 'construction-net' && design.custom)) continue;
      if (set.category === 'powder-coated-welded-mesh' && design.slug === 'pc-ss-welded-04') continue;
      if (set.category === 'chain-link-mesh') continue;
      if (set.category === 'pop-plaster-jali' && !design.custom && fs.existsSync(path.join(uploadsDir, cover.file))) {
        removeOldPopImage.run(design.id);
      }
      const sortStart = set.sortStart || 1;
      set.images.forEach((img, i) => {
        if (!fs.existsSync(path.join(uploadsDir, img.file))) return;
        if (!hasFile.get(design.id, img.file)) {
          insert.run(design.id, img.file, '', img.alt, sortStart + i, 0, null, null, null);
          linked++;
        }
      });
      const hasCover = db.prepare(
        'SELECT COUNT(*) AS c FROM design_images WHERE design_id = ? AND is_cover = 1'
      ).get(design.id).c;
      if (set.category === 'construction-net' && db.prepare("SELECT 1 FROM design_images WHERE design_id = ? AND is_cover = 1 AND filename IN ('construction-net-closeup.jpg', 'construction-net-stock.jpg')").get(design.id)) {
        db.prepare('UPDATE design_images SET is_cover = 0 WHERE design_id = ?').run(design.id);
        setCover.run(design.id, cover.file);
      }
      if (!hasCover && cover && fs.existsSync(path.join(uploadsDir, cover.file))) {
        setCover.run(design.id, cover.file);
      }
    }
  }

  // The shared colour photographs show square mesh. Use the existing rectangular
  // illustration for the rectangular coated SKU, while preserving admin edits.
  const coatedRect = getDesigns.all('powder-coated-welded-mesh')
    .find((design) => design.slug === 'pc-ss-welded-04' && !design.admin_edited && !design.custom);
  if (coatedRect) {
    const image = 'studio-welded-rect.png';
    const src = path.join(root, 'assets', 'studio', 'ss-welded', 'welded-rect.png');
    copyIfNeeded(src, image, true);
    if (fs.existsSync(path.join(uploadsDir, image))) {
      db.prepare("DELETE FROM design_images WHERE design_id = ? AND filename IN ('welded-pvc-dark-green.png', 'welded-pvc-blue.png')").run(coatedRect.id);
      if (!hasFile.get(coatedRect.id, image)) {
        insert.run(coatedRect.id, image, '', 'Illustration of horizontal rectangular welded mesh, colour not shown', 1, 0, null, null, null);
        linked++;
      }
      const cover = db.prepare('SELECT 1 FROM design_images WHERE design_id = ? AND is_cover = 1').get(coatedRect.id);
      if (!cover) setCover.run(coatedRect.id, image);
    }
  }

  // Acoustic perforated sheets only (not the tissue pack). Re-copied every boot
  // so an older upload of the same filename cannot stick. admin_edited is skipped.
  const acousticSheets = {
    category: 'acoustic-perforated',
    slugs: new Set(['acoustic-3mm', 'acoustic-5mm']),
    images: [
      { file: 'acoustic-perf-sheet.png', cover: true, alt: 'GI acoustic perforated sheet — Garg Industrial Mesh' },
      { file: 'acoustic-perf-closeup.png', cover: false, alt: 'Round holes on a GI acoustic perforated sheet — Garg Industrial Mesh' },
      { file: 'acoustic-perf-backing.png', cover: false, alt: 'GI acoustic perforated sheet with tissue and glass wool — Garg Industrial Mesh' }
    ]
  };
  const clearAcousticGallery = db.prepare('DELETE FROM design_images WHERE design_id = ?');
  for (const img of acousticSheets.images) {
    const src = path.join(photoDir, img.file);
    const destAbs = path.join(uploadsDir, img.file);
    const before = fs.existsSync(destAbs);
    if (!fs.existsSync(src)) continue;
    fs.copyFileSync(src, destAbs);
    if (!before) copied++;
  }
  for (const design of getDesigns.all(acousticSheets.category)) {
    if (design.admin_edited || !acousticSheets.slugs.has(design.slug)) continue;
    clearAcousticGallery.run(design.id);
    acousticSheets.images.forEach((img, i) => {
      if (!fs.existsSync(path.join(uploadsDir, img.file))) return;
      insert.run(design.id, img.file, '', img.alt, i + 1, img.cover ? 1 : 0, null, null, null);
      linked++;
    });
  }

  for (const item of perDesign) {
    const src = path.join(photoDir, item.file);
    const before = fs.existsSync(path.join(uploadsDir, item.file));
    if (copyIfNeeded(src, item.file, true) && !before) copied++;
    if (!fs.existsSync(path.join(uploadsDir, item.file))) continue;
    const design = getDesigns.all(item.category).find((d) => d.slug === item.slug);
    if (!design || design.admin_edited) continue;
    if (!hasFile.get(design.id, item.file)) {
      insert.run(design.id, item.file, '', item.alt, 1, 0, null, null, null);
      linked++;
    } else if (item.file === 'laser-hexagon-square-preview.jpg') {
      db.prepare("UPDATE design_images SET alt_text = ? WHERE design_id = ? AND filename = ? AND alt_text = 'Hexagon and square laser-cut panel rendering'")
        .run(item.alt, design.id, item.file);
    }
    const hasCover = db.prepare(
      'SELECT COUNT(*) AS c FROM design_images WHERE design_id = ? AND is_cover = 1'
    ).get(design.id).c;
    if (!hasCover) setCover.run(design.id, item.file);
  }

  const jobwork = [
    { file: 'jobwork-concertina-wall.png', cover: false, alt: 'Concertina coil fitted on a boundary wall — Garg Industrial Mesh' },
    { file: 'jobwork-concertina-brackets.jpg', cover: false, alt: 'Concertina coil on Y-brackets — Garg Industrial Mesh' }
  ];
  const scoped = [
    {
      category: 'barbed-wire',
      match: (slug) => slug.startsWith('barbed-type-'),
      images: [
        { file: 'barbed-wire-gi.png', cover: true, alt: 'GI barbed wire coil — Garg Industrial Mesh' },
        ...jobwork
      ]
    },
    {
      category: 'barbed-wire',
      match: (slug) => slug.startsWith('concertina-'),
      images: [
        { file: 'concertina-coil-gi.png', cover: true, alt: 'GI concertina coil — Garg Industrial Mesh' },
        ...jobwork
      ]
    },
    {
      category: 'barbed-wire',
      match: (slug) => slug.startsWith('rbt-'),
      images: [
        { file: 'rbt-straight-gi.png', cover: true, alt: 'GI razor barbed tape drawn straight — Garg Industrial Mesh' },
        ...jobwork
      ]
    },
    {
      category: 'fine-mesh',
      match: () => true,
      images: [
        { file: 'fine-mesh-ss304.png', cover: true, alt: 'SS 304 wire cloth — Garg Industrial Mesh' },
        { file: 'fine-mesh-brass.jpg', cover: false, alt: 'Brass wire mesh cloth — Garg Industrial Mesh' },
        { file: 'fine-mesh-copper.jpg', cover: false, alt: 'Copper wire mesh cloth — Garg Industrial Mesh' }
      ]
    }
  ];
  const clearGallery = db.prepare('DELETE FROM design_images WHERE design_id = ?');
  const scopedFiles = new Set();
  for (const pack of scoped) {
    for (const img of pack.images) {
      if (scopedFiles.has(img.file)) continue;
      scopedFiles.add(img.file);
      const src = path.join(photoDir, img.file);
      const destAbs = path.join(uploadsDir, img.file);
      const before = fs.existsSync(destAbs);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, destAbs);
        if (!before) copied++;
      }
    }
  }
  for (const pack of scoped) {
    const keep = new Set(pack.images.map((img) => img.file));
    const cover = pack.images.find((img) => img.cover) || pack.images[0];
    for (const design of getDesigns.all(pack.category)) {
      if (!pack.match(design.slug)) continue;
      clearGallery.run(design.id);
      pack.images.forEach((img, i) => {
        if (!keep.has(img.file) || !fs.existsSync(path.join(uploadsDir, img.file))) return;
        insert.run(design.id, img.file, '', img.alt, i + 1, img.cover ? 1 : 0, null, null, null);
        linked++;
      });
      if (cover && fs.existsSync(path.join(uploadsDir, cover.file))) {
        db.prepare('UPDATE design_images SET is_cover = 0 WHERE design_id = ?').run(design.id);
        setCover.run(design.id, cover.file);
      }
    }
  }

  return { copied, linked };
}

/** Copy product images from source/<folder>/images and attach covers to designs. */
function ensureSourceCategoryImages() {
  const { extraCategories } = require('./catalog');
  const { uploadName } = require('./catalog/helpers');
  const hasFile = db.prepare(
    'SELECT id FROM design_images WHERE design_id = ? AND filename = ?'
  );
  const hasCover = db.prepare(
    'SELECT COUNT(*) AS c FROM design_images WHERE design_id = ? AND is_cover = 1'
  );
  const insert = db.prepare(
    `INSERT INTO design_images
     (design_id, filename, caption, alt_text, sort_order, is_cover, width, height, material_slug)
     VALUES (?,?,?,?,?,?,?,?,?)`
  );
  const clearCover = db.prepare('UPDATE design_images SET is_cover = 0 WHERE design_id = ?');
  const setCover = db.prepare(
    'UPDATE design_images SET is_cover = 1 WHERE design_id = ? AND filename = ?'
  );
  const getDesign = db.prepare(
    `SELECT d.id, d.name FROM designs d
     JOIN categories c ON c.id = d.category_id
     WHERE c.slug = ? AND d.slug = ? AND d.deleted = 0`
  );

  let copied = 0;
  let linked = 0;

  for (const cat of extraCategories()) {
    // Studio-owned categories get a curated gallery later — do not dump shared
    // source photos onto every design (causes near-same blinkers).
    if (STUDIO_OWNED_CATS.has(cat.slug)) continue;

    const folder = cat.content_folder;
    if (!folder) continue;
    const imgDir = path.join(root, 'source', folder, 'images');
    if (!fs.existsSync(imgDir)) continue;

    const files = fs.readdirSync(imgDir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f) && !/logo/i.test(f));
    const copiedNames = [];
    for (const f of files) {
      const dest = uploadName(folder, f);
      const before = fs.existsSync(path.join(uploadsDir, dest));
      const name = copyIfNeeded(path.join(imgDir, f), dest);
      if (name && !before) copied++;
      if (name) copiedNames.push(name);
    }

    // Prefer hero / closeup as cover for every design in the category
    const coverName =
      copiedNames.find((n) => /hero/i.test(n)) ||
      copiedNames.find((n) => /closeup|product|roll|weave/i.test(n)) ||
      copiedNames[0];
    if (!coverName) continue;

    for (const d of cat.designs) {
      const design = getDesign.get(cat.slug, d.slug);
      if (!design) continue;
      // One cover only — shared gallery dumps of the same product look nearly identical
      if (!hasFile.get(design.id, coverName)) {
        const matSlug = (d.materials && d.materials[0] && d.materials[0].slug) || null;
        insert.run(design.id, coverName, '', design.name + ' — Garg Industrial Mesh', 1, 0, null, null, matSlug);
        linked++;
      }
      if (!hasCover.get(design.id).c) {
        clearCover.run(design.id);
        setCover.run(design.id, coverName);
      }
    }
  }

  return { copied, linked };
}

/** @deprecated legacy product image linker — no-op */
function ensureProductImages() {
  return { linked: 0, skipped: 0 };
}

if (require.main === module) {
  console.log(ensureDesignImages());
}

module.exports = { ensureDesignImages, ensureProductImages };

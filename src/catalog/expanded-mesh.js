const { mat } = require('./helpers');

// Specs from source/expanded mesh/<name>/data.txt with SWD/LWD swapped so SWD < LWD
// per standard convention (confirmed against INDOMESH.FACADE PDF).
// Note: Ariel & Dione share identical source dimensions; Triton's SPECS FILE is empty.
const DESIGNS = [
  { name: 'Ariel', swd: 55, lwd: 115, strand: 20 },
  { name: 'Atlas', swd: 25, lwd: 75, strand: 20 },
  { name: 'Calypso', swd: 55, lwd: 180, strand: 43 },
  { name: 'Dione', swd: 55, lwd: 115, strand: 20 },
  { name: 'Europa', swd: 30, lwd: 65, strand: 20 },
  { name: 'Helene', swd: 15, lwd: 40, strand: 4 },
  { name: 'Janus', swd: 15, lwd: 80, strand: 5 },
  { name: 'Miranda', swd: 20, lwd: 40, strand: 15 },
  { name: 'Pan', swd: 15, lwd: 25, strand: 12 },
  { name: 'Phoebe', swd: 15, lwd: 40, strand: 3 },
  { name: 'Rhea', swd: 15, lwd: 40, strand: 12 },
  { name: 'Telesto', swd: 7, lwd: 25, strand: 5 },
  { name: 'Tethys', swd: 15, lwd: 25, strand: 8 },
  { name: 'Titan', swd: 9, lwd: 18, strand: 4 },
  { name: 'Triton', swd: 15, lwd: 75, strand: 8 }
];

const MATERIALS = [
  mat('mild-steel', 'Mild Steel', 'MS', 'Mild steel expanded mesh for industrial guards, walkways and economy cladding.', {
    sort_order: 1,
    best_for: 'Guards, walkways, machine protection and general industrial screens.',
    detail: 'MS expanded mesh is the everyday industrial choice. Confirm SWD/LWD/strand, thickness and sheet size on the RFQ. Paint or powder-coat for outdoor life.'
  }),
  mat('aluminium', 'Aluminium', 'Aluminium', 'Lightweight aluminium expanded mesh for facades, grilles and architectural screens.', {
    sort_order: 2,
    best_for: 'Facades, grilles, sunscreens and lightweight architectural work.',
    detail: 'Aluminium expanded mesh is light and corrosion-resistant. State alloy/temper if required, plus SWD/LWD/strand and sheet size.'
  }),
  mat('stainless-steel', 'Stainless Steel', 'SS 304 / SS', 'Stainless expanded mesh for corrosive and long-life outdoor duty.', {
    sort_order: 3,
    best_for: 'Coastal, washdown-adjacent and long outdoor life screens.',
    detail: 'Stainless expanded mesh for corrosion resistance. Confirm grade (e.g. 304), SWD/LWD/strand, thickness and sheet size on the RFQ.'
  })
];

function padSpec(v) {
  return v == null || Number.isNaN(Number(v)) ? null : Number(v);
}

const DIMENSION_NOTE = 'Confirm sheet thickness, size and sample dimensions with GARG before ordering.';

function shortFor(d) {
  if (d.swd == null || d.lwd == null || d.strand == null) return DIMENSION_NOTE;
  return `SWD ${d.swd} mm · LWD ${d.lwd} mm · Strand ${d.strand} mm`;
}

function guideSections() {
  return [
    {
      id: 'what-is',
      title: 'What is expanded mesh?',
      body: 'Expanded metal mesh is slit and stretched from a solid sheet — no welds. The diamond openings are defined by SWD (short way of diamond), LWD (long way of diamond) and strand width. Garg Industrial Mesh supplies named stock patterns from Sector 9, Noida across Delhi NCR.'
    },
    {
      id: 'glossary',
      title: 'SWD, LWD & strand width',
      body: DIMENSION_NOTE,
      bullets: [
        'SWD — Short Way of Diamond: the shorter centre-to-centre distance across the diamond (mm)',
        'LWD — Long Way of Diamond: the longer centre-to-centre distance across the diamond (mm)',
        'Strand width — width of the metal strand forming the diamond edge (mm)',
        'Also state thickness, sheet size, material (MS / aluminium / SS) and quantity on the RFQ'
      ]
    },
    {
      id: 'stock',
      title: 'Stock patterns',
      body: 'Use the design names below when asking for a sample or matching an existing panel. Confirm sheet thickness, size and sample dimensions before ordering.',
      tables: [[
        ['Design', 'SWD (mm)', 'LWD (mm)', 'Strand (mm)'],
        ...DESIGNS.map((d) => [
          d.name,
          d.swd != null ? String(d.swd) : 'Confirm on RFQ',
          d.lwd != null ? String(d.lwd) : 'Confirm on RFQ',
          d.strand != null ? String(d.strand) : 'Confirm on RFQ'
        ])
      ]]
    },
    {
      id: 'materials',
      title: 'Materials',
      body: 'Expanded mesh is available in Mild Steel, Aluminium and Stainless Steel. Finish (mill, painted, powder-coated) on request.',
      bullets: [
        'Mild Steel — economy industrial duty',
        'Aluminium — lightweight facades and grilles',
        'Stainless Steel — corrosive / long outdoor life'
      ]
    },
    {
      id: 'faq',
      title: 'Frequently asked questions',
      body: 'Common questions for expanded mesh orders.',
      faqs: [
        {
          q: 'How do I specify an expanded mesh order?',
          a: 'Name the design, material, thickness, sheet size and quantity. Share a drawing or sample so we can confirm the short and long diamond dimensions and strand width.'
        },
        {
          q: 'Do you deliver in Delhi NCR?',
          a: 'Yes — from Sector 9, Noida across Noida, Greater Noida, Delhi, Ghaziabad, Faridabad and Gurugram.'
        }
      ]
    }
  ];
}

function buildCategory() {
  const designs = DESIGNS.map((d, i) => {
    const slug = d.name.toLowerCase();
    const short = shortFor(d);
    const faq = [
      { q: 'What is ' + d.name + '?', a: d.name + ' expanded mesh: ' + short + '. ' + DIMENSION_NOTE },
      { q: 'Which materials?', a: 'Mild Steel, Aluminium and Stainless Steel. Confirm thickness and sheet size on the RFQ.' },
      { q: 'NCR delivery?', a: 'Yes — Garg Industrial Mesh supplies from Sector 9, Noida across Delhi NCR.' }
    ];
    return {
      slug,
      name: d.name,
      hole_shape: 'Diamond',
      hole_mm: padSpec(d.swd),
      pitch_mm: padSpec(d.lwd),
      angle_deg: null,
      open_area_pct: padSpec(d.strand),
      short_desc: short,
      description: d.name + ' expanded metal mesh (' + short + '). ' + DIMENSION_NOTE + ' Mild steel, aluminium or stainless steel from Garg Industrial Mesh, Noida.',
      applications: 'Guards, walkways, facades, grilles, machine protection, screens',
      faq: JSON.stringify(faq),
      meta_title: d.name + ' Expanded Mesh Noida | Garg',
      meta_description: 'Compare ' + d.name + ' expanded mesh (' + short + ') in mild steel, aluminium and stainless steel. ' + DIMENSION_NOTE,
      meta_keywords: 'expanded mesh, ' + d.name.toLowerCase() + ' expanded mesh, expanded metal noida',
      sort_order: i + 1,
      featured: i < 4 ? 1 : 0,
      materials: MATERIALS.map((m) => ({ ...m })),
      spec_kind: 'expanded',
      studio_slug: slug
    };
  });

  return {
    slug: 'expanded-mesh',
    name: 'Expanded Mesh',
    short_desc: 'Named expanded metal patterns (SWD / LWD / strand) in MS, aluminium and stainless — Noida.',
    description: 'Expanded metal mesh patterns from Garg Industrial Mesh, Sector 9, Noida. Confirm the diamond and strand measurements for the pattern you choose.',
    guide_sections: JSON.stringify(guideSections()),
    meta_title: 'Expanded Mesh Noida | SWD LWD Strand | Garg Industrial Mesh',
    meta_description: 'Expanded mesh supplier in Noida. Compare named patterns in mild steel, aluminium and stainless steel and confirm dimensions before ordering.',
    meta_keywords: 'expanded mesh noida, expanded metal mesh, SWD LWD strand, aluminium expanded mesh',
    sort_order: 5,
    featured: 1,
    group: 'sheet',
    designs,
    content_folder: null,
    materials_catalog: MATERIALS
  };
}

module.exports = { buildCategory, MATERIALS, DESIGNS };

const { loadContent, mat, sku, hub, NCR_FAQ } = require('./helpers');

const content = loadContent('chain-link');

const HEIGHTS = '3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 11 and 12 ft';
const PVC_COLOURS = 'Green, blue and grey. Confirm colour and specifications when ordering.';

const MATERIALS = [
  mat('gi', 'GI (Galvanised)', 'GI / Galvanized Iron', 'Zinc-coated chain link for outdoor fencing.', {
    sort_order: 1,
    best_for: 'Outdoor boundary, compound and site fencing.',
    detail: 'GI chain link. Heights ' + HEIGHTS + '. Wire 2.5 / 3 / 4 mm. Standard roll 50 ft. State box size on the RFQ.'
  }),
  mat('pvc-coated', 'PVC-coated chain link', 'PVC-coated wire', 'PVC-coated wire chain link in green, blue or grey. Confirm availability when ordering.', {
    sort_order: 2,
    best_for: 'Society and compound fencing where a colour coat is specified.',
    detail: 'PVC-coated chain link. Colours: ' + PVC_COLOURS + ' Confirm wire diameter, opening and roll dimensions for your order.'
  })
];

const BOXES = [
  { slug: 'chain-link-01', mm: 50, inch: '2″', note: 'Tightest stock diamond — compounds and schools' },
  { slug: 'chain-link-03', mm: 75, inch: '3″', note: 'Wider diamond' },
  { slug: 'chain-link-04', mm: 100, inch: '4″', note: 'Largest stock diamond' }
];

function buildCategory() {
  const designs = BOXES.map((b, i) => {
    const n = i + 1;
    const name = 'Chain Link ' + b.inch;
    return sku({
      slug: b.slug,
      name,
      hole_shape: 'Diamond',
      hole_mm: b.mm,
      short_desc: b.inch + ' box (' + b.mm + ' mm clear) · GI heights ' + HEIGHTS + ' · wire 2.5/3/4 mm · 50 ft rolls; confirm coated specifications',
      description: name + ' chain link. GI clear box opening ' + b.inch + ' (' + b.mm + ' mm). ' + b.note + '. GI heights ' + HEIGHTS + ', wire 2.5 / 3 / 4 mm and standard roll 50 ft. Confirm opening, wire and roll dimensions for PVC-coated wire. From Sector 9, Noida.',
      applications: 'Boundary fencing, compounds, sites',
      faqs: [
        { q: 'How is the box measured?', a: 'Clear inside opening of the diamond, not centre-to-centre. The GI listing is ' + b.inch + ' (' + b.mm + ' mm clear). Confirm the opening for PVC-coated wire.' },
        { q: 'Which heights and wire?', a: 'For GI, heights ' + HEIGHTS + ', wire 2.5 / 3 / 4 mm and standard 50 ft rolls are listed. Confirm PVC-coated dimensions for your order.' },
        { q: 'Which materials and PVC colours?', a: 'GI or PVC-coated wire. PVC colours: ' + PVC_COLOURS },
        NCR_FAQ
      ],
      meta_title: name + ' Chain Link Noida | Garg',
      meta_description: name + ' GI chain link from Noida. PVC-coated wire options on enquiry; confirm opening and roll dimensions. Quote 9910238277.',
      meta_keywords: 'chain link mesh, ' + b.inch + ' chain link, gi chain link noida, pvc coated chain link',
      sort_order: n,
      featured: n === 1,
      materials: MATERIALS,
      spec_kind: 'chain-link'
    });
  });

  return hub({
    slug: 'chain-link-mesh',
    name: 'Chain Link Mesh',
    short_desc: 'GI and PVC-coated wire diamond fencing. GI boxes 2″, 3″ and 4″. Confirm PVC-coated specifications when ordering.',
    description: 'Chain link from Garg Industrial Mesh, Sector 9 Noida — GI or PVC-coated wire. GI boxes 2″, 3″ and 4″; heights ' + HEIGHTS + '; wire 2.5 / 3 / 4 mm; standard roll 50 ft. Confirm PVC-coated dimensions for your order.',
    meta_title: 'Chain Link Mesh Noida | GI & PVC Coated | Garg',
    meta_description: 'GI and PVC-coated wire chain link from Noida. Compare GI openings and request PVC-coated specifications. Quote 9910238277.',
    meta_keywords: 'chain link mesh noida, gi chain link, pvc coated chain link, diamond jali',
    sort_order: 6,
    group: 'sheet',
    designs,
    cover_image: content.images.find((i) => /closeup|weave|available/i.test(i)) || content.images[0],
    content_folder: content.folder,
    materials: MATERIALS,
    guide: [
      {
        id: 'sizes',
        title: 'Sizes',
        body: 'Chain link is offered in GI or PVC-coated wire. Box size is the clear diamond opening. The table describes the GI range; confirm PVC-coated opening, wire and roll dimensions when ordering.',
        tables: [[
          ['Spec', 'Options'],
          ['Material', 'GI (galvanised) or PVC-coated wire'],
          ['PVC colours', PVC_COLOURS],
          ['Box', '2″ (50 mm) · 3″ (75 mm) · 4″ (100 mm)'],
          ['GI height', HEIGHTS],
          ['GI wire', '2.5 mm · 3 mm · 4 mm'],
          ['GI roll', '50 ft']
        ]]
      },
      {
        id: 'faq',
        title: 'Frequently asked questions',
        body: 'What to send with a chain link enquiry.',
        faqs: [
          { q: 'Do you still supply mild steel chain link?', a: 'No. Stock chain link is GI or PVC-coated wire.' },
          { q: 'Is 2.2 inch / 55 mm a stock box?', a: 'No. Stock boxes are 2″, 3″ and 4″.' },
          { q: 'Which PVC-coated colours can I request?', a: 'Green, blue and grey. Confirm availability and specifications with your enquiry.' },
          NCR_FAQ
        ]
      }
    ]
  });
}

module.exports = { buildCategory, MATERIALS };

const { mat, sku, hub } = require('./helpers');

const patternPreviews = new Map([
  ['diamond-panel', '/images/laser-diamond-cad-preview.svg'],
  ['triangle-panel', '/images/laser-triangle-cad-preview.svg']
]);

const formedPanels = [
  { slug: 'crescent', name: 'Crescent', detail: 'Rows of formed half-circle tabs.', crop: '0% 66.5% 50.8% 0%' },
  { slug: 'micro-coin-matrix', name: 'Micro Coin Matrix', detail: 'A dense grid of small circular tabs.', crop: '0% 33.5% 50.8% 33.6%' },
  { slug: 'hexa', name: 'Hexa', detail: 'A grid of formed hexagonal tabs.', crop: '0% 0% 50.8% 66.6%' },
  { slug: 'prism', name: 'Prism', detail: 'Rows of formed triangular tabs.', crop: '49.8% 66.4% 0% 0%' },
  { slug: 'coin-matrix', name: 'Coin Matrix', detail: 'A grid of larger round tabs.', crop: '49.8% 33.5% 0% 33.7%' },
  { slug: 'butterfly-bloom', name: 'Butterfly Bloom', detail: 'Formed butterfly and flower motifs.', crop: '49.8% 0% 0% 66.7%' }
];
const formedPanelPreviews = new Map(formedPanels.map(({ slug, crop }) => [slug, {
  src: '/images/garg-formed-panel-samples-close.webp',
  crop
}]));

const materials = [
  mat('laser-preview-ms', 'Mild steel (sample)', 'To be confirmed', 'Example material for the product preview.'),
  mat('laser-preview-al', 'Aluminium (sample)', 'To be confirmed', 'Example material for the product preview.', { sort_order: 2 })
];
const projectMaterial = mat('project-specification', 'Confirm material with GARG', 'Project specification', 'Share the panel size, proposed material, finish and quantity for a quote.');

function buildCategory() {
  const designs = [
    ['hexagon-square', 'Hexagon and square'],
    ['diamond-panel', 'Diamond panel'],
    ['triangle-panel', 'Triangle panel']
  ].map(([slug, name], index) => sku({
    slug,
    name,
    hole_shape: name,
    short_desc: 'Pattern preview. Dimensions and finishes to be confirmed.',
    description: 'An example laser-cut panel design for the local catalogue preview.',
    meta_title: name + ' | Laser-Cut Metal Panels',
    meta_description: 'Preview the ' + name.toLowerCase() + ' laser-cut panel pattern.',
    sort_order: index + 1,
    featured: index === 0,
    materials
  }));

  formedPanels.forEach(({ slug, name, detail }) => {
    designs.push(sku({
      slug,
      name,
      hole_shape: 'Formed pattern',
      short_desc: detail,
      description: `${detail} The photo shows a GARG sample. Confirm the material, panel size, thickness and finish when requesting a quote.`,
      meta_title: `${name} Formed Metal Panel | Garg Industrial Mesh`,
      meta_description: `See the GARG ${name} formed metal panel sample and enquire about your project dimensions and finish.`,
      sort_order: designs.length + 1,
      materials: [projectMaterial]
    }));
  });

  return hub({
    slug: 'laser-cut-panels',
    name: 'Laser-Cut Metal Panels',
    short_desc: 'Geometric metal jali for screens, partitions and gates.',
    description: 'Explore laser-cut panel designs. Share your dimensions and preferred pattern for a quote.',
    meta_title: 'Custom Laser-Cut Metal Panels & Jali in Noida | Garg',
    meta_description: 'Explore geometric laser-cut metal panel designs for screens, partitions and gate infill in Delhi NCR.',
    sort_order: 0,
    featured: false,
    recommended: true,
    designs,
    materials
  });
}

module.exports = { buildCategory, MATERIALS: [...materials, projectMaterial], patternPreviews, formedPanelPreviews };

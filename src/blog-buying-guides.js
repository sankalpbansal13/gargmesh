const profiles = {
  'rice-mill-jali-which-hole-number': {
    product: 'number-perforated', label: 'Compare rice mill jali hole numbers', showProductNearIntro: true,
    fields: ['Machine and screen position', 'Hole number or measured diameter', 'Finished size, material and quantity', 'Delivery PIN code'],
    related: []
  },
  'monkey-protection-noida-high-rise-balconies': {
    product: 'monkey-spikes', label: 'View polycarbonate monkey deterrent strips', showProductNearIntro: true,
    fields: ['Site and surface', 'Approximate ledge length', 'Delivery PIN code'],
    related: ['bird-mesh-vs-bird-spikes-for-balconies']
  },
  'chicken-mesh-murga-jali-hexagonal': {
    product: 'chicken-mesh', label: 'Browse GI chicken mesh (murga jali)', showProductNearIntro: true,
    extraProduct: 'pop-plaster-jali', extraLabel: 'Compare square POP plaster jali',
    fields: ['Hexagonal opening if known', 'Roll width and length', 'Quantity', 'Delivery PIN code'],
    related: ['pvc-plastic-jali-virgin-rp-mosquito-net']
  },
  'pvc-plastic-jali-virgin-rp-mosquito-net': {
    product: 'pvc-plastic-jali', label: 'Browse PVC plastic jali designs', showProductNearIntro: true,
    extraProduct: 'chain-link-mesh', extraLabel: 'Compare PVC-coated steel chain link',
    fields: ['Mesh type or application', 'Opening, roll size and colour', 'Quantity', 'Delivery PIN code'],
    related: ['door-machhar-jali-14x14-widths', 'chicken-mesh-murga-jali-hexagonal']
  },
  'chain-link-fence-cost-per-sqft-noida-2026': {
    product: 'chain-link-mesh', label: 'Chain link mesh', project: 'chain-link-orders',
    fields: ['Fence height and total length', 'Clear opening and wire diameter', 'Finish or required make', 'Delivery PIN code'],
    related: ['chain-link-box-size-2-3-4-inch', 'gi-or-pvc-powder-coated-chain-link']
  },
  'chain-link-box-size-2-3-4-inch': {
    product: 'chain-link-mesh', label: 'Chain link mesh', project: 'chain-link-orders',
    fields: ['Clear opening', 'Wire diameter and mesh height', 'Finish and total length', 'Delivery PIN code'],
    related: ['chain-link-fence-cost-per-sqft-noida-2026', 'gi-or-pvc-powder-coated-chain-link']
  },
  'bird-mesh-vs-bird-spikes-for-balconies': {
    product: 'anti-bird-net', label: 'Bird net options', extraProduct: 'bird-spikes', extraLabel: 'Bird spike options',
    fields: ['Balcony opening or ledge dimensions', 'Number of openings or ledges', 'Delivery PIN code'],
    related: ['bird-net-roll-and-panel-sizes', 'polycarbonate-or-ss-304-bird-spikes']
  },
  'aluminium-door-mesh-sizes-mosquito-protection-cost': {
    product: 'door-machhar-jali', label: 'Door and window mesh',
    fields: ['Frame width and height', 'Number of openings', 'Material if known', 'Delivery PIN code'],
    related: ['door-machhar-jali-14x14-widths']
  },
  'door-machhar-jali-14x14-widths': {
    product: 'door-machhar-jali', label: 'Door and window mesh',
    fields: ['Frame width and height', 'Number of openings', 'Material if known', 'Delivery PIN code'],
    related: ['aluminium-door-mesh-sizes-mosquito-protection-cost']
  },
  'ss-welded-mesh-price-per-sqft-delhi-ncr-2026': {
    product: 'ss-welded-mesh', label: 'Welded mesh options',
    fields: ['Stainless grade', 'Clear opening and wire diameter', 'Roll or cut size and quantity', 'Delivery PIN code'],
    related: ['ss-304-vs-201-welded-mesh-which-to-buy', 'welded-mesh-which-of-the-five-openings']
  },
  'how-to-calculate-wire-mesh-quantity-for-project': {
    fields: ['Product or application', 'Dimensions and quantity', 'Grade or finish if known', 'Delivery PIN code'],
    related: ['custom-cut-wire-mesh-perforated-sheet-noida-moq-lead-time', 'chain-link-fence-cost-per-sqft-noida-2026']
  },
  'custom-cut-wire-mesh-perforated-sheet-noida-moq-lead-time': {
    fields: ['Material and finish', 'Finished sizes and quantity', 'Hole size or pattern if needed', 'Delivery PIN code and required date'],
    related: ['how-to-order-a-perforated-sheet-pattern', 'corrugated-perforated-sheet-4x8-4x10-4x12']
  },
  'corrugated-perforated-sheet-4x8-4x10-4x12': {
    product: 'corrugated-perforated', label: 'Corrugated perforated sheets', project: 'perforated-corrugated-sheets',
    fields: ['Material and thickness', 'Hole diameter', 'Finished length and quantity', 'Delivery PIN code and required date'],
    related: ['acoustic-perforated-gi-sheet-gauges', 'custom-cut-wire-mesh-perforated-sheet-noida-moq-lead-time']
  }
};

for (const post of require('./blog/scheduled')) {
  if (!post.buyingGuide) continue;
  profiles[post.slug] = {
    ...post.buyingGuide,
    fields: ['Application', 'Material and dimensions', 'Quantity', 'Delivery PIN code'],
    related: Object.keys(profiles).filter(slug => profiles[slug].product === post.buyingGuide.product).slice(0, 3)
  };
}

const guideGroups = [
  { title: 'For contractors and business buyers', slugs: [
    'chain-link-fence-cost-per-sqft-noida-2026',
    'custom-cut-wire-mesh-perforated-sheet-noida-moq-lead-time',
    'corrugated-perforated-sheet-4x8-4x10-4x12',
    'ss-welded-mesh-price-per-sqft-delhi-ncr-2026'
  ] },
  { title: 'For homes and small orders', slugs: [
    'bird-mesh-vs-bird-spikes-for-balconies',
    'door-machhar-jali-14x14-widths',
    'how-to-calculate-wire-mesh-quantity-for-project'
  ] }
];

module.exports = { profiles, guideGroups };

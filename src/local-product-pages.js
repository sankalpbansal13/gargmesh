const products = {
  '3d-fence': {
    category: '3d-fence', name: '3D V-Bend Fence Panels',
    cities: ['gurugram'], indexable: true,
    intro: 'Garg Industrial Mesh supplies 3D V-bend welded mesh fence panels to builders, civil contractors and facility teams in Gurugram (Gurgaon) and Manesar. Request panels for existing posts or a complete kit with posts, clamps and fasteners.',
    prompt: 'Panels only or complete kit, fence run, height, corners and gates, quantities, finish and delivery PIN',
    detail: 'For a plot boundary along Dwarka Expressway or a factory perimeter in IMT Manesar, list each straight fence run and mark corners, ends and gates on the site drawing. For replacements, share the clear distance between existing posts and a photo of the fixing. We confirm panel sizes, finish, hardware and availability on quote.',
    faqs: [
      { q: 'Can I order fence panels with posts and clamps for a Gurgaon site?', a: 'Yes. Request the complete mounting kit for a new fence, or panels only if your existing posts and fittings are compatible. Share the layout and mounting surface so the quote can specify posts, clamps and fasteners.' },
      { q: 'Can I get a quote from a drawing or bill of quantities?', a: 'Yes. Share a drawing or bill of quantities reference, the run length and height, gate openings, your delivery PIN and required date. If mesh opening, wire diameter or finish is specified, include it in the enquiry.' }
    ],
    project: 'metro-fencing', projectLabel: '3D welded fence panel supply at Karkarduma Metro Station, Delhi'
  },
  'perforated-sheet': {
    category: 'perforated-ms-gi-ss-al', name: 'Perforated Metal Sheets',
    intro: 'Compare hole patterns and materials for fabrication, guarding and screening. Specify the hole diameter, pitch, sheet thickness and blank edges before requesting a price.',
    prompt: 'Pattern or hole diameter, pitch, material, sheet thickness, dimensions, quantity and delivery site',
    detail: 'For fabrication, share a drawing or describe the required unperforated margins. Confirm the material grade and whether the sheet needs cutting before the order is placed.',
    faqs: [
      { q: 'How do hole diameter and pitch affect a perforated sheet?', a: 'Hole diameter describes the opening; pitch is the spacing between hole centres. Both affect the pattern and open area, so specify both when matching a screen or guard.' },
      { q: 'What should I check for a cut panel?', a: 'Specify finished length and width, thickness and any solid margins around the perforations. Confirm cutting and edge requirements before placing the order.' }
    ],
    guide: 'custom-cut-wire-mesh-perforated-sheet-noida-moq-lead-time',
    project: 'perforated-corrugated-sheets', projectLabel: 'Corrugated perforated sheet supply example'
  },
  'welded-wire-mesh': {
    category: 'ss-welded-mesh', name: 'Welded Wire Mesh',
    intro: 'Compare square and rectangular welded mesh for guards, partitions and fencing. The opening, wire diameter and roll dimensions determine what to ask for.',
    prompt: 'Opening, wire diameter, material and grade, roll width and length, quantity and delivery site',
    detail: 'Compare quotations using the actual wire diameter as well as the mesh opening. For a replacement order, share the existing roll dimensions and a sample or photograph.',
    faqs: [
      { q: 'How should I compare welded mesh quotations?', a: 'Compare the opening, wire diameter in millimetres, material and grade, and roll or panel dimensions. A matching gauge name alone may not establish that two offers have the same diameter.' },
      { q: 'When should I specify a stainless steel grade?', a: 'State the required grade when your application or order specifies one. Confirm the material and any supporting documentation with GARG before purchase.' }
    ],
    guide: 'ss-welded-mesh-price-per-sqft-delhi-ncr-2026',
    project: 'metro-fencing', projectLabel: 'Welded fence panel supply at Karkarduma Metro'
  },
  'expanded-metal-mesh': {
    category: 'expanded-mesh', name: 'Expanded Metal Mesh',
    intro: 'Explore expanded metal patterns for screens and guards. Each sheet is slit and stretched to form a diamond mesh.',
    prompt: 'Pattern name, material, sheet dimensions, thickness, strand width, quantity and delivery site',
    detail: 'Confirm the short-way and long-way diamond measurements and strand dimensions with GARG before ordering. A sample or drawing helps match an existing pattern.',
    faqs: [
      { q: 'What dimensions matter when matching expanded mesh?', a: 'Provide the sheet size and thickness, the diamond dimensions in both directions and strand width. Send a sample or drawing and ask GARG to confirm the measurement convention.' },
      { q: 'How do I select a pattern for a guard or screen?', a: 'Start with the required material, opening and sheet dimensions, then check the pattern against the application with the person specifying the guard or screen.' }
    ]
  },
  'chain-link-fencing': {
    category: 'chain-link-mesh', name: 'Chain Link Fencing Mesh',
    intro: 'Compare chain link openings for boundary and site fencing. Measure fence height and total run before selecting the mesh.',
    prompt: 'Diamond opening, wire diameter, material or coating, fence height, total run, quantity and delivery site',
    detail: 'The clear diamond opening, wire diameter, roll height and coating affect the mesh required. Ask separately about posts, fittings and installation if these are needed.',
    faqs: [
      { q: 'How do I work out what to ask for when fencing a boundary?', a: 'Measure the total fence run and required height, then specify the clear diamond opening, wire diameter and finish. Include gates, corners and installation requirements separately.' },
      { q: 'What should be compared between GI and coated chain link?', a: 'Check the base wire, coating or finish, clear opening, wire diameter and roll dimensions. Confirm the details and colour with GARG for the specific order.' }
    ],
    guide: 'chain-link-box-size-2-3-4-inch',
    project: 'chain-link-orders', projectLabel: 'Chain-link mesh supply example'
  }
};

const cities = {
  delhi: {
    name: 'Delhi', label: 'Delhi',
    delivery: 'For Delhi deliveries, share the site locality, PIN code and unloading requirements. Access and delivery timing can vary by site, so confirm freight and dispatch when requesting a quotation.',
    application: 'For workshop orders, include cutting requirements and delivery access along with the dimensions of each piece.',
    localities: ['okhla-industrial-area-delhi', 'mayapuri-delhi', 'naraina-delhi'],
    orderNotes: {
      'perforated-sheet': 'For a fabrication order to Okhla or Mayapuri, list each finished panel size and its solid edge margins. Include the vehicle access and unloading point with your enquiry.',
      'welded-wire-mesh': 'For a workshop delivery to Okhla or Naraina, distinguish full rolls from cut panels and list the quantity of each opening and wire diameter.',
      'expanded-metal-mesh': 'For a guard or screen order to a Delhi workshop, send the pattern name, intended finished size and a drawing or sample. Ask the supplier to confirm both diamond dimensions before cutting.',
      'chain-link-fencing': 'For a Delhi boundary site, measure each fence run and height separately. Mention the delivery entrance and whether posts or installation are part of your requirement.'
    }
  },
  gurugram: {
    name: 'Gurugram', label: 'Gurgaon & Gurugram',
    delivery: 'For Gurugram, Gurgaon or Manesar deliveries, share your site address, PIN code and unloading requirements. GARG supplies from Sector 9, Noida; confirm freight and dispatch for your order.',
    application: 'For factory or project deliveries to areas such as Udyog Vihar and IMT Manesar, include site access details and your required delivery date.',
    localities: ['udyog-vihar-gurugram', 'imt-manesar-gurugram', 'sector-37-18-gurugram'],
    orderNotes: {
      'perforated-sheet': 'For a panel order to Udyog Vihar or Sector 37, separate full-sheet quantities from finished panel sizes. Include thickness, hole pattern, edge margins and the receiving address.',
      'welded-wire-mesh': 'For an IMT Manesar factory order, list each roll width and length with its opening, wire diameter and grade. Share the site receiving requirements and preferred date for confirmation.',
      'expanded-metal-mesh': 'For an industrial screen in Gurugram, describe whether the mesh replaces an existing panel and supply its overall size. A sample or drawing helps confirm the pattern and diamond measurements.',
      '3d-fence': 'For sites in Udyog Vihar, Sector 37 or Manesar, include the delivery gate, receiving hours and any unloading restrictions. For a phased project, list the quantity and required date for each delivery.',
      'chain-link-fencing': 'For a Gurugram or Manesar plot boundary, provide the total run, fence height and proposed mesh opening. State whether the enquiry covers mesh alone or also needs posts and installation.'
    }
  }
};

module.exports = { products, cities };

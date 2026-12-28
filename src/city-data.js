// Unique, localized content for each city landing page to avoid thin/duplicate content.
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const cities = {
  'Noida': {
    slug: 'noida',
    intro: "Garg Industrial Mesh is a wholesale supplier based at G-25, G Block, Sector 9, Noida. We supply welded wire mesh, perforated sheets, fencing and netting for workshops, contractors and bulk project orders across Noida.",
    sectors: "Sector 1 to Sector 82, including Sector 9, 18, 62, 63, 68, 12, 10, 2, 16, 50, 51, 57, 58, 60, 65, 71, 74, 75, 78, 132, 135, 137, 141, 143, 144, 150, 151, 152, 153, 168, Expressway sectors and Noida Extension (Greater Noida West).",
    landmarks: "Near Noida Sector 18 Atta Market, Sector 62 industrial belt, Sector 63 electronics manufacturing hub, Sector 68 and 132 along the Noida-Greater Noida Expressway, Sector 135 IT corridor, and the Yamuna Expressway industrial zone.",
    delivery: "Same-day dispatch from Sector 9 may be available for in-stock items, depending on order timing, destination and stock availability. Share your Noida sector and PIN to confirm collection, freight and dispatch on your quote.",
    faq: [
      { q: "Where is Garg Industrial Mesh located in Noida?", a: "Visit G-25, G Block, Sector 9, Noida 201301 during business hours. Call 9910238277 to confirm availability." },
      { q: "Do you deliver wire mesh to all Noida sectors?", a: "Share your product, size, quantity and delivery PIN for a quote." },
      { q: "Can I buy SS 304 welded mesh in bulk for a Sector 62 factory project?", a: "Yes. Share the stainless grade, mesh opening, wire diameter and quantity for your Sector 62 order." }
    ]
  },
  'Greater Noida': {
    slug: 'greater-noida',
    intro: "Garg Industrial Mesh supplies industrial wire mesh, perforated sheets, chain link fencing, bird & monkey spikes and construction net across Greater Noida and Greater Noida West (Noida Extension).",
    sectors: "Greater Noida sectors Alpha, Beta, Gamma, Delta, Eta, Zeta, Mu, Pi, Sigma, Omicron, Knowledge Park 1–5, Pari Chowk area, Surajpur, Kasna, Ecotech 1–3 industrial areas, Taj Highway belt, and Greater Noida West sectors 1, 2, 3, 4, 10, 16, Tech Zone.",
    landmarks: "Near Pari Chowk, Knowledge Park educational hub, Ecotech 1 & 3 industrial estates, Gautam Buddha University, Yamuna Expressway junction, and the Surajpur–Kasna manufacturing belt.",
    delivery: "Include the sector or industrial estate and delivery PIN for Greater Noida or Greater Noida West. Confirm dispatch and freight with your quote.",
    faq: [
      { q: "Do you deliver mesh to Greater Noida West (Noida Extension)?", a: "We deliver across Greater Noida West sectors and the Tech Zone. Share your product, size, quantity and delivery PIN for a quote." },
      { q: "Can you supply chain link fencing for a plot near Ecotech 3?", a: "Yes. Share the clear diamond opening, wire diameter, fence height, total run and delivery PIN for an Ecotech 1–3 quote." },
      { q: "Is bird mesh available for Greater Noida high-rise apartments?", a: "Share the opening width, height and number of openings for a bird net quote." }
    ]
  },
  'Delhi': {
    slug: 'delhi',
    intro: "Garg Industrial Mesh supplies wire mesh, perforated sheets and fencing from Noida for bulk and project orders across Delhi. Fabricators and contractors in Okhla, Mayapuri and other industrial areas can request a wholesale quote for their required SS, GI or MS specifications.",
    sectors: "Okhla Industrial Area, Mayapuri, Wazirpur, Jhandewalan, Najafgarh, Narela, Bawana, Patparganj, Shahdara, Karawal Nagar, Mangolpuri, GT Karnal Road, Alipur, and all major Delhi localities.",
    landmarks: "Near Okhla Phase 1 & 2 industrial estates, Mayapuri metal market, Wazirpur stainless steel market, Bawana and Narela industrial areas, and the GT Karnal Road wholesale belt.",
    delivery: "Same-day dispatch from Noida may be available for in-stock items, depending on order timing, destination and stock availability. Include the Delhi locality, site PIN and unloading requirements so freight and dispatch timing can be confirmed on your quote.",
    faq: [
      { q: "Do you deliver wire mesh to Okhla and Mayapuri industrial areas?", a: "We regularly deliver welded mesh, perforated sheet and wire mesh to Okhla Phase 1 & 2 and Mayapuri. Share your product, size, quantity and delivery PIN for a quote." },
      { q: "Can I get MS perforated sheets in 4x8 ft for a Delhi fabrication job?", a: "Share the hole size, pitch, thickness, finished sheet dimensions, solid margins and quantity for your Delhi fabrication quote." },
      { q: "Do you supply monkey spikes for Delhi residential societies?", a: "Ask for clear polycarbonate monkey spike strips and share the length and width of the target surface." }
    ]
  },
  'Ghaziabad': {
    slug: 'ghaziabad',
    intro: "Garg Industrial Mesh supplies industrial wire mesh, perforated sheets, chain link fence, welded mesh and bird & monkey spikes across Ghaziabad — including the major industrial clusters of Sahibabad, Site 4 and Site 5. We serve the city's fabricators, factories and builders with genuine-grade SS, GI and MS mesh.",
    sectors: "Sahibabad Industrial Area, Site 4, Site 5, Mohan Nagar, Rajendra Nagar, Indirapuram, Vaishali, Kaushambi, Vasundhara, Loni, Modi Nagar, Dasna, Muradnagar, Hapur Road and Ghaziabad city centre.",
    landmarks: "Near Sahibabad and Site 4 industrial estates, Mohan Nagar, Rajendra Nagar, Indirapuram–Vaishali residential belt, and the Hapur Road manufacturing corridor.",
    delivery: "Share the delivery PIN and whether the drop is at a workshop, project site or residential building to confirm freight and dispatch.",
    faq: [
      { q: "Do you deliver welded mesh to Sahibabad Industrial Area?", a: "Call 9910238277 to confirm stock and timing. Send the mesh opening, wire diameter, quantity and delivery PIN for a quote." },
      { q: "Can I get construction safety net for a high-rise in Indirapuram?", a: "Yes. Construction net for Indirapuram, Vaishali and Kaushambi is a 3 m × 50 m roll in 50, 75 or 90 GSM. Pick the GSM for the coverage you need." },
      { q: "Do you supply GI welded mesh for poultry farms near Hapur Road?", a: "Yes. We supply rust-resistant GI welded mesh in multiple opening sizes for poultry farms and boundary fencing across the Hapur Road and Muradnagar belt." }
    ]
  },
  'Faridabad': {
    slug: 'faridabad',
    intro: "Garg Industrial Mesh supplies wire mesh, perforated sheets, welded mesh, chain link fencing and safety spikes across Faridabad — including the large NIT and Sector 24–31 industrial belts.",
    sectors: "NIT Faridabad, Sector 24, 27, 28, 29, 30, 31, 37, 58, 59, 63, 64, 65, 66, 67, 68, Industrial Model Township (IMT), Prithla, Ballabgarh, Surajkund Road and Greater Faridabad.",
    landmarks: "Near NIT Faridabad, IMT Faridabad industrial estate, Ballabgarh industrial cluster, Sector 37, and Greater Faridabad along the KMP Expressway.",
    delivery: "For NIT, IMT and Greater Faridabad deliveries, include the receiving address, order dimensions and preferred date with your quote request.",
    faq: [
      { q: "Do you deliver mesh to IMT Faridabad industrial estate?", a: "IMT Faridabad and the NIT industrial belt are regular delivery zones for us. Share your product, size, quantity and delivery PIN for a quote." },
      { q: "Can you supply SS 304 wire mesh for filtration units in Ballabgarh?", a: "Share the mesh count or aperture, wire diameter, metal grade, roll width and quantity for a Ballabgarh quote." },
      { q: "Do you provide chain link fencing for plots in Greater Faridabad?", a: "Yes. We supply GI and PVC-coated chain link fence to Greater Faridabad and the KMP corridor for plot, farm and factory boundary security." }
    ]
  },
  'Gurugram': {
    slug: 'gurugram',
    intro: "Garg Industrial Mesh supplies wire mesh, perforated sheets, welded mesh, chain link fence, bird & monkey spikes and construction net across Gurugram (Gurgaon) — from the corporate towers of Cyber City and Golf Course Road to the industrial clusters of Udyog Vihar and Manesar. We serve contractors, facility managers and homeowners with genuine-grade mesh.",
    sectors: "Udyog Vihar Phase 1–6, IMT Manesar, Sector 1–57, Cyber City, Golf Course Road, Sohna Road, Dwarka Expressway belt, New Gurgaon, Bawdi, and Manesar industrial model township.",
    landmarks: "Near Udyog Vihar industrial phases, IMT Manesar, DLF Cyber City, Golf Course Road, Sohna Road, and the Dwarka Expressway (Northern Peripheral Road) corridor.",
    delivery: "For Gurugram and Manesar, include your site PIN, receiving hours and any access restrictions to confirm dispatch and freight.",
    faq: [
      { q: "Do you deliver bird spikes to Gurugram high-rise apartments?", a: "Share the ledge dimensions and ask about polycarbonate or stainless steel bird spike strips." },
      { q: "Can you supply perforated sheets for facades in Cyber City projects?", a: "Yes. We supply SS 304 perforated sheet with custom hole patterns for architectural facades and balustrade infill across Cyber City and Golf Course Road projects." },
      { q: "Do you deliver chain link fence to IMT Manesar factories?", a: "Send the fence height, total run, wire specification and delivery PIN for a quote." }
    ]
  }
};

function findBySlug(slug) {
  return Object.values(cities).find(c => c.slug === slug);
}

function findByName(name) {
  return cities[name];
}

module.exports = { cities, findBySlug, findByName, slugify };

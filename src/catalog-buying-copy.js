const perforatedFields = 'Pattern code or hole shape, hole size and pitch, material and grade, thickness, sheet size and solid margins';
const weldedFields = 'Opening width × height, wire diameter in mm, grade or finish, roll or panel size';

function guide(title, intro, ordering, specs, related) {
  return { title, intro, ordering, specs, related };
}

module.exports = {
  'perforated-ms-gi-ss-al': guide(
    'Perforated Metal Sheets',
    'Compare MS, galvanised steel, stainless steel and aluminium patterns by hole size, pitch and open area.',
    'Compare open area within the perforated field. Solid margins reduce the open area across the finished sheet. For a bulk quote, list the finished dimensions, edge margins and quantity of each pattern.',
    perforatedFields,
    ['perforated-copper', 'perforated-brass', 'corrugated-perforated']
  ),
  'perforated-copper': guide(
    'Copper Perforated Sheets',
    'Compare hole patterns in copper for grilles, vents and decorative panels.',
    'Specify the base metal as solid copper if the drawing calls for copper rather than a copper-coloured finish. State the grade and temper if specified, and include the required surface finish.',
    perforatedFields + ', temper and finish',
    ['perforated-brass', 'perforated-ms-gi-ss-al']
  ),
  'perforated-brass': guide(
    'Brass Perforated Sheets',
    'Compare brass hole patterns for grilles, screens and decorative panels.',
    'Specify solid brass if the design calls for brass rather than a brass-coloured finish. Use a sample or finish reference for visible panels, and state the alloy and temper if specified.',
    perforatedFields + ', alloy and finish',
    ['perforated-copper', 'perforated-ms-gi-ss-al']
  ),
  'ss-welded-mesh': guide(
    'Welded Wire Mesh',
    'Compare square and rectangular welded mesh in mild steel, GI, SS 304 and SS 201.',
    'Compare the opening and actual wire diameter together. The 8-gauge rectangular listing is 3 inches wide by 1 inch high with 4 mm wire. For a wholesale quote, specify roll or panel dimensions and the quantity of each mesh size.',
    weldedFields,
    ['powder-coated-welded-mesh', 'chain-link-mesh', 'expanded-mesh']
  ),
  'expanded-mesh': guide(
    'Expanded Metal Mesh',
    'Compare diamond patterns in mild steel, aluminium and stainless steel.',
    'Use a pattern name, sample or drawing to match a panel. Confirm the short and long diamond dimensions, strand width and sheet thickness against the actual sample before ordering.',
    'Pattern name, material, finished size, thickness, strand width and both diamond dimensions to confirm',
    ['ss-welded-mesh', 'perforated-ms-gi-ss-al', 'laser-cut-panels']
  ),
  'chain-link-mesh': guide(
    'Chain Link Fencing Mesh',
    'Compare 2, 3 and 4 inch GI diamond openings and enquire about PVC-coated wire options.',
    'Measure the clear opening inside the diamond and record the fence height and total run. For project orders, list the required roll quantities by height. Confirm opening, wire diameter and roll dimensions for PVC-coated mesh.',
    'Clear diamond opening, GI or PVC-coated wire and colour, wire diameter, fence height, total run and roll length',
    ['3d-fence', 'ss-welded-mesh', 'powder-coated-welded-mesh', 'pvc-plastic-jali']
  ),
  '3d-fence': {
    ...guide(
      '3D V-Bend Welded Mesh Fence Panels',
      'Garg Industrial Mesh supplies 3D V-bend welded mesh fence panels from Noida for builders, civil contractors and project buyers across Delhi NCR. Request panels only or a complete kit with posts, clamps and fasteners.',
      'For a new perimeter, share the length of each straight run, fence height, corners, end points and gate openings. For replacement panels, share the clear span between existing posts and a photo of the current fixings. Include the delivery PIN so supply can be quoted for your site.',
      'Panel width and height, wire diameter in mm, clear mesh opening, coating or colour, and any posts or fittings',
      ['chain-link-mesh', 'powder-coated-welded-mesh', 'barbed-wire']
    ),
    metaTitle: '3D V-Bend Fence Supplier in Noida | Garg Industrial Mesh',
    metaDescription: 'Request 3D welded mesh fence panels or a complete post and clamp kit. Garg Industrial Mesh supplies builders and contractors across Noida and Delhi NCR.',
    quoteFields: [
      {
        name: 'fence_package',
        label: 'Fence package',
        hint: 'The mounting kit can include posts, clamps, nuts, bolts and other fittings. We confirm the parts and quantities for your layout on the quote.',
        options: ['Fence panels only', 'Fence panels + complete mounting kit']
      },
      { name: 'fence_width', label: 'Panel width', hint: 'Include the unit' },
      { name: 'fence_height', label: 'Panel height', hint: 'Include the unit' },
      { name: 'fence_wire', label: 'Wire diameter (mm)' },
      { name: 'fence_aperture', label: 'Clear mesh opening', hint: 'Width × height with unit' },
      { name: 'fence_finish', label: 'Coating or colour' },
      { name: 'fence_fittings', label: 'Posts or fittings', hint: 'Include type and count if known' }
    ]
  },
  'door-machhar-jali': guide(
    'Door and Window Mosquito Mesh',
    'Compare 14 × 14 metal machhar jali options for door and window screens.',
    'Measure each frame opening and check the roll width before ordering. State the material or stainless grade required, and list the number of frames of each size.',
    'Material or grade, frame width and height, number of frames, required roll width or length',
    ['pvc-plastic-jali', 'fine-mesh']
  ),
  'pvc-plastic-jali': guide(
    'PVC Plastic Jali',
    'Browse large mesh virgin, mini hex virgin, RP jali and plastic mosquito mesh.',
    'Choose the mesh pattern for the opening you need to cover. Compare the roll width and length and confirm the colour for your listing. Reference photos show the general pattern where exact variant photos are unavailable.',
    'Listing, mesh pattern, required opening, roll width and length, colour and use',
    ['door-machhar-jali', 'construction-net', 'chain-link-mesh']
  ),
  'bird-spikes': guide(
    'Bird and Pigeon Spikes',
    'Compare polycarbonate and SS 304 bird spike strips for ledges, parapets and signage.',
    'Measure the total ledge run and its usable width. For polycarbonate strips, choose Medium Duty or Heavy Duty on the product page. For multiple sites or bulk orders, list the required lengths by site.',
    'Strip type or duty, ledge length and width, mounting surface and quantity per site',
    ['anti-bird-net', 'monkey-spikes']
  ),
  'monkey-spikes': guide(
    'Polycarbonate Monkey Spikes',
    'View the clear polycarbonate strip and its original product photos.',
    'Measure the total run and width of the intended surface. Share a site photo or drawing when the surface has corners, gaps or changes in width.',
    'Total run, surface width and material, number of strips and site layout',
    ['bird-spikes', 'anti-bird-net']
  ),
  'anti-bird-net': guide(
    'Anti-Bird Netting',
    'Compare bird net rolls and panels by size and colour, including bulk and dealer enquiries.',
    'List the finished width and height of each opening before choosing rolls or panels. For multiple openings or repeat orders, indicate quantity per size and which sizes can be combined into a roll order.',
    'Roll or panel, finished width and height, mesh opening if specified, colour and quantity per size',
    ['bird-spikes', 'door-machhar-jali']
  ),
  'powder-coated-welded-mesh': guide(
    'Powder-Coated Welded Wire Mesh',
    'Compare powder-coated mild steel mesh by opening, wire diameter and finish.',
    'Specify the coating and colour for the welded mesh. If your requirement instead calls for interlocked diamond wire, use the chain link listings. Include a colour code or sample if an exact match matters.',
    weldedFields + ', powder-coat colour or reference',
    ['3d-fence', 'ss-welded-mesh', 'chain-link-mesh']
  ),
  'barbed-wire': guide(
    'Barbed Wire, Concertina and Razor Tape',
    'Browse the separately listed GI barbed wire, concertina coils and razor tape.',
    'State the exact product type or schedule reference in your procurement enquiry. Include the required pack quantity and delivery destination so GARG can confirm supply.',
    'Listed product type or schedule reference, pack quantity and delivery destination',
    ['3d-fence', 'chain-link-mesh', 'powder-coated-welded-mesh']
  ),
  'fine-mesh': guide(
    'Fine Woven Wire Mesh',
    'Compare woven wire cloth for sieving and filtration by mesh count, wire gauge and metal.',
    'State whether the drawing specifies mesh count or a clear aperture. Include the wire diameter or SWG and the weave if it matters. A sample helps when replacing cloth of unknown count or grade.',
    'Mesh count or clear aperture, wire diameter or SWG, weave, metal grade and roll width',
    ['number-perforated', 'door-machhar-jali', 'perforated-ms-gi-ss-al']
  ),
  'number-perforated': guide(
    'Hopper Mesh and Flour Mill Jali',
    'Compare numbered perforated mill screens by hole size and material.',
    'The screen number helps identify the hole pattern. Confirm outside dimensions, thickness, margins and mounting details from the old screen, sample or drawing before ordering a replacement.',
    'Screen number or hole diameter, material, thickness, overall size, margins and fixing details',
    ['fine-mesh', 'perforated-ms-gi-ss-al']
  ),
  'acoustic-perforated': guide(
    'Acoustic Perforated Metal Sheets',
    'Compare the listed perforated GI sheet options and enquire separately about backing materials.',
    'Specify the hole size, open area, thickness and finish for the sheet. If your project specifies an acoustic rating, send the complete assembly specification, including backing and air gap, with the enquiry.',
    'Sheet or backing, hole size and open area, sheet thickness, panel size, finish and assembly requirements',
    ['perforated-ms-gi-ss-al', 'corrugated-perforated']
  ),
  'pop-plaster-jali': guide(
    'POP Plaster Jali',
    'Compare square GI and mild steel plaster mesh in ½, ¾ and 1 inch openings.',
    'Choose the opening specified for the plaster work and confirm the width and length of the roll. For fiberglass tape or mesh, use the fiberglass listings.',
    'Square opening, GI or mild steel, required roll width and length, coverage',
    ['fiber-mesh', 'chicken-mesh']
  ),
  'fiber-mesh': guide(
    'Fiberglass Plaster Mesh',
    'Compare fiberglass mesh by GSM and width for joints and wider surface reinforcement.',
    'Start with the required GSM and width. Compare narrow tape for joint coverage with wider mesh for larger surfaces, and check the specification used by your plaster or coating system.',
    'Required GSM, width and length, coverage and plaster or coating system',
    ['pop-plaster-jali', 'construction-net']
  ),
  'construction-net': guide(
    'Construction Debris Netting',
    'Compare 50, 75 and 90 GSM construction net in 3 m × 50 m rolls for site screening.',
    'Share the scaffold coverage, overlap and roll count required for dust or debris screening. This catalogue listing provides no fall-arrest rating.',
    'GSM, area to cover, approximate overlap, roll count and intended screening use',
    ['pvc-plastic-jali', 'fiber-mesh']
  ),
  'chicken-mesh': guide(
    'Hexagonal Chicken Mesh (Murga Jali)',
    'View GI chicken mesh, also called murga jali, for poultry enclosures and screening.',
    'Check the clear hexagonal opening, wire diameter and roll width. Send the enclosure dimensions or a sample if matching an existing roll.',
    'Hexagonal opening, wire diameter, roll width and length, coverage',
    ['pop-plaster-jali', 'pvc-plastic-jali']
  ),
  'corrugated-perforated': guide(
    'Corrugated Perforated Sheets',
    'Compare perforated corrugated panels for screens, shading and cladding.',
    'Confirm the corrugation profile, finished width and length, hole pattern and sheet material. For a replacement, share the original profile or a section drawing, including how adjacent sheets meet.',
    'Corrugation profile, finished width and length, hole size and pitch, material, thickness and finish',
    ['perforated-ms-gi-ss-al', 'acoustic-perforated', 'laser-cut-panels']
  ),
  'laser-cut-panels': guide(
    'Laser-Cut Metal Panels',
    'Browse CAD pattern previews and photographed formed metal samples for screens, panels and facades.',
    'Reference the design name or send a drawing with the panel size, intended material and finish. Confirm thickness, availability and mounting requirements for the project before approving a sample.',
    'Pattern name or drawing reference, panel dimensions, intended material, thickness, finish and application',
    ['expanded-mesh', 'corrugated-perforated', 'perforated-ms-gi-ss-al']
  )
};

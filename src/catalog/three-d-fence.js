const { hub, sku } = require('./helpers');

function buildCategory() {
  const panel = sku({
    slug: 'v-bend-welded-panel',
    name: '3D V-Bend Welded Fence Panel',
    short_desc: 'Rigid welded wire fencing with formed V-bends',
    description: 'Welded wire fence panel with horizontal V-bends formed into the mesh. Confirm the panel dimensions, clear mesh opening, wire diameter and finish on the quote.',
    applications: 'Site boundaries and perimeter fencing',
    faqs: [
      {
        q: 'How does 3D fencing differ from flat welded mesh or chain link?',
        a: 'A 3D fence uses rigid welded panels with V-shaped folds. Flat welded mesh has no formed folds. Chain link uses interwoven diamond-shaped wire and is commonly supplied in rolls.'
      },
      {
        q: 'What information should I send for a fence quote?',
        a: 'Send the panel width and height, wire diameter, clear mesh opening, coating or colour, panel count and delivery PIN. If you only know the total fence run and height, include those in the enquiry.'
      },
      {
        q: 'Can I request posts and fittings in the same quote?',
        a: 'Choose fence panels only if you already have compatible supports. For a new installation, choose panels with a complete mounting kit. Share your layout so GARG can quote the right posts, clamps, nuts, bolts and other fittings.'
      }
    ],
    meta_title: '3D V-Bend Fence Panel Quote | Garg Industrial Mesh',
    meta_description: 'Request a project quote for green 3D V-bend welded panels, posts, clamps and fittings from Garg Industrial Mesh. Share your fence run, height and Delhi NCR delivery PIN.',
    sort_order: 1
  });

  return hub({
    slug: '3d-fence',
    name: '3D Fence',
    short_desc: panel.short_desc,
    description: panel.description,
    meta_title: '3D Fence Panels in Noida | GARG',
    meta_description: 'Browse 3D welded V-bend fencing and request a panel quote from Garg Industrial Mesh in Noida.',
    sort_order: 23,
    featured: false,
    group: 'fencing',
    designs: [panel]
  });
}

module.exports = { buildCategory };

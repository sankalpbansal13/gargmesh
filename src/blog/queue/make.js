function make(o) {
  const body = o.body.slice();
  if (!body.some((line) => String(line).includes('9910238277'))) {
    body.push('Sector 9, Noida. 9910238277.');
  }
  return {
    slug: o.slug,
    title: o.title,
    author: 'Garg Industrial Mesh Team',
    excerpt: o.excerpt,
    meta_description: o.desc,
    meta_keywords: o.kw,
    tldr: o.tldr,
    body,
    faq: o.faq.map((f) => ({ q: f[0], a: f[1] }))
  };
}

module.exports = { make };

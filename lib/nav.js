// Menu structure. Each group: { title, href, links: [[label, href]] }
const c = (path, query) => `/collections/${path}${query ? '?' + query : ''}`;
const byGender = (gender, extra, list) => list.map(([label, slug]) => [label, c(slug, `gender=${gender}${extra}`)]);
const group = (title, href, links) => ({ title, href, links });

const MEN_SHOES = [['Sandals', 'sandals'], ['Slippers', 'slippers'], ['Sliders', 'sliders'], ['Sports Shoes', 'sports-shoes'], ['Flip Flop', 'flip-flop'], ['Casual Shoes', 'casual'], ['Loafers', 'loafers'], ['Formal Shoes', 'formal'], ['Peshawari', 'peshawari']];
const WOMEN_SHOES = [['Slippers', 'slippers'], ['Sandals', 'sandals'], ['Sliders', 'sliders'], ['Loafers', 'loafers'], ['Casual Shoes', 'casual'], ['Court Shoes', 'court-shoes'], ['Boots', 'boots']];

export const NAV = [
  {
    label: 'Friday Sale', href: c('sale'), sale: true,
    groups: [
      group('Discounts', c('sale'), [['10% Off or more', c('sale', 'discount=10')], ['20% Off or more', c('sale', 'discount=20')]]),
      group('Men', c('sale', 'gender=MEN'), byGender('MEN', '&sale=1', MEN_SHOES.slice(0, 7))),
      group('Women', c('sale', 'gender=WOMEN'), byGender('WOMEN', '&sale=1', WOMEN_SHOES.slice(0, 5))),
      group('Kids', c('sale', 'gender=KIDS'), byGender('KIDS', '&sale=1', [['Peshawari', 'peshawari'], ['Sandals', 'sandals']])),
      group('Accessories', c('accessories', 'sale=1'), [['Wallets', c('wallets', 'sale=1')]]),
    ],
  },
  {
    label: 'New In', href: c('new-arrivals'),
    groups: [
      group('Men', c('new-arrivals', 'gender=MEN'), byGender('MEN', '&new=1', [['Sliders', 'sliders'], ['Loafers', 'loafers'], ['Sports Shoes', 'sports-shoes'], ['Sneakers', 'sneakers']])),
      group('Women', c('new-arrivals', 'gender=WOMEN'), byGender('WOMEN', '&new=1', [['Slippers', 'slippers'], ['Sliders', 'sliders'], ['Sneakers', 'sneakers'], ['Bags', 'bags']])),
      group('Fragrances', c('fragrances'), [['For Her', c('perfumes', 'gender=WOMEN')], ['For Him', c('perfumes', 'gender=MEN')]]),
      group('Accessories', c('accessories'), [['Belts', c('belts')], ['Insoles', c('insoles')]]),
      group('Collections', c('all'), [['Skoolers', c('skoolers')], ['Summer Edit', c('summer-edit')], ['Xceed', c('xceed')]]),
    ],
  },
  {
    label: 'Men', href: c('men'),
    groups: [
      group('Shoes', c('men'), byGender('MEN', '', MEN_SHOES)),
      group('Collections', c('all'), [['Xceed', c('xceed')], ['Ecosole', c('ecosole')], ['Flex', c('flex')]]),
      group('Featured', c('men'), [['New Arrivals', c('new-arrivals', 'gender=MEN')], ['Best Sellers', c('best-sellers', 'gender=MEN')]]),
      group('Accessories', c('accessories', 'gender=MEN'), [['Wallets', c('wallets')], ['Socks', c('socks')], ['Belts', c('belts')]]),
      group('Fragrances', c('fragrances', 'gender=MEN'), [['Perfumes', c('perfumes', 'gender=MEN')]]),
    ],
  },
  {
    label: 'Women', href: c('women'),
    groups: [
      group('Shoes', c('women'), byGender('WOMEN', '', WOMEN_SHOES)),
      group('Bags', c('bags'), [['All Bags', c('bags')]]),
      group('Fragrances', c('fragrances', 'gender=WOMEN'), [['Perfumes', c('perfumes', 'gender=WOMEN')], ['Body Mists', c('body-mists')]]),
      group('Accessories', c('accessories', 'gender=WOMEN'), [['Socks', c('socks')]]),
      group('Collections', c('all'), [['Xceed', c('xceed')], ['Summer Edit', c('summer-edit')]]),
    ],
  },
  {
    label: 'Kids', href: c('kids'),
    groups: [
      group('Shoes', c('kids'), [['Peshawari', c('peshawari', 'gender=KIDS')], ['Sandals', c('sandals', 'gender=KIDS')], ['School Shoes', c('school-shoes')]]),
      group('Featured', c('kids'), [['Skoolers', c('skoolers')], ['New Arrivals', c('new-arrivals', 'gender=KIDS')]]),
      group('Accessories', c('accessories', 'gender=KIDS'), [['Socks', c('socks')]]),
    ],
  },
  {
    label: 'Accessories', href: c('accessories'),
    groups: [group('Accessories', c('accessories'), [['Bags', c('bags')], ['Wallets', c('wallets')], ['Belts', c('belts')], ['Socks', c('socks')], ['Shoe Care', c('shoe-care')], ['Insoles', c('insoles')]])],
  },
  {
    label: 'Fragrances', href: c('fragrances'),
    groups: [
      group('Men', c('fragrances', 'gender=MEN'), [['Perfumes', c('perfumes', 'gender=MEN')]]),
      group('Women', c('fragrances', 'gender=WOMEN'), [['Perfumes', c('perfumes', 'gender=WOMEN')], ['Body Mists', c('body-mists')]]),
    ],
  },
];

// pages that bundle several categories; they disappear when all their categories do
const BUNDLES = { accessories: ['bags', 'wallets', 'belts', 'socks', 'shoe-care', 'insoles'], fragrances: ['perfumes', 'body-mists'] };
const slugOf = (href) => href.match(/^\/collections\/([^/?#]+)/)?.[1];

// The menu without hidden items, or any link to a category the visitor's country may not see.
export function filterNav(menu, hiddenSlugs) {
  const hidden = new Set(hiddenSlugs);
  Object.entries(BUNDLES).forEach(([page, slugs]) => slugs.every((s) => hidden.has(s)) && hidden.add(page));
  const ok = (href) => !hidden.has(slugOf(href));
  return menu.filter((item) => !item.hidden && ok(item.href))
    .map((item) => ({
      ...item,
      hadColumns: item.groups.length > 0,
      groups: item.groups
        .map((g) => ({ ...g, href: ok(g.href) ? g.href : item.href, links: g.links.filter(([, href]) => ok(href)) }))
        .filter((g) => g.links.length),
    }))
    // an item made without columns is a plain link; one whose columns are all unavailable is dropped
    .filter((item) => item.groups.length || !item.hadColumns);
}

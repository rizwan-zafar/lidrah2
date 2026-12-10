require('@next/env').loadEnvConfig(process.cwd(), true);
const { PrismaClient } = require('@prisma/client');
const { createAdapter } = require('../lib/db-adapter.cjs');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient({ adapter: createAdapter() });

const IMG = '/placeholder.svg';
const SHAPES = {
  Sneakers: 'sneaker', Casual: 'sneaker', 'Sports Shoes': 'sneaker', 'School Shoes': 'formal', Formal: 'formal',
  Loafers: 'formal', 'Court Shoes': 'formal', Peshawari: 'sandal', Sandals: 'sandal', Slippers: 'slider',
  Sliders: 'slider', 'Flip Flop': 'slider', Boots: 'boot', Bags: 'bag', Wallets: 'wallet', Belts: 'belt',
  Socks: 'socks', 'Shoe Care': 'care', Insoles: 'insole', Perfumes: 'bottle', 'Body Mists': 'bottle',
};
const TONES = ['Black', 'Brown', 'Tan', 'Navy', 'Grey'];
// placeholder artwork created by scripts/generate-art.js
const art = (cat, tone) => ['', '-b', '-c', '-d'].map((v) => `/art/${SHAPES[cat]}-${tone.toLowerCase()}${v}.svg`);
// stock photos (see public/photos/CREDITS.md); anything not listed keeps its drawing
const photos = require('./photos.json');
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const categories = [
  'Sneakers', 'Casual', 'Formal', 'Sandals', 'Slippers', 'Sliders', 'Sports Shoes',
  'Loafers', 'Peshawari', 'Boots', 'Court Shoes', 'Flip Flop', 'School Shoes',
  'Bags', 'Wallets', 'Belts', 'Socks', 'Shoe Care', 'Insoles', 'Perfumes', 'Body Mists',
];

const collections = [
  ['Xceed', 'High-performance athleisure for everyday movement.'],
  ['Ecosole', 'Sustainably made, built for comfort.'],
  ['Flex', 'Flexible soles that move with you.'],
  ['Skoolers', 'Back-to-school essentials for kids.'],
  ['Summer Edit', 'Light, breathable pairs for the warm season.'],
];

const ONE_SIZE = 'One Size';
const noSizeCat = (cat) => ['Bags', 'Wallets', 'Belts', 'Socks', 'Shoe Care', 'Insoles', 'Perfumes', 'Body Mists'].includes(cat);
const sizesFor = (g, cat) => {
  if (noSizeCat(cat)) return [ONE_SIZE];
  if (g === 'WOMEN') return ['36', '37', '38', '39', '40', '41'];
  if (g === 'KIDS') return ['26', '28', '30', '32', '34'];
  return ['40', '41', '42', '43', '44', '45'];
};

// [name, category, gender, price, comparePrice, flags, collection]
const products = [
  ['Aero Runner', 'Sports Shoes', 'MEN', 6559, 8199, 'bn', 'Xceed'],
  ['Pace Trainer', 'Sneakers', 'MEN', 5999, null, 'n', 'Xceed'],
  ['Street Knit', 'Sneakers', 'MEN', 6299, 7899, 'b', 'Flex'],
  ['Oxford Classic', 'Formal', 'MEN', 6879, 8599, 'b', null],
  ['Derby Heritage', 'Formal', 'MEN', 7299, null, 'f', null],
  ['Moccasin Driver', 'Loafers', 'MEN', 7439, 9299, 'b', null],
  ['Tassel Loafer', 'Loafers', 'MEN', 6999, null, 'n', null],
  ['Trail Walker', 'Casual', 'MEN', 5499, 6999, 'f', 'Ecosole'],
  ['Everyday Casual', 'Casual', 'MEN', 4899, null, '', 'Ecosole'],
  ['Peshawari Chappal', 'Peshawari', 'MEN', 3999, null, 'f', null],
  ['Cloud Slider', 'Sliders', 'MEN', 2499, 2999, 'bn', 'Summer Edit'],
  ['Sport Slider', 'Sliders', 'MEN', 2299, null, 'n', 'Summer Edit'],
  ['Leather Sandal', 'Sandals', 'MEN', 3599, 4499, 'f', 'Summer Edit'],
  ['Home Slipper', 'Slippers', 'MEN', 1899, 2399, '', null],
  ['Beach Flip Flop', 'Flip Flop', 'MEN', 1499, 1899, 'n', 'Summer Edit'],
  ['Breeze Casual', 'Casual', 'WOMEN', 4599, 5699, 'n', 'Flex'],
  ['Court Elegance', 'Court Shoes', 'WOMEN', 5699, null, 'b', null],
  ['Satin Slipper', 'Slippers', 'WOMEN', 2199, 2699, 'n', 'Summer Edit'],
  ['Strap Sandal', 'Sandals', 'WOMEN', 3299, 3999, 'f', 'Summer Edit'],
  ['Soft Slider', 'Sliders', 'WOMEN', 2099, 2599, 'n', 'Flex'],
  ['City Loafer', 'Loafers', 'WOMEN', 4999, 6199, '', null],
  ['Everyday Sneaker', 'Sneakers', 'WOMEN', 5599, 6999, 'bn', 'Xceed'],
  ['Ankle Boot', 'Boots', 'WOMEN', 7999, null, 'f', null],
  ['Structured Tote', 'Bags', 'WOMEN', 8999, null, 'f', null],
  ['Mini Shoulder Bag', 'Bags', 'WOMEN', 6999, 8499, 'n', null],
  ['Skool Peshawari', 'Peshawari', 'KIDS', 2799, 3499, 'n', 'Skoolers'],
  ['Skool Shoe', 'School Shoes', 'KIDS', 3299, null, 'b', 'Skoolers'],
  ['Kids Sandal', 'Sandals', 'KIDS', 2199, 2699, '', 'Summer Edit'],
  ['Leather Wallet', 'Wallets', 'MEN', 2499, 2999, 'b', null],
  ['Classic Belt', 'Belts', 'MEN', 1999, null, '', null],
  ['Comfort Socks (3 pack)', 'Socks', 'UNISEX', 799, null, 'b', null],
  ['Leather Care Kit', 'Shoe Care', 'UNISEX', 1299, null, '', null],
  ['Gel Insole', 'Insoles', 'UNISEX', 699, null, '', null],
  ['Noir Eau de Parfum', 'Perfumes', 'MEN', 3499, null, 'f', null],
  ['Rose Eau de Parfum', 'Perfumes', 'WOMEN', 3699, null, 'f', null],
  ['Vanilla Body Mist', 'Body Mists', 'WOMEN', 1499, null, 'n', null],
];

async function main() {
  const live = process.env.NODE_ENV === 'production' || (await prisma.order.count()) > 0;
  if (live && process.env.ALLOW_DESTRUCTIVE_SEED !== 'yes') {
    throw new Error('Refusing to seed: this deletes products and orders, and this looks like a live store. Set ALLOW_DESTRUCTIVE_SEED=yes to force it.');
  }
  // wipe (idempotent re-seed)
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.category.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.page.deleteMany();
  await prisma.store.deleteMany();
  await prisma.testimonial.deleteMany();

  await prisma.user.upsert({
    where: { email: 'admin@lidrah.com' },
    update: {},
    create: {
      name: 'Lidrah Admin',
      email: 'admin@lidrah.com',
      passwordHash: await bcrypt.hash('Admin@123', 10),
      role: 'ADMIN',
    },
  });

  const catMap = {};
  for (const [i, name] of categories.entries()) {
    catMap[name] = await prisma.category.create({ data: { name, slug: slugify(name), image: photos.categories[slugify(name)] || art(name, TONES[i % TONES.length])[0], sortOrder: i } });
  }
  const colMap = {};
  for (const [name, description] of collections) {
    colMap[name] = await prisma.collection.create({ data: { name, slug: slugify(name), description, image: photos.collections[slugify(name)] || art('Sports Shoes', 'Navy')[2] } });
  }

  let n = 1000;
  for (const [index, [name, cat, gender, price, compare, flags, col]] of products.entries()) {
    // most items come in two colours; products sharing a name are shown as colour options
    const first = TONES[index % TONES.length];
    const single = ['care', 'insole', 'bottle', 'socks'].includes(SHAPES[cat]);
    const photo = photos.products[name];
    const colours = photo ? [photo.color] : single ? [first] : [first, TONES[(index + 2) % TONES.length]];
    for (const [c, colour] of colours.entries()) {
      n += 1;
      await prisma.product.create({
        data: {
          name,
          slug: slugify(`${name}-${colour}-${n}`),
          sku: `LD-${cat.slice(0, 2).toUpperCase()}-${n}`,
          description: `${name} from Lidrah. A cushioned footbed, tidy finishing and a durable build made for everyday wear.`,
          price,
          comparePrice: compare,
          gender,
          images: photo ? photo.image : art(cat, colour).join('\n'),
          color: colour,
          isBestSeller: c === 0 && flags.includes('b'),
          isNew: flags.includes('n'),
          isFeatured: c === 0 && flags.includes('f'),
          categoryId: catMap[cat].id,
          hasSizes: !noSizeCat(cat),
          collections: col ? { connect: [{ id: colMap[col].id }] } : undefined,
          variants: { create: sizesFor(gender, cat).map((size, i) => ({ size, stock: c === 1 && i === 0 ? 0 : 10 })) },
        },
      });
    }
  }

  await prisma.banner.createMany({
    data: [
      { title: 'Friday Sale', subtitle: 'Up to 20% off selected styles', image: photos.banners['Friday Sale'], link: '/collections/sale', position: 'home-hero', sortOrder: 1 },
      { title: 'New Season, New Steps', subtitle: 'Discover the latest arrivals', image: photos.banners['New Season, New Steps'], link: '/collections/new-arrivals', position: 'home-hero', sortOrder: 2 },
    ],
  });

  await prisma.testimonial.createMany({
    data: [
      { name: 'Karam', quote: 'Most comfortable pair I have owned. Sizing was spot on.', image: null },
      { name: 'Amin', quote: 'Genuine leather and great finishing. Delivery in 3 days.', image: null },
      { name: 'Shadab', quote: 'Exchange was hassle free. Will order again.', image: null },
      { name: 'Burki', quote: 'Great value for the quality. Highly recommended.', image: null },
    ],
  });

  await prisma.store.createMany({
    data: [
      { name: 'Lidrah Gulberg', city: 'Lahore', address: 'Main Boulevard, Gulberg III', phone: '+923423360669', hours: 'Mon-Sat 11am - 9pm' },
      { name: 'Lidrah Packages Mall', city: 'Lahore', address: 'Packages Mall, Walton Road', phone: '+923423360669', hours: 'Daily 12pm - 10pm' },
      { name: 'Lidrah Dolmen Mall', city: 'Karachi', address: 'Dolmen Mall Clifton', phone: '+923423360669', hours: 'Daily 12pm - 10pm' },
      { name: 'Lidrah Centaurus', city: 'Islamabad', address: 'The Centaurus Mall, F-8', phone: '+923423360669', hours: 'Daily 12pm - 10pm' },
    ],
  });

  const lorem = '<p>This is placeholder content for Lidrah. Replace it from the admin panel under Pages.</p>';
  const pages = [
    ['Payment Options', 'payment-options', '<h3>Cash on delivery</h3><p>Pay in cash when your parcel arrives. Online payment methods are not available yet.</p>'],
    ['About Lidrah', 'about-lidrah', '<p>Lidrah is a footwear and accessories brand, handcrafted with care. Replace this text with your story.</p>'],
    ['FAQs', 'faqs', '<h3>How long does delivery take?</h3><p>2-5 working days nationwide.</p><h3>Can I exchange?</h3><p>Yes, within 15 days.</p>'],
    ['Return & Exchange', 'return-exchange', lorem],
    ['Shoe Size Guide', 'shoe-size-guide', '<p>EU 40 = 25.5 cm, EU 41 = 26.2 cm, EU 42 = 26.8 cm, EU 43 = 27.5 cm, EU 44 = 28.2 cm.</p>'],
    ['Shipping Policy', 'shipping-policy', lorem],
    ['Claim Policy', 'claim-policy', lorem],
    ['Cancellation Policy', 'cancellation-policy', lorem],
    ['Privacy Policy', 'privacy-policy', lorem],
    ['Terms of Service', 'terms-of-service', lorem],
  ];
  for (const [title, slug, content] of pages) await prisma.page.create({ data: { title, slug, content } });

  const posts = ['How to choose the perfect pair', 'Caring for leather shoes', 'Summer to winter: transitional shoes'];
  for (const title of posts) {
    await prisma.blogPost.create({
      data: { title, slug: slugify(title), excerpt: 'Placeholder excerpt for this article.', content: lorem + lorem, image: photos.blogs[title] || IMG },
    });
  }

  console.log('Seed complete. Admin login: admin@lidrah.com / Admin@123');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());

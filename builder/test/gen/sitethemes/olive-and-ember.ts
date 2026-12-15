import type { SiteSpec } from './types'

/** A Mediterranean restaurant: wood-fired cooking, olive and ember tones, an elegant serif. */
export const oliveAndEmber: SiteSpec = {
  slug: 'olive-and-ember',
  name: 'Olive & Ember',
  version: '1.0.0',
  category: 'restaurant',
  style: 'Mediterranean restaurant, olive green and ember orange',
  description:
    'A wood-fired Mediterranean restaurant: an announcement strip and a centred logo, a warm split hero, the menu highlights as an icon list, the kitchen story in an arch frame, a guest review and a table booking form. Cormorant and Work Sans, self-hosted.',
  tags: ['Restaurant', 'Food', 'Custom Colors', 'Custom Menu', 'Translation Ready', 'Full Width Template'],
  tagline: 'Wood-fired Mediterranean kitchen',
  site: { brand: '#A34525', fontPair: 'elegant', corners: 'soft', headingFont: 'Cormorant', headingWeight: 600, bodyFont: 'Work Sans', bodyWeight: 400 },
  colors: { paper: '#FBF7F0', cream: '#F1EADB', deep: '#26301D', ink: '#2F3B22', text: '#3E4436', muted: '#5A604F', line: '#DED5C2' },
  fonts: {
    heading: { family: 'Cormorant', file: 'cormorant.woff2', weight: '300 700' },
    body: { family: 'Work Sans', file: 'work-sans.woff2', weight: '300 700' },
  },
  media: [
    { id: 'hero', alt: 'A wood-fired oven glowing behind a table set with olives, bread and wine', w: 1600, h: 1200 },
    { id: 'about', alt: 'The open kitchen with copper pans and bunches of herbs', w: 1200, h: 1500 },
    { id: 'table', alt: 'A long table under a pergola with lanterns at dusk', w: 1600, h: 1000 },
  ],
  banner: { kind: 'banner', content: { text: 'Open Tuesday to Sunday from 5 pm · walk-ins welcome at the bar', link: 'Book a table', linkHref: '/reservations/' } },
  nav: { kind: 'nav', design: 'centered-logo', content: { primary: 'Book a table', primaryHref: '/reservations/' } },
  footer: { kind: 'footer', content: { note: '© Olive & Ember · 14 Harbour Lane · Open Tuesday to Sunday, 5 pm to 11 pm' } },
  front: [
    {
      kind: 'hero',
      design: 'split-left',
      band: 'cream',
      padding: 96,
      content: {
        eyebrow: 'Wood-fired Mediterranean kitchen',
        title: 'Slow fire, good olive oil',
        accent: 'and a long table.',
        body: 'Seasonal plates from the coasts of Greece, Turkey and southern Italy, cooked over oak embers and meant for sharing.',
        primary: 'Book a table',
        primaryHref: '/reservations/',
        secondary: 'See the menu',
        secondaryHref: '/menu/',
        image: '{{media:hero}}',
      },
      items: [
        { title: 'Oak-fired oven', text: '' },
        { title: 'Natural wines', text: '' },
        { title: 'Terrace seating', text: '' },
      ],
    },
    {
      kind: 'features',
      design: 'icon-list',
      content: { eyebrow: 'From the menu', title: 'Plates we are known for.', body: 'The menu follows the market. These stay all year because our guests would not let us take them off.' },
      items: [
        { title: 'Ember-roasted aubergine', text: 'Charred whole, finished with tahini, pomegranate and toasted pine nuts.', icon: 'flame' },
        { title: 'Grilled octopus', text: 'Slow-braised, then crisped over the coals with lemon and oregano.', icon: 'droplet' },
        { title: 'Flatbread from the oven', text: 'Baked to order and brushed with our own olive oil and za’atar.', icon: 'sun' },
        { title: 'Lamb shoulder for two', text: 'Twelve hours in the cooling oven, served with herbs and yogurt.', icon: 'utensils' },
      ],
    },
    {
      kind: 'media',
      design: 'arch',
      band: 'cream',
      content: {
        eyebrow: 'Our kitchen',
        title: 'Cooked over fire, the way it was always done.',
        body: 'Every evening we light the oven with oak at three o’clock. By service the embers are ready, and everything from bread to fish passes over them. No gas, no shortcuts, a lot of olive oil.',
        primary: 'Our story',
        primaryHref: '/our-story/',
        image: '{{media:about}}',
        imageSide: 'right',
      },
    },
    {
      kind: 'quote',
      design: 'pull-quote',
      content: {
        quote: 'The aubergine alone is worth the trip. We sat on the terrace until they turned the lanterns off, and nobody wanted to leave.',
        author: 'Selin A.',
        role: 'Dinner guest, July',
      },
    },
    {
      kind: 'cta',
      design: 'image',
      band: 'deep',
      content: {
        title: 'Gather around our long table.',
        body: 'Private dinners for 10 to 24 guests, with a set menu from the fire and wines chosen with you.',
        primary: 'Plan a private dinner',
        primaryHref: '/reservations/',
        secondary: 'Call us',
        secondaryHref: 'tel:+15550144',
        image: '{{media:table}}',
      },
    },
  ],
  pages: [
    {
      key: 'our-story',
      slug: 'our-story',
      title: 'Our story',
      intro: 'Olive & Ember began as a summer supper club in a courtyard. Today it is a forty-seat restaurant built around one oak-fired oven.',
      blocks: [
        {
          kind: 'media',
          design: 'arch',
          band: 'cream',
          content: {
            eyebrow: 'Our story',
            title: 'A supper club that never went home.',
            body: 'We started with twelve guests, one borrowed oven and recipes from our grandmothers on both sides of the Aegean. The guests kept coming back, so we found a room, built a bigger oven and kept the long table.',
            primary: '',
            image: '{{media:about}}',
            imageSide: 'left',
          },
        },
        {
          kind: 'steps',
          design: 'timeline-h',
          content: { eyebrow: 'How a day goes', title: 'From the market to the fire.' },
          items: [
            { title: 'Morning market', text: 'We buy fish, vegetables and herbs from the same growers every day.' },
            { title: 'Lighting the oven', text: 'Oak goes in at three; by six the embers are glowing.' },
            { title: 'Service', text: 'Plates come out to share as they are ready, hot from the fire.' },
          ],
        },
        {
          kind: 'cta',
          band: 'brand',
          content: { title: 'Come and eat with us.', body: 'Book online or call; we keep the bar for walk-ins.', primary: 'Book a table', primaryHref: '/reservations/', secondary: 'See the menu', secondaryHref: '/menu/' },
        },
      ],
    },
    {
      key: 'menu',
      slug: 'menu',
      title: 'Menu',
      intro: 'A short menu that changes with the market. Everything is cooked over oak embers and meant for sharing.',
      blocks: [
        {
          kind: 'features',
          design: 'icon-list',
          band: 'cream',
          content: { eyebrow: 'Tonight', title: 'Small plates and big ones.', body: 'Order two or three plates each and let them come as they are ready.' },
          items: [
            { title: 'Olives, bread and oil · 7', text: 'Warm flatbread, marinated olives and our estate olive oil.', icon: 'sun' },
            { title: 'Ember-roasted aubergine · 14', text: 'Tahini, pomegranate, pine nuts and mint.', icon: 'flame' },
            { title: 'Grilled octopus · 22', text: 'Lemon, oregano and fava purée.', icon: 'droplet' },
            { title: 'Whole sea bream · 29', text: 'Grilled on the bone with fennel and capers.', icon: 'utensils' },
            { title: 'Lamb shoulder for two · 58', text: 'Twelve-hour roast, yogurt, herbs and flatbread.', icon: 'flame' },
            { title: 'Honey and orange semolina cake · 9', text: 'With thick yogurt and pistachios.', icon: 'heart' },
          ],
        },
        {
          kind: 'quote',
          design: 'pull-quote',
          content: { quote: 'Order the flatbread twice. You will want the second one for the last of the sauces.', author: 'Our head chef', role: 'Advice to first-timers' },
        },
      ],
    },
    {
      key: 'reservations',
      slug: 'reservations',
      title: 'Reservations',
      intro: 'Book a table for up to eight guests online. For larger groups and private dinners, write to us and we will plan it together.',
      blocks: [
        {
          kind: 'form',
          design: 'booking',
          band: 'cream',
          content: {
            eyebrow: 'Reservations',
            title: 'Book a table.',
            body: 'Tables for up to eight guests. We hold a table for fifteen minutes; call us if you are running late.',
            primary: 'Request a table',
            nameLabel: 'Your name',
            emailLabel: 'Email',
            dateLabel: 'Date',
            timeLabel: 'Time',
            hours: 'Tuesday to Sunday, 5 pm to 11 pm',
            phone: '+1 555 0144',
          },
        },
      ],
    },
  ],
  notFound: [
    { kind: 'text', align: 'center', content: { title: 'This table is empty', body: 'The page you were looking for is not on the menu any more.' } },
    { kind: 'cta', band: 'brand', content: { title: 'Still hungry?', body: 'The menu and the booking form are one click away.', primary: 'See the menu', primaryHref: '/menu/', secondary: 'Back to the home page', secondaryHref: '/' } },
  ],
  menus: {
    primary: [
      { title: 'Menu', page: 'menu' },
      { title: 'Our story', page: 'our-story' },
      { title: 'Reservations', page: 'reservations' },
    ],
    footer: [
      { title: 'Menu', page: 'menu' },
      { title: 'Our story', page: 'our-story' },
      { title: 'Reservations', page: 'reservations' },
    ],
  },
  readme: 'The demo builds a restaurant site: a home page, Menu, Our story and Reservations (a booking form), the menus, and three original illustrations.',
}

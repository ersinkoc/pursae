import type { SiteSpec } from './types'

/** A photographer's portfolio: weddings, portraits and travel stories; calm, image-led, few words. */
export const stillFrame: SiteSpec = {
  slug: 'still-frame',
  name: 'Still Frame',
  version: '1.0.0',
  category: 'photography',
  style: 'Calm photography portfolio, warm paper and a rust accent',
  description:
    'A photographer’s portfolio for weddings, portraits and travel: a quiet text-only menu, a full-width photo hero, selected stories as a project grid, a wedding feature, how a shoot works and an underlined contact form. Instrument Serif and Work Sans, self-hosted.',
  tags: ['Photography', 'Portfolio', 'Custom Colors', 'Custom Menu', 'Translation Ready', 'Full Width Template'],
  tagline: 'Weddings, portraits and travel photography',
  site: { brand: '#A4532E', fontPair: 'elegant', corners: 'sharp', headingFont: 'Instrument Serif', headingWeight: 400, bodyFont: 'Work Sans', bodyWeight: 400 },
  colors: { paper: '#F8F5EF', cream: '#ECEAE6', deep: '#1D1C1A', ink: '#1F1E1C', text: '#3A3834', muted: '#6C6862', line: '#DAD5CC' },
  fonts: {
    heading: { family: 'Instrument Serif', file: 'instrument-serif.woff2', weight: '300 700' },
    body: { family: 'Work Sans', file: 'work-sans.woff2', weight: '300 700' },
  },
  media: [
    { id: 'hero', alt: 'A lake under hills at golden hour, two trees in silhouette', w: 1600, h: 1000 },
    { id: 'about', alt: 'The photographer in profile, holding a camera in a sunlit studio', w: 1200, h: 1500 },
    { id: 'wedding', alt: 'A couple under a flowered arch in a field at sunset', w: 1600, h: 1200 },
    { id: 'coast', alt: 'A lighthouse on a sea cliff above a quiet bay', w: 1200, h: 1500 },
  ],
  nav: { kind: 'nav', design: 'minimal', content: { primary: 'Check a date', primaryHref: '/contact/', body: 'A few dates are still open for spring and autumn.', secondary: 'See the portfolio', secondaryHref: '/portfolio/' } },
  footer: { kind: 'footer', content: { note: '© Still Frame · Photography by Nora Hale · Based in Lisbon, travelling worldwide' } },
  front: [
    {
      kind: 'hero',
      design: 'bg-image',
      band: 'deep',
      padding: 140,
      content: {
        eyebrow: 'Nora Hale · Photographer',
        title: 'Quiet pictures',
        accent: 'of the days that matter.',
        body: 'Weddings, portraits and travel stories, photographed in natural light and with very little fuss.',
        primary: 'See the portfolio',
        primaryHref: '/portfolio/',
        secondary: 'Check a date',
        secondaryHref: '/contact/',
        image: '{{media:hero}}',
      },
      items: [
        { title: 'Weddings', text: '' },
        { title: 'Portraits', text: '' },
        { title: 'Travel stories', text: '' },
      ],
    },
    {
      kind: 'features',
      design: 'projects',
      content: { eyebrow: 'Selected stories', title: 'Recent work.', body: 'A few of the days, faces and places from the past season.' },
      items: [
        { title: 'Inês & Tomás', text: 'Wedding · Alentejo', image: '{{media:wedding}}' },
        { title: 'The northern coast', text: 'Travel story · Galicia', image: '{{media:coast}}' },
        { title: 'Lake at dusk', text: 'Landscape · Serra da Estrela', image: '{{media:hero}}' },
      ],
    },
    {
      kind: 'media',
      design: 'quote',
      band: 'cream',
      content: {
        eyebrow: 'Weddings',
        title: 'I stay out of the way and keep my eyes open.',
        body: 'No long posed sessions. I follow the day as it happens, from getting ready to the last dance, and you get every good frame within four weeks.',
        primary: 'Wedding collections',
        primaryHref: '/contact/',
        image: '{{media:wedding}}',
        imageSide: 'right',
      },
    },
    {
      kind: 'steps',
      design: 'minimal-list',
      content: { eyebrow: 'How a shoot works', title: 'Simple, from first note to final gallery.' },
      items: [
        { title: 'Write to me', text: 'Tell me the date, the place and a little about you. I reply within two days.' },
        { title: 'A short call', text: 'We talk through the plan, the light and the moments you care about most.' },
        { title: 'The shoot', text: 'I photograph quietly and mostly unposed, so the pictures look like you.' },
        { title: 'Your gallery', text: 'A private online gallery of edited photographs, ready to download and print.' },
      ],
    },
    {
      kind: 'quote',
      design: 'minimal-line',
      band: 'cream',
      content: {
        quote: 'We hardly noticed Nora on the day, and then the photographs arrived and every one of them felt like us.',
        author: 'Inês and Tomás',
        role: 'Married in the Alentejo, May',
      },
    },
    {
      kind: 'cta',
      design: 'strip',
      band: 'brand',
      content: { title: 'Booking weddings and portraits for next season.', primary: 'Check a date', primaryHref: '/contact/', body: 'A few dates are still open for spring and autumn.', secondary: 'See the portfolio', secondaryHref: '/portfolio/' },
    },
  ],
  pages: [
    {
      key: 'portfolio',
      slug: 'portfolio',
      title: 'Portfolio',
      intro: 'Weddings, portraits and travel stories from the last few seasons, photographed in natural light.',
      blocks: [
        {
          kind: 'features',
          design: 'projects',
          content: { eyebrow: 'Portfolio', title: 'Days, faces and places.', body: 'Each story is shown in full in a private gallery; these are a few frames from each.' },
          items: [
            { title: 'Inês & Tomás', text: 'Wedding · Alentejo', image: '{{media:wedding}}' },
            { title: 'The northern coast', text: 'Travel story · Galicia', image: '{{media:coast}}' },
            { title: 'Studio portraits', text: 'Portraits · Lisbon', image: '{{media:about}}' },
            { title: 'Lake at dusk', text: 'Landscape · Serra da Estrela', image: '{{media:hero}}' },
          ],
        },
        {
          kind: 'quote',
          design: 'portrait',
          band: 'cream',
          content: {
            quote: 'She found the light in a grey January afternoon and made our family portrait feel warm.',
            author: 'Marta Ribeiro',
            role: 'Family portrait session',
            image: '{{media:about}}',
          },
        },
      ],
    },
    {
      key: 'about',
      slug: 'about',
      title: 'About',
      intro: 'I am Nora Hale, a photographer based in Lisbon. I photograph weddings, portraits and the places in between.',
      blocks: [
        {
          kind: 'media',
          design: 'full-bleed',
          band: 'cream',
          content: {
            eyebrow: 'About',
            title: 'Hello, I am Nora.',
            body: 'I started with a borrowed film camera on long train journeys, and I still work the same way: patient, in natural light, with as few words as possible. Today I photograph around twenty weddings a year, portraits in my Lisbon studio and a travel story each winter.',
            primary: 'Get in touch',
            primaryHref: '/contact/',
            image: '{{media:about}}',
            imageSide: 'left',
          },
        },
        {
          kind: 'cta',
          design: 'strip',
          band: 'brand',
          content: { title: 'Planning a wedding or a portrait session?', primary: 'Write to me', primaryHref: '/contact/', body: 'Tell me the date and the place; I reply within two days.', secondary: 'See the portfolio', secondaryHref: '/portfolio/' },
        },
      ],
    },
    {
      key: 'contact',
      slug: 'contact',
      title: 'Contact',
      intro: 'Write with your date, place and a few words about what you have in mind. I answer every message within two days.',
      blocks: [
        {
          kind: 'form',
          design: 'underline',
          content: {
            eyebrow: 'Contact',
            title: 'Tell me about your day.',
            body: 'Your date, the place and a few words about you. I reply within two days.',
            primary: 'Send',
            nameLabel: 'Your names',
            emailLabel: 'Email',
            messageLabel: 'Date, place and a little about you',
            email: 'hello@still-frame.test',
          },
        },
      ],
    },
  ],
  notFound: [
    { kind: 'text', align: 'center', content: { title: 'Out of frame', body: 'The page you were looking for is not in this gallery.' } },
    { kind: 'cta', band: 'brand', content: { title: 'Back to the pictures?', body: 'The portfolio and the contact form are one click away.', primary: 'See the portfolio', primaryHref: '/portfolio/', secondary: 'Back to the home page', secondaryHref: '/' } },
  ],
  menus: {
    primary: [
      { title: 'Portfolio', page: 'portfolio' },
      { title: 'About', page: 'about' },
      { title: 'Contact', page: 'contact' },
    ],
    footer: [
      { title: 'Portfolio', page: 'portfolio' },
      { title: 'About', page: 'about' },
      { title: 'Contact', page: 'contact' },
    ],
  },
  readme: 'The demo builds a photographer’s portfolio: a home page, Portfolio, About and Contact (an underlined form), the menus, and four original illustrations.',
}

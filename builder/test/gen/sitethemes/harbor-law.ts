import type { SiteSpec } from './types'

/** A small law firm: family, property, employment and estates; navy ink, brass accent, a classic serif. */
export const harborLaw: SiteSpec = {
  slug: 'harbor-law',
  name: 'Harbor & Vale Law',
  version: '1.0.0',
  category: 'legal',
  style: 'Small law firm, deep navy and brass, classic serif',
  description:
    'A small law firm with plain-language advice: a two-row header with phone and email, an editorial hero, the practice areas as a checklist, how a case goes in steps, a client quote, numbered questions and a free first call. Playfair Display and Libre Franklin, self-hosted.',
  tags: ['Business', 'Custom Colors', 'Custom Menu', 'Translation Ready', 'Full Width Template'],
  tagline: 'Plain-language legal advice for families, tenants and workers',
  site: { brand: '#7B5F25', fontPair: 'elegant', corners: 'sharp', headingFont: 'Playfair Display', headingWeight: 600, bodyFont: 'Libre Franklin', bodyWeight: 400 },
  colors: { paper: '#FAF8F3', cream: '#EFEAE0', deep: '#14223A', ink: '#15233D', text: '#2C3445', muted: '#5E6472', line: '#DCD5C6' },
  fonts: {
    heading: { family: 'Playfair Display', file: 'playfair-display.woff2', weight: '300 700' },
    body: { family: 'Libre Franklin', file: 'libre-franklin.woff2', weight: '300 700' },
  },
  media: [
    { id: 'hero', alt: 'A harbour-side office window with law books, a brass desk lamp and the scales of justice', w: 1600, h: 1000 },
    { id: 'about', alt: 'A quiet meeting room with two chairs, a table with papers and a view of the harbour', w: 1200, h: 1500 },
  ],
  nav: {
    kind: 'nav',
    design: 'double-row',
    content: { primary: 'Book a free call', primaryHref: '/contact/', phone: '+1 555 0162', email: 'hello@harbor-law.test', social: 'linkedin, facebook' },
  },
  footer: { kind: 'footer', content: { note: '© Harbor & Vale Law · 8 Wharf Street, Suite 3 · Weekdays 9 am to 6 pm · This site is general information, not legal advice.' } },
  front: [
    {
      kind: 'hero',
      design: 'editorial',
      band: 'cream',
      content: {
        issue: 'Family · Property · Employment · Wills',
        eyebrow: 'A small firm by the harbour',
        title: 'Clear legal advice,',
        accent: 'in plain language.',
        body: 'We help families, tenants, landlords and employees with the legal moments that matter. The first call is free, and you always know what the next step will cost.',
        primary: 'Book a free first call',
        primaryHref: '/contact/',
        secondary: 'Our practice areas',
        secondaryHref: '/practice-areas/',
        image: '{{media:hero}}',
      },
      items: [
        { title: 'Free 20-minute first call', text: '' },
        { title: 'Fixed fees where possible', text: '' },
        { title: 'Replies within one working day', text: '' },
      ],
    },
    {
      kind: 'features',
      design: 'checklist',
      content: {
        eyebrow: 'What we do',
        title: 'Four areas, done carefully.',
        body: 'We keep the firm small on purpose, so the partner you meet is the one who handles your case.',
        primary: 'See all practice areas',
        primaryHref: '/practice-areas/',
      },
      items: [
        { title: 'Family law', text: 'Separation, divorce, child arrangements and agreements made before or during a marriage.', icon: 'heart' },
        { title: 'Property and leases', text: 'Buying and selling homes, residential and shop leases, deposit and repair disputes.', icon: 'home' },
        { title: 'Employment', text: 'Contracts, dismissals, settlement agreements and workplace grievances, for staff and small employers.', icon: 'briefcase' },
        { title: 'Wills and estates', text: 'Wills, powers of attorney and guiding families through probate after a loss.', icon: 'file' },
      ],
    },
    {
      kind: 'steps',
      design: 'split',
      band: 'deep',
      content: {
        eyebrow: 'How a case goes',
        title: 'No surprises, from the first call on.',
        body: 'Most matters follow the same calm path. We write down every step and its cost before we take it.',
        primary: 'Start with a free call',
        primaryHref: '/contact/',
      },
      items: [
        { title: 'A free first call', text: 'Twenty minutes to hear your situation and tell you honestly whether we can help.' },
        { title: 'A written plan and quote', text: 'Your options in plain words, with a fixed fee or a clear estimate for each stage.' },
        { title: 'We act for you', text: 'Letters, negotiation and court work if needed, with an update from us every two weeks.' },
        { title: 'Closing the file', text: 'A short summary of what was agreed and what, if anything, you still need to do.' },
      ],
    },
    {
      kind: 'quote',
      design: 'split-photo',
      content: {
        quote: 'Mara explained my lease dispute in ten minutes better than I had understood it in three months. The deposit came back in full, and I always knew what I was paying for.',
        author: 'Daniel R.',
        role: 'Tenant, property dispute',
        image: '{{media:about}}',
      },
    },
    {
      kind: 'faq',
      design: 'numbered',
      band: 'cream',
      content: { eyebrow: 'Questions', title: 'Before you call us.' },
      items: [
        { title: 'Is the first call really free?', text: 'Yes. Twenty minutes by phone or video, with no obligation and no bill afterwards.' },
        { title: 'How do you charge?', text: 'Wills, leases and settlement agreements have fixed fees. For disputes we give a written estimate per stage.' },
        { title: 'Is what I tell you confidential?', text: 'Always, from the first call, whether or not you go on to instruct us.' },
        { title: 'Can you help if the other side already has a lawyer?', text: 'Yes. Most of our family and employment work starts exactly that way.' },
      ],
    },
    {
      kind: 'cta',
      design: 'split',
      band: 'brand',
      content: {
        title: 'Talk it through with a partner, free.',
        body: 'Book a twenty-minute call this week. Bring your questions; we bring plain answers.',
        primary: 'Book a free call',
        primaryHref: '/contact/',
        secondary: 'Call +1 555 0162',
        secondaryHref: 'tel:+15550162',
      },
    },
  ],
  pages: [
    {
      key: 'practice-areas',
      slug: 'practice-areas',
      title: 'Practice areas',
      intro: 'Harbor & Vale Law advises on family law, property and leases, employment, and wills and estates. Every matter starts with a free first call.',
      blocks: [
        {
          kind: 'features',
          design: 'icon-list',
          band: 'cream',
          content: { eyebrow: 'Practice areas', title: 'Where we can help.', body: 'Fixed fees are shown where the work allows it. Everything else gets a written estimate before we start.' },
          items: [
            { title: 'Separation and divorce', text: 'Financial settlements and child arrangements, by agreement wherever we can.', icon: 'heart' },
            { title: 'Home purchases and sales · from $1,200', text: 'Contracts, searches and completion, handled by one person start to finish.', icon: 'home' },
            { title: 'Leases and tenancy disputes', text: 'Drafting and reviewing leases, deposits, repairs and notices for tenants and landlords.', icon: 'key' },
            { title: 'Dismissal and grievances', text: 'Advice on unfair dismissal, discrimination and workplace complaints.', icon: 'briefcase' },
            { title: 'Settlement agreements · from $450', text: 'A clear review of your agreement, often paid for by your employer.', icon: 'handshake' },
            { title: 'Wills and probate · wills from $350', text: 'Simple and complex wills, powers of attorney and estate administration.', icon: 'file' },
          ],
        },
        {
          kind: 'cta',
          design: 'split',
          band: 'deep',
          content: { title: 'Not sure which area fits?', body: 'Describe your situation in a few lines and we will tell you.', primary: 'Write to us', primaryHref: '/contact/', secondary: 'How a case goes', secondaryHref: '/about/' },
        },
      ],
    },
    {
      key: 'about',
      slug: 'about',
      title: 'About the firm',
      intro: 'Harbor & Vale Law was founded in 2011 by two lawyers who wanted a firm where clients understand every letter they sign.',
      blocks: [
        {
          kind: 'features',
          band: 'paper',
          content: { eyebrow: 'The firm', title: 'Two partners, one small team.', body: 'Founded in 2011 above a chandlery on Wharf Street, we still answer our own phones.' },
          items: [
            { title: 'Mara Harbor, partner', text: 'Property and leases, employment. Twenty years of practice and a habit of reading the small print aloud.', icon: 'scale' },
            { title: 'Thomas Vale, partner', text: 'Family law, wills and estates. Trained mediator, known for keeping difficult talks calm.', icon: 'users' },
            { title: 'Our paralegal team', text: 'Three paralegals who prepare your documents and keep you updated every two weeks.', icon: 'file' },
            { title: 'How we work', text: 'Plain language, written quotes and one named person for every file.', icon: 'handshake' },
          ],
        },
        {
          kind: 'steps',
          design: 'split',
          band: 'cream',
          content: { eyebrow: 'Our promises', title: 'What you can expect from us.', body: 'These are written into our client care letter.', primary: 'Book a free call', primaryHref: '/contact/' },
          items: [
            { title: 'Answers within one working day', text: 'Every call and email, even when the answer is “we are still waiting”.' },
            { title: 'Costs in writing', text: 'No new piece of work starts before you have agreed its price.' },
            { title: 'Your own lawyer', text: 'The partner you meet first stays on your case to the end.' },
          ],
        },
      ],
    },
    {
      key: 'contact',
      slug: 'contact',
      title: 'Contact',
      intro: 'Find us at 8 Wharf Street, Suite 3. Call +1 555 0162 on weekdays from 9 am to 6 pm, or write to hello@harbor-law.test.',
      blocks: [
        {
          kind: 'form',
          design: 'contact-list',
          band: 'cream',
          content: {
            eyebrow: 'Contact',
            title: 'Book your free first call.',
            body: 'Tell us in a few lines what has happened. A partner replies within one working day to arrange a time.',
            primary: 'Send my request',
            nameLabel: 'Your name',
            emailLabel: 'Email',
            messageLabel: 'What can we help with?',
            address: '8 Wharf Street, Suite 3, Harbor Town',
            phone: '+1 555 0162',
            email: 'hello@harbor-law.test',
            hours: 'Weekdays 9 am to 6 pm',
          },
        },
      ],
    },
  ],
  notFound: [
    { kind: 'text', align: 'center', content: { title: 'This page is not on file', body: 'The page you were looking for has moved or never existed.' } },
    { kind: 'cta', band: 'brand', content: { title: 'Need advice instead?', body: 'Our practice areas and the free first call are one click away.', primary: 'Book a free call', primaryHref: '/contact/', secondary: 'Back to the home page', secondaryHref: '/' } },
  ],
  menus: {
    primary: [
      { title: 'Practice areas', page: 'practice-areas' },
      { title: 'About', page: 'about' },
      { title: 'Contact', page: 'contact' },
    ],
    footer: [
      { title: 'Practice areas', page: 'practice-areas' },
      { title: 'About', page: 'about' },
      { title: 'Contact', page: 'contact' },
    ],
  },
  readme: 'The demo builds a law firm site: a home page, Practice areas, About (the partners) and Contact (a form with address, phone and hours), the menus, and two original illustrations.',
}

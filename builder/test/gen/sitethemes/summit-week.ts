import type { SiteSpec } from './types'

/** A three-day tech and design conference: talks, workshops, speakers, tickets; indigo ink and a coral accent. */
export const summitWeek: SiteSpec = {
  slug: 'summit-week',
  name: 'Summit Week',
  version: '1.0.0',
  category: 'technology',
  style: 'Tech and design conference, deep indigo with a coral accent',
  description:
    'A three-day tech and design conference: a countdown strip, an event hero with date and venue, the festival in numbers, the venue with a stat card, the three days on a timeline, speakers, ticket tiers, questions and a newsletter. Archivo and Inter, self-hosted.',
  tags: ['Technology', 'Event', 'Conference', 'Custom Colors', 'Custom Menu', 'Translation Ready', 'Full Width Template'],
  tagline: 'Three days of talks and workshops on building better software',
  site: { brand: '#B43226', fontPair: 'modern', corners: 'soft', headingFont: 'Archivo', headingWeight: 700, bodyFont: 'Inter', bodyWeight: 400 },
  colors: { paper: '#FFFFFF', cream: '#F2EFFB', deep: '#1A1740', ink: '#1E1A4D', text: '#2E2B52', muted: '#5C5880', line: '#DEDAF0' },
  fonts: {
    heading: { family: 'Archivo', file: 'archivo.woff2', weight: '300 700' },
    body: { family: 'Inter', file: 'inter.woff2', weight: '300 700' },
  },
  media: [
    { id: 'hero', alt: 'A conference stage with a large screen, spotlights and rows of seats', w: 1600, h: 1200 },
    { id: 'about', alt: 'The glass hall of the venue by the river, with banners and a terrace', w: 1600, h: 1200 },
  ],
  banner: {
    kind: 'banner',
    design: 'countdown',
    content: { text: 'Early-bird tickets end soon · save 30% on all three days', countdown: '09 : 14 : 52', link: 'Get a ticket', linkHref: '/tickets/' },
  },
  nav: { kind: 'nav', content: { primary: 'Get tickets', primaryHref: '/tickets/' } },
  footer: { kind: 'footer', content: { note: '© Summit Week · Riverside Hall, 40 Dock Street · 12–14 May 2027 · hello@summit-week.test' } },
  front: [
    {
      kind: 'hero',
      design: 'event',
      band: 'deep',
      padding: 96,
      content: {
        eyebrow: 'Tickets on sale now',
        title: 'Summit Week',
        accent: 'Riverside 2027',
        body: 'Three days of talks, hands-on workshops and hallway conversations for the people who design, build and ship software.',
        primary: 'Get your ticket',
        primaryHref: '/tickets/',
        secondary: 'See the schedule',
        secondaryHref: '/schedule/',
        image: '{{media:hero}}',
        eventDate: '12–14 May 2027',
        venue: 'Riverside Hall, Dock Street',
        stat1: '64',
        stat1Label: 'speakers',
        stat2: '18',
        stat2Label: 'workshops',
      },
      items: [
        { title: 'Keynotes', text: '', icon: 'mic' },
        { title: 'Workshops', text: '', icon: 'code' },
        { title: 'Design track', text: '', icon: 'palette' },
        { title: 'Meetups', text: '', icon: 'users' },
      ],
    },
    {
      kind: 'features',
      design: 'metrics',
      content: { eyebrow: 'The week in numbers', title: 'Built for people who make things.', body: 'Two stages for talks, six rooms for workshops, 1,400 designers and engineers, and plenty of time between sessions to meet each other.' },
      items: [
        { title: '3 days', text: 'of talks, workshops and evening meetups', icon: 'calendar' },
        { title: '64', text: 'speakers from product teams and studios', icon: 'mic' },
        { title: '18', text: 'hands-on workshops in small groups', icon: 'code' },
      ],
    },
    {
      kind: 'media',
      design: 'stat-card',
      band: 'cream',
      content: {
        eyebrow: 'The venue',
        title: 'A glass hall on the river.',
        body: 'Riverside Hall is a former boat shed turned conference centre, ten minutes on foot from Central Station. Two stages, six workshop rooms, a terrace for lunch and fast Wi-Fi everywhere.',
        primary: 'Plan your trip',
        primaryHref: '/tickets/',
        image: '{{media:about}}',
        imageSide: 'right',
        stat: '10 min',
        statLabel: 'walk from Central Station',
      },
    },
    {
      kind: 'quote',
      design: 'social-post',
      content: {
        quote: 'Came for the keynotes, stayed for the workshops. I shipped two ideas from Summit Week to production the month after. Already booked for next year.',
        author: 'Maya Lindqvist',
        role: 'Staff engineer, attendee 2026',
        handle: '@mayabuilds',
      },
    },
    {
      kind: 'cta',
      band: 'brand',
      content: {
        title: 'Early-bird prices end on 31 January.',
        body: 'Save 30% on the full three-day pass, workshops included. Team discounts from five people.',
        primary: 'Get tickets',
        primaryHref: '/tickets/',
        secondary: 'Meet the speakers',
        secondaryHref: '/speakers/',
      },
    },
  ],
  pages: [
    {
      key: 'schedule',
      slug: 'schedule',
      title: 'Schedule',
      intro: 'Summit Week runs from 12 to 14 May 2027 at Riverside Hall. Doors open at 8:30 every day; talks start at 9:30 and the last session ends at 18:00.',
      blocks: [
        {
          kind: 'steps',
          design: 'timeline',
          band: 'cream',
          content: { eyebrow: 'Schedule', title: 'Three days, three themes.' },
          items: [
            { title: 'Day 1 · Tuesday 12 May · Build', text: 'Opening keynote at 9:30, then talks on architecture, performance and developer tools. Welcome drinks on the terrace from 18:30.' },
            { title: 'Day 2 · Wednesday 13 May · Design', text: 'Design systems, accessibility and product research on the main stage; hands-on workshops in the side rooms all day.' },
            { title: 'Day 3 · Thursday 14 May · Ship', text: 'Talks on launching, measuring and running products, a live demo session and the closing keynote at 17:00.' },
          ],
        },
        {
          kind: 'cta',
          band: 'brand',
          content: { title: 'Pick your sessions.', body: 'A full pass covers all talks and two workshops of your choice.', primary: 'Get tickets', primaryHref: '/tickets/', secondary: 'Meet the speakers', secondaryHref: '/speakers/' },
        },
      ],
    },
    {
      key: 'speakers',
      slug: 'speakers',
      title: 'Speakers',
      intro: 'Sixty-four speakers from product teams, design studios and open-source projects. Here are a few of the people opening each day.',
      blocks: [
        {
          kind: 'features',
          design: 'bento',
          content: { eyebrow: 'Speakers', title: 'Learn from people who ship.', body: 'Keynotes and workshop leads from teams that build the tools you use every day.' },
          items: [
            { title: 'Dana Okafor · Opening keynote', text: 'Principal engineer at Lumen Cloud, on building platforms that stay small as teams grow.', icon: 'mic' },
            { title: 'Tomás Reyes', text: 'Design systems lead at Fieldnote, on tokens, themes and one source of truth.', icon: 'palette' },
            { title: 'Priya Natarajan', text: 'Accessibility researcher, on testing with real assistive technology.', icon: 'eye' },
            { title: 'Jonas Weber', text: 'Maintainer of an open-source build tool, on fast feedback loops.', icon: 'terminal' },
            { title: 'Aiko Tanaka · Closing keynote', text: 'Head of product at Harbor Apps, on what to measure after launch day.', icon: 'chart' },
          ],
        },
        {
          kind: 'quote',
          design: 'social-post',
          band: 'cream',
          content: {
            quote: 'The best crowd I have spoken to: sharp questions, and the hallway conversations went on long after my talk.',
            author: 'Dana Okafor',
            role: 'Opening keynote, 2026 and 2027',
            handle: '@danaokafor',
          },
        },
      ],
    },
    {
      key: 'tickets',
      slug: 'tickets',
      title: 'Tickets',
      intro: 'Choose a one-day pass, the full three days or the full pass with workshops. Student and team discounts are available; write to hello@summit-week.test.',
      blocks: [
        {
          kind: 'features',
          design: 'pricing-tiers',
          band: 'cream',
          content: { eyebrow: 'Tickets', title: 'Choose your pass.', body: 'All passes include lunch, coffee and the evening meetups. Prices include VAT.', highlight: 'Most popular', planButton: 'Buy this pass' },
          items: [
            { title: 'Day pass', text: '$249\nOne day of your choice\nAll talks that day\nLunch and coffee', icon: 'calendar' },
            { title: 'Full pass', text: '$590\nAll three days\nTwo workshops of your choice\nWelcome drinks', icon: 'star' },
            { title: 'Team of five', text: '$2,450\nFive full passes\nReserved seats together\nOne invoice', icon: 'users' },
          ],
        },
        {
          kind: 'faq',
          design: 'plus-cards',
          content: { eyebrow: 'Questions', title: 'Before you book' },
          items: [
            { title: 'Can I change the name on my ticket?', text: 'Yes, free of charge until 1 May. Write to us with the order number and the new name.' },
            { title: 'Are the talks recorded?', text: 'All main-stage talks are recorded and sent to ticket holders within two weeks. Workshops are not recorded.' },
            { title: 'Where should I stay?', text: 'We hold room blocks at two hotels near Central Station; the booking code comes with your ticket.' },
            { title: 'Is the venue accessible?', text: 'Riverside Hall is step-free with lifts to every floor, live captions on both stages and a quiet room.' },
          ],
        },
        {
          kind: 'form',
          design: 'newsletter',
          band: 'deep',
          content: {
            eyebrow: 'Stay in the loop',
            title: 'Hear first about new speakers.',
            body: 'One email a month with speaker news, the workshop list and the day the next tickets go on sale.',
            primary: 'Subscribe',
            note: 'No spam. Unsubscribe with one click.',
          },
        },
      ],
    },
  ],
  notFound: [
    { kind: 'text', align: 'center', content: { title: 'This session is not on the schedule', body: 'The page you were looking for has moved or never existed.' } },
    { kind: 'cta', band: 'brand', content: { title: 'Find your way back.', body: 'The schedule and the tickets are one click away.', primary: 'See the schedule', primaryHref: '/schedule/', secondary: 'Back to the home page', secondaryHref: '/' } },
  ],
  menus: {
    primary: [
      { title: 'Schedule', page: 'schedule' },
      { title: 'Speakers', page: 'speakers' },
      { title: 'Tickets', page: 'tickets' },
    ],
    footer: [
      { title: 'Schedule', page: 'schedule' },
      { title: 'Speakers', page: 'speakers' },
      { title: 'Tickets', page: 'tickets' },
    ],
  },
  readme: 'The demo builds a conference site: a home page, Schedule, Speakers and Tickets (pricing, questions and a newsletter form), the menus, and two original illustrations.',
}

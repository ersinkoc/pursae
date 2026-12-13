import type { SiteSpec } from './types'

/** An independent creative agency: a dark site, huge grotesk type and a signal-orange accent. */
export const northbound: SiteSpec = {
  slug: 'northbound',
  name: 'Northbound Studio',
  version: '1.0.0',
  category: 'agency',
  style: 'Dark creative agency, huge grotesk type and signal orange',
  description:
    'An independent creative agency on a near-black page: a dark lined menu, a huge type hero, services as big numbers, selected work as photo cards, a collage of the studio, a client quote, the process in arrow strips and a lined contact form. Space Grotesk and Inter, self-hosted.',
  tags: ['Agency', 'Portfolio', 'Dark', 'Custom Colors', 'Custom Menu', 'Translation Ready', 'Full Width Template'],
  tagline: 'Brand identity, websites and campaigns',
  site: { brand: '#C93D0E', fontPair: 'modern', corners: 'sharp', headingFont: 'Space Grotesk', headingWeight: 700, bodyFont: 'Inter', bodyWeight: 400 },
  colors: { paper: '#0E0F12', cream: '#17191E', deep: '#08090B', ink: '#F4F2EE', text: '#D9D7D2', muted: '#9A9890', line: '#2A2D33' },
  dark: true,
  fonts: {
    heading: { family: 'Space Grotesk', file: 'space-grotesk.woff2', weight: '300 700' },
    body: { family: 'Inter', file: 'inter.woff2', weight: '300 700' },
  },
  media: [
    { id: 'hero', alt: 'Bold orange and white shapes on a dark studio wall, like a poster in progress', w: 1600, h: 1200 },
    { id: 'about', alt: 'The studio at night: a long desk, two screens and pinned-up sketches', w: 1200, h: 1500 },
    { id: 'work-harbour', alt: 'Campaign posters for a harbour festival pasted on a city wall', w: 1600, h: 1000 },
    { id: 'work-kiln', alt: 'Coffee packaging with a bold geometric mark on a dark shelf', w: 1600, h: 1200 },
    { id: 'work-field', alt: 'A website for an outdoor brand on a laptop and a phone', w: 1600, h: 1200 },
  ],
  nav: { kind: 'nav', design: 'dark-solid', content: { primary: 'Start a project', primaryHref: '/contact/' } },
  footer: { kind: 'footer', content: { note: '© Northbound Studio · 41 Foundry Street, Unit 3 · hello@northbound.test' } },
  front: [
    {
      kind: 'hero',
      design: 'big-type',
      padding: 128,
      content: {
        eyebrow: 'Independent creative studio',
        title: 'We make brands',
        accent: 'impossible to ignore.',
        body: 'Northbound is a team of nine designers, writers and developers. We build identities, websites and campaigns for companies that would rather be remembered than liked.',
        primary: 'Start a project',
        primaryHref: '/contact/',
        secondary: 'See our work',
        secondaryHref: '/work/',
        image: '{{media:hero}}',
      },
      items: [
        { title: 'Brand identity', text: '' },
        { title: 'Websites', text: '' },
        { title: 'Campaigns', text: '' },
      ],
    },
    {
      kind: 'features',
      design: 'big-numbers',
      band: 'cream',
      content: { eyebrow: 'What we do', title: 'Three things, done properly.', body: 'We keep the list short on purpose. Every project gets a senior team from the first workshop to launch day.' },
      items: [
        { title: 'Brand identity', text: 'Names, logos, type and colour systems, and the guidelines that keep them sharp after we leave.', icon: 'star' },
        { title: 'Websites', text: 'Fast, accessible sites designed and built in-house, with copy that sounds like you on a good day.', icon: 'monitor' },
        { title: 'Campaigns', text: 'Launches, posters and social work built around one idea strong enough to carry it all.', icon: 'zap' },
      ],
    },
    {
      kind: 'features',
      design: 'projects',
      content: { eyebrow: 'Selected work', title: 'Recent projects.', body: 'A few things we shipped this year, from a festival on the docks to a coffee roaster’s first shop.' },
      items: [
        { title: 'Harbour Lights Festival', text: 'Campaign · Posters · Social', image: '{{media:work-harbour}}' },
        { title: 'Kiln Coffee Roasters', text: 'Brand identity · Packaging', image: '{{media:work-kiln}}' },
        { title: 'Fieldline Outdoor', text: 'Website · Art direction', image: '{{media:work-field}}' },
      ],
    },
    {
      kind: 'quote',
      design: 'giant-mark',
      band: 'cream',
      content: {
        quote: 'They threw out our brief in the first meeting and wrote a better one. Six months later our sign-ups had doubled and people finally knew who we were.',
        author: 'Maya Lindqvist',
        role: 'Head of Marketing, Fieldline Outdoor',
      },
    },
    {
      kind: 'cta',
      design: 'dark',
      band: 'deep',
      content: {
        title: 'Got something worth shouting about?',
        body: 'Tell us about it. We reply within two working days, usually with questions.',
        primary: 'Start a project',
        primaryHref: '/contact/',
        secondary: 'How we work',
        secondaryHref: '/services/',
      },
    },
  ],
  pages: [
    {
      key: 'work',
      slug: 'work',
      title: 'Work',
      intro: 'Selected projects from the last few years: brand identities, websites and campaigns for clients from small roasters to national festivals.',
      blocks: [
        {
          kind: 'features',
          design: 'projects',
          content: { eyebrow: 'Work', title: 'Selected projects.', body: 'Identities, websites and campaigns, each built around one clear idea.' },
          items: [
            { title: 'Harbour Lights Festival', text: 'Campaign · Posters · Social', image: '{{media:work-harbour}}' },
            { title: 'Kiln Coffee Roasters', text: 'Brand identity · Packaging', image: '{{media:work-kiln}}' },
            { title: 'Fieldline Outdoor', text: 'Website · Art direction', image: '{{media:work-field}}' },
          ],
        },
        {
          kind: 'media',
          design: 'collage',
          band: 'cream',
          content: {
            eyebrow: 'Behind the work',
            title: 'Small team, loud results.',
            body: 'Every project is run by the people who design it. No account managers in between, no handing your brand to a junior halfway through. You talk to the team doing the work, every week.',
            primary: 'Start a project',
            primaryHref: '/contact/',
            image: '{{media:about}}',
            image2: '{{media:work-kiln}}',
            imageSide: 'right',
          },
        },
      ],
    },
    {
      key: 'services',
      slug: 'services',
      title: 'Services',
      intro: 'We do three things: brand identity, websites and campaigns. Projects start from around 12,000 and run six to sixteen weeks.',
      blocks: [
        {
          kind: 'features',
          design: 'tabs',
          content: { eyebrow: 'Services', title: 'How we can help.', body: 'Most clients start with one of these and stay for the rest.' },
          items: [
            { title: 'Brand identity', text: 'Strategy workshop, naming, logo, type and colour system, and a guideline your team will actually use. From 12,000, six to ten weeks.', icon: 'star' },
            { title: 'Websites', text: 'Design, copy and build in one team, on a CMS you can edit yourself. From 18,000, eight to sixteen weeks.', icon: 'monitor' },
            { title: 'Campaigns', text: 'One big idea carried across posters, film, social and launch events. Priced per campaign after a first call.', icon: 'zap' },
            { title: 'Ongoing design', text: 'A fixed number of studio days each month for the work that keeps coming. From 4,500 a month.', icon: 'calendar' },
          ],
        },
        {
          kind: 'steps',
          design: 'chevrons',
          band: 'cream',
          content: { eyebrow: 'Process', title: 'From first call to launch.' },
          items: [
            { title: 'Listen', text: 'A half-day workshop with your team to find what makes you different.' },
            { title: 'Define', text: 'One page of strategy and the idea everything will hang on.' },
            { title: 'Make', text: 'Design, writing and build in weekly rounds you can see and comment on.' },
            { title: 'Launch', text: 'We ship it with you and stay on for the first month after.' },
          ],
        },
        {
          kind: 'media',
          design: 'full-bleed',
          content: {
            eyebrow: 'The studio',
            title: 'Nine people, one big table.',
            body: 'We work from an old print shop on Foundry Street. Clients are welcome to drop in, see the walls and argue about typefaces with us.',
            primary: 'Visit us',
            primaryHref: '/contact/',
            image: '{{media:about}}',
            imageSide: 'left',
          },
        },
      ],
    },
    {
      key: 'contact',
      slug: 'contact',
      title: 'Contact',
      intro: 'Tell us about your project, your timeline and your budget. We reply within two working days.',
      blocks: [
        {
          kind: 'form',
          design: 'underline',
          content: {
            eyebrow: 'Contact',
            title: 'Let’s make something loud.',
            body: 'A few lines about your project, timeline and budget are plenty. We reply within two working days.',
            primary: 'Send it over',
            nameLabel: 'Your name',
            emailLabel: 'Your email',
            messageLabel: 'What are we making?',
            email: 'hello@northbound.test',
          },
        },
      ],
    },
  ],
  notFound: [
    { kind: 'text', align: 'center', content: { title: 'Wrong turn', body: 'This page has gone off the map. The work and the contact form are still where we left them.' } },
    { kind: 'cta', band: 'brand', content: { title: 'Back on course?', body: 'Have a look at our work or tell us about your project.', primary: 'See our work', primaryHref: '/work/', secondary: 'Back to the home page', secondaryHref: '/' } },
  ],
  menus: {
    primary: [
      { title: 'Work', page: 'work' },
      { title: 'Services', page: 'services' },
      { title: 'Contact', page: 'contact' },
    ],
    footer: [
      { title: 'Work', page: 'work' },
      { title: 'Services', page: 'services' },
      { title: 'Contact', page: 'contact' },
    ],
  },
  readme: 'The demo builds a creative agency site: a home page, Work (project cards), Services (with the process) and Contact, the menus, and five original illustrations.',
}

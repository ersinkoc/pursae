import type { SiteSpec } from './types'

/** A yoga and pilates studio: warm sand, a soft sage band, olive-brown ink and a clay accent. */
export const quietMat: SiteSpec = {
  slug: 'quiet-mat',
  name: 'Quiet Mat',
  version: '1.0.0',
  category: 'fitness',
  style: 'Yoga and pilates studio, warm sand, soft sage and clay',
  description:
    'A calm yoga and pilates studio: a floating announcement capsule, a split hero with a framed photo, the classes in three columns, the studio beside a short list, a big centred review and an intro offer card. Newsreader and Figtree, self-hosted.',
  tags: ['Fitness', 'Health', 'Custom Colors', 'Custom Menu', 'Translation Ready', 'Full Width Template'],
  tagline: 'Yoga and pilates for every body',
  site: { brand: '#994D33', fontPair: 'elegant', corners: 'round', headingFont: 'Newsreader', headingWeight: 500, bodyFont: 'Figtree', bodyWeight: 400 },
  colors: { paper: '#F8F2E7', cream: '#E4E8D7', deep: '#3A3527', ink: '#3A3323', text: '#4A4535', muted: '#6C6754', line: '#DCD3BF' },
  fonts: {
    heading: { family: 'Newsreader', file: 'newsreader.woff2', weight: '300 700' },
    body: { family: 'Figtree', file: 'figtree.woff2', weight: '300 700' },
  },
  media: [
    { id: 'hero', alt: 'A woman holding a calm seated twist on a mat in a sunlit studio', w: 1200, h: 1500 },
    { id: 'about', alt: 'A reformer pilates machine beside a tall window and a potted plant', w: 1200, h: 1500 },
    { id: 'studio', alt: 'The studio room with rolled mats, blocks and bolsters along a wooden floor', w: 1600, h: 1200 },
  ],
  banner: {
    kind: 'banner',
    design: 'floating-pill',
    content: { text: 'New here? Your first two weeks of unlimited classes are $39.', link: 'Claim the intro offer', linkHref: '/book/' },
  },
  nav: { kind: 'nav', content: { primary: 'Book a class', primaryHref: '/book/' } },
  footer: { kind: 'footer', content: { note: '© Quiet Mat Studio · 8 Linden Row · Classes daily from 7 am' } },
  front: [
    {
      kind: 'hero',
      design: 'split-right',
      band: 'cream',
      padding: 96,
      content: {
        eyebrow: 'Yoga and pilates studio',
        title: 'Breathe out,',
        accent: 'come back to the mat.',
        body: 'Small classes for every body: gentle flows for beginners, strong vinyasa, reformer pilates and prenatal yoga, taught by teachers who know your name.',
        primary: 'Book your first class',
        primaryHref: '/book/',
        secondary: 'See the timetable',
        secondaryHref: '/timetable/',
        image: '{{media:hero}}',
      },
      items: [
        { title: 'Classes of 12 or fewer', text: '' },
        { title: 'Mats and props provided', text: '' },
        { title: 'Beginners welcome', text: '' },
      ],
    },
    {
      kind: 'features',
      design: 'minimal',
      content: { eyebrow: 'Our classes', title: 'Find the practice that fits today.', body: 'Every class can be made softer or stronger. Tell your teacher how you feel and we will meet you there.' },
      items: [
        { title: 'Yoga for beginners', text: 'Slow, clear and friendly. Learn the basic shapes and how to breathe through them.', icon: 'leaf' },
        { title: 'Vinyasa flow', text: 'A steady, moving practice linked to the breath. Expect to warm up.', icon: 'sun' },
        { title: 'Reformer pilates', text: 'Small groups on the reformer for core strength, posture and long muscles.', icon: 'activity' },
      ],
    },
    {
      kind: 'features',
      design: 'image-list',
      band: 'cream',
      content: { eyebrow: 'The studio', title: 'A quiet room in a busy street.', body: 'Warm wooden floors, soft daylight and nothing to bring but yourself.', image: '{{media:studio}}' },
      items: [
        { title: 'Everything provided', text: 'Mats, blocks, straps and bolsters are cleaned after every class.', icon: 'check' },
        { title: 'Prenatal yoga', text: 'A gentle Saturday class for every trimester, led by a trained doula.', icon: 'heart' },
        { title: 'Showers and tea', text: 'Stay a little longer with a cup of ginger tea in the lounge.', icon: 'coffee' },
      ],
    },
    {
      kind: 'quote',
      design: 'centered-xl',
      content: {
        quote: 'I came for my back and stayed for the people. Two years on, Tuesday reformer is the best hour of my week.',
        author: 'Hannah L.',
        role: 'Member since 2024',
      },
    },
    {
      kind: 'cta',
      design: 'card',
      band: 'cream',
      content: {
        title: 'Two weeks of unlimited classes for $39.',
        body: 'Try every class on the timetable, from beginners to reformer, before you choose a membership.',
        primary: 'Start the intro offer',
        primaryHref: '/book/',
        secondary: 'See all classes',
        secondaryHref: '/classes/',
      },
    },
  ],
  pages: [
    {
      key: 'classes',
      slug: 'classes',
      title: 'Classes',
      intro: 'Quiet Mat teaches yoga for beginners, vinyasa flow, reformer pilates and prenatal yoga in small groups. Every class can be adapted to how you feel that day.',
      blocks: [
        {
          kind: 'features',
          design: 'image-list',
          band: 'cream',
          content: { eyebrow: 'Classes', title: 'Four ways to practise with us.', body: 'All classes last 60 minutes unless noted. Drop in for $24 or join with a class pack.', image: '{{media:about}}' },
          items: [
            { title: 'Yoga for beginners', text: 'The basics, taught slowly. Perfect if you have never been to a class.', icon: 'leaf' },
            { title: 'Vinyasa flow', text: 'Breath-led sequences that build heat, balance and focus.', icon: 'sun' },
            { title: 'Reformer pilates · 50 min', text: 'Up to six people on the machines for strength and control.', icon: 'activity' },
            { title: 'Prenatal yoga', text: 'Gentle movement and breathing for every trimester.', icon: 'heart' },
          ],
        },
        {
          kind: 'faq',
          design: 'bordered',
          content: { eyebrow: 'Questions', title: 'Before your first class.' },
          items: [
            { title: 'Do I need any experience?', text: 'No. Start with Yoga for beginners and your teacher will show you every shape step by step.' },
            { title: 'What should I bring?', text: 'Comfortable clothes and a water bottle. We provide mats, props and towels.' },
            { title: 'When should I arrive?', text: 'Ten minutes before class, so we can say hello and set up your space.' },
            { title: 'Is reformer pilates safe with an injury?', text: 'Often yes. Tell us when you book and the teacher will adapt the exercises for you.' },
          ],
        },
      ],
    },
    {
      key: 'timetable',
      slug: 'timetable',
      title: 'Timetable',
      intro: 'Classes run every day from 7 am. Book online up to two weeks ahead; spaces open at noon each day.',
      blocks: [
        {
          kind: 'steps',
          design: 'minimal-list',
          content: { eyebrow: 'Weekly timetable', title: 'A week at Quiet Mat.' },
          items: [
            { title: 'Monday & Wednesday', text: '7:00 Vinyasa flow · 12:15 Reformer pilates · 18:30 Yoga for beginners' },
            { title: 'Tuesday & Thursday', text: '7:00 Reformer pilates · 17:30 Reformer pilates · 19:00 Vinyasa flow' },
            { title: 'Friday', text: '7:00 Vinyasa flow · 12:15 Yoga for beginners · 18:00 Candlelit slow flow' },
            { title: 'Saturday', text: '9:00 Vinyasa flow · 10:30 Prenatal yoga · 12:00 Reformer pilates' },
            { title: 'Sunday', text: '9:30 Yoga for beginners · 11:00 Slow flow and rest' },
          ],
        },
        {
          kind: 'cta',
          band: 'brand',
          content: { title: 'Found your class?', body: 'Book online in a minute, or call us and we will find you a space.', primary: 'Book a class', primaryHref: '/book/', secondary: 'Call the studio', secondaryHref: 'tel:+15550162' },
        },
      ],
    },
    {
      key: 'book',
      slug: 'book',
      title: 'Book',
      intro: 'Book a single class or start the intro offer: two weeks of unlimited classes for $39. Cancel up to 12 hours before class at no cost.',
      blocks: [
        {
          kind: 'form',
          design: 'booking',
          band: 'cream',
          content: {
            eyebrow: 'Book a class',
            title: 'Save your spot on the mat.',
            body: 'Pick a day and a time. New students get two weeks of unlimited classes for $39.',
            primary: 'Request my spot',
            nameLabel: 'Your name',
            emailLabel: 'Email',
            dateLabel: 'Day',
            timeLabel: 'Class time',
            hours: 'Monday to Friday 7 am to 8 pm · weekends 9 am to 1 pm',
            phone: '+1 555 0162',
          },
        },
      ],
    },
  ],
  notFound: [
    { kind: 'text', align: 'center', content: { title: 'This mat is empty', body: 'The page you were looking for has rolled up and left. Take a breath and try again.' } },
    { kind: 'cta', band: 'brand', content: { title: 'Back to practice?', body: 'The timetable and the booking form are one click away.', primary: 'See the timetable', primaryHref: '/timetable/', secondary: 'Back to the home page', secondaryHref: '/' } },
  ],
  menus: {
    primary: [
      { title: 'Classes', page: 'classes' },
      { title: 'Timetable', page: 'timetable' },
      { title: 'Book', page: 'book' },
    ],
    footer: [
      { title: 'Classes', page: 'classes' },
      { title: 'Timetable', page: 'timetable' },
      { title: 'Book', page: 'book' },
    ],
  },
  readme: 'The demo builds a yoga and pilates studio site: a home page, Classes, Timetable and Book (a booking form), the menus, and three original illustrations.',
}

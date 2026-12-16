import type { SiteSpec } from './types'

/** A SaaS task and project planner for small teams: white paper, pale indigo bands, a violet accent, Sora and Inter. */
export const taskline: SiteSpec = {
  slug: 'taskline',
  name: 'Taskline',
  version: '1.0.0',
  category: 'startup',
  style: 'SaaS product site, white and pale indigo with a violet accent',
  description:
    'A product site for a team planner: a "New" announcement, a menu with sign-in and trial buttons, a layered product hero, the features as a bento grid, onboarding in progress rings, a customer result and a call strip. Sora and Inter, self-hosted.',
  tags: ['Startup', 'Technology', 'Custom Colors', 'Custom Menu', 'Translation Ready', 'Full Width Template'],
  tagline: 'The planner for small teams that ship',
  site: { brand: '#5B3FD9', fontPair: 'modern', corners: 'round', headingFont: 'Sora', headingWeight: 600, bodyFont: 'Inter', bodyWeight: 400 },
  colors: { paper: '#FFFFFF', cream: '#F1F0FC', deep: '#16173A', ink: '#16173A', text: '#33354F', muted: '#62657E', line: '#DEDDF0' },
  fonts: {
    heading: { family: 'Sora', file: 'sora.woff2', weight: '300 700' },
    body: { family: 'Inter', file: 'inter.woff2', weight: '300 700' },
  },
  media: [
    { id: 'hero', alt: 'The Taskline workspace: a board of task cards, a timeline and a progress chart', w: 1600, h: 1200 },
    { id: 'about', alt: 'A small team planning together around a shared board', w: 1600, h: 1200 },
  ],
  banner: {
    kind: 'banner',
    design: 'new-pill',
    content: { badge: 'New', text: 'Recurring tasks and calendar sync are here for every plan', link: 'See what is new', linkHref: '/features/' },
  },
  nav: { kind: 'nav', design: 'two-cta', content: { login: 'Sign in', primary: 'Start free trial', primaryHref: '/pricing/' } },
  footer: { kind: 'footer', content: { note: '© Taskline · Planning for small teams · hello@taskline.test' } },
  front: [
    {
      kind: 'hero',
      design: 'layered',
      band: 'cream',
      padding: 96,
      content: {
        eyebrow: 'Task and project planning',
        title: 'Plan the week, ship the work,',
        accent: 'keep the whole team in sync.',
        body: 'Taskline puts boards, timelines and recurring tasks in one calm workspace, so a team of five can run like a team of fifty without the meetings.',
        primary: 'Start your free trial',
        primaryHref: '/pricing/',
        secondary: 'Tour the features',
        secondaryHref: '/features/',
        image: '{{media:hero}}',
      },
      items: [
        { title: '14-day free trial', text: '' },
        { title: 'No card needed', text: '' },
        { title: 'Free for up to 3 people', text: '' },
      ],
    },
    {
      kind: 'features',
      design: 'bento',
      content: {
        eyebrow: 'One workspace',
        title: 'Everything your team plans, in one place.',
        body: 'Switch between a board, a list and a timeline of the same tasks. Nothing to copy, nothing to keep in sync by hand.',
      },
      items: [
        { title: 'Boards that move', text: 'Drag cards from To do to Done, set owners and due dates, and see who is overloaded at a glance.', icon: 'layout' },
        { title: 'Timelines', text: 'Plan launches week by week and shift a whole project with one drag when dates change.', icon: 'calendar' },
        { title: 'Recurring tasks', text: 'Weekly reports and monthly invoices create themselves, assigned to the right person.', icon: 'repeat' },
        { title: 'Progress reports', text: 'Burn-down charts and workload views, ready for Monday without a spreadsheet.', icon: 'chart' },
        { title: 'Integrations', text: 'Connect Slack, Google Calendar, GitHub and email in a few clicks.', icon: 'plug' },
      ],
    },
    {
      kind: 'steps',
      design: 'progress',
      band: 'cream',
      content: { eyebrow: 'Up and running', title: 'Your first project in ten minutes.' },
      items: [
        { title: 'Import your tasks', text: 'Bring them over from a spreadsheet, Trello or Asana with one upload.' },
        { title: 'Invite the team', text: 'Add people by email and give each project its own owners.' },
        { title: 'Plan the first sprint', text: 'Pick a template, set dates and watch the timeline fill in.' },
      ],
    },
    {
      kind: 'quote',
      design: 'stats',
      content: {
        quote: 'We used to lose a day a week chasing status updates. With Taskline everyone sees the same board, and our releases go out on the date we promised.',
        author: 'Maya Ortiz',
        role: 'Head of product',
        company: 'Fernhill Studio',
        metric: '6 h',
        metricLabel: 'saved per person every week',
      },
    },
    {
      kind: 'cta',
      design: 'strip',
      band: 'brand',
      content: { title: 'Try Taskline free for 14 days.', primary: 'Start free trial', primaryHref: '/pricing/' },
    },
  ],
  pages: [
    {
      key: 'features',
      slug: 'features',
      title: 'Features',
      intro: 'Boards, timelines, recurring tasks, reports and integrations: everything a small team needs to plan and ship, in one workspace.',
      blocks: [
        {
          kind: 'features',
          design: 'tabs',
          content: {
            eyebrow: 'Features',
            title: 'Built for teams of three to thirty.',
            body: 'Powerful enough for real projects, simple enough that nobody needs a training day.',
          },
          items: [
            { title: 'Boards', text: 'Kanban columns you shape to your own process, with swimlanes per person, labels and WIP limits.', icon: 'layout' },
            { title: 'Timeline', text: 'A Gantt view with dependencies: move one task and everything after it moves with it.', icon: 'calendar' },
            { title: 'Recurring tasks', text: 'Daily stand-up notes, weekly reviews, quarterly audits. Set the rule once and forget it.', icon: 'repeat' },
            { title: 'Reports', text: 'Burn-down, cycle time and workload charts that update as the team works.', icon: 'chart-pie' },
            { title: 'Integrations', text: 'Two-way sync with Google Calendar, task updates in Slack, and GitHub pull requests linked to cards.', icon: 'plug' },
          ],
        },
        {
          kind: 'media',
          band: 'cream',
          content: {
            eyebrow: 'Why we built it',
            title: 'Made by a small team, for small teams.',
            body: 'We were six people juggling three tools and a whiteboard. Taskline is the planner we wanted: quick to set up, pleasant to open every morning and honest about who is doing what.',
            primary: 'See the plans',
            primaryHref: '/pricing/',
            image: '{{media:about}}',
            imageSide: 'left',
          },
        },
        {
          kind: 'cta',
          design: 'strip',
          band: 'brand',
          content: { title: 'See it with your own tasks.', primary: 'Start free trial', primaryHref: '/pricing/' },
        },
      ],
    },
    {
      key: 'pricing',
      slug: 'pricing',
      title: 'Pricing',
      intro: 'Free for up to three people. Team and Business plans start with a 14-day free trial, no card needed, and you can cancel at any time.',
      blocks: [
        {
          kind: 'features',
          design: 'pricing',
          band: 'cream',
          content: {
            eyebrow: 'Pricing',
            title: 'Simple plans that grow with you.',
            body: 'Start free, upgrade when the team grows. Prices are per person, billed monthly.',
            highlight: 'Most popular',
            planButton: 'Start free trial',
          },
          items: [
            { title: 'Free', text: '$0\nUp to 3 people\nUnlimited boards\nBasic timeline', icon: 'rocket' },
            { title: 'Team', text: '$8 / month\nUp to 30 people\nRecurring tasks\nAll integrations', icon: 'users' },
            { title: 'Business', text: '$15 / month\nUnlimited people\nAdvanced reports\nPriority support', icon: 'briefcase' },
          ],
        },
        {
          kind: 'faq',
          design: 'tabs',
          content: { eyebrow: 'Questions', title: 'Before you sign up' },
          items: [
            { title: 'How does the free trial work?', text: 'Every paid plan starts with 14 days free. You do not need a card, and if you do nothing you simply move to the Free plan.' },
            { title: 'Can I change plans later?', text: 'Yes. Upgrade or downgrade at any time; we work out the difference to the day on your next invoice.' },
            { title: 'Do you offer discounts?', text: 'Pay yearly and get two months free. Non-profits and schools get 50% off the Team plan.' },
            { title: 'Where is my data stored?', text: 'In the EU, encrypted at rest and in transit, with daily backups you can export at any time.' },
          ],
        },
      ],
    },
    {
      key: 'contact',
      slug: 'contact',
      title: 'Contact',
      intro: 'Questions about plans, a demo for your team or help with an import? Write to hello@taskline.test and we reply within one working day.',
      blocks: [
        {
          kind: 'form',
          design: 'card-center',
          band: 'cream',
          content: {
            eyebrow: 'Contact',
            title: 'Talk to the Taskline team.',
            body: 'Ask about plans, book a 20-minute demo or get help moving your projects over. We reply within one working day.',
            primary: 'Send message',
            nameLabel: 'Your name',
            emailLabel: 'Work email',
            messageLabel: 'How can we help?',
            note: 'We only use your details to answer your message.',
          },
        },
      ],
    },
  ],
  notFound: [
    { kind: 'text', align: 'center', content: { title: 'This task is not on the board', body: 'The page you were looking for has moved or never existed.' } },
    { kind: 'cta', band: 'brand', content: { title: 'Back on track?', body: 'The features and the plans are one click away.', primary: 'See the features', primaryHref: '/features/', secondary: 'Back to the home page', secondaryHref: '/' } },
  ],
  menus: {
    primary: [
      { title: 'Features', page: 'features' },
      { title: 'Pricing', page: 'pricing' },
      { title: 'Contact', page: 'contact' },
    ],
    footer: [
      { title: 'Features', page: 'features' },
      { title: 'Pricing', page: 'pricing' },
      { title: 'Contact', page: 'contact' },
    ],
  },
  readme: 'The demo builds a SaaS product site: a home page, Features, Pricing (plans and questions) and Contact (a form), the menus, and two original illustrations.',
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE CONTENT — edit this file to change any text, link, or project on the site.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  • Anything wrapped in `todo('…')` is a placeholder. It shows as a dashed
 *    "TODO" marker in `npm run dev` and is hidden from production builds.
 *    `npm run build` prints every remaining TODO so you can track them.
 *  • Only state facts you can back up. Recruiters and clients do check.
 *  • After editing, the dev server restarts and reloads automatically.
 */
import type { Profile } from './types.ts';

export const profile: Profile = {
  site: {
    // Where the site is served (no trailing slash). Any path in it becomes Vite's `base`.
    // GitHub Pages serves this repository at the custom domain set in Settings → Pages; if
    // that domain is removed, use 'https://the-dragon-s-hoard.github.io/TheDragonsHoard'.
    url: 'https://thedragonshoard.dev',
    title: 'Philip R. McDavid-Hodder — Software Engineer',
    description:
      'Philip R. McDavid-Hodder is a full-stack software engineer in Springfield, Tennessee, ' +
      'taking on freelance web application work.',
    locale: 'en_US',
    ogImage: '/og-image.png',
    ogImageAlt: 'Philip R. McDavid-Hodder, Software Engineer',
  },

  // Source artwork lives in /brand (not deployed). After replacing brand/logo.png,
  // run `npm run brand` to regenerate these sizes, the social image and the touch icon.
  brand: {
    logo: {
      src: '/brand/dragon-480.webp',
      srcset: {
        96: '/brand/dragon-96.webp',
        192: '/brand/dragon-192.webp',
        256: '/brand/dragon-256.webp',
        480: '/brand/dragon-480.webp',
        720: '/brand/dragon-720.webp',
        1040: '/brand/dragon-1040.webp',
      },
      alt: 'TheDragonsHoard logo: a green, circuit-patterned dragon typing on a laptop',
      width: 1278,
      height: 1230,
    },
  },

  person: {
    name: 'Philip R. McDavid-Hodder',
    title: 'Software Engineer',
    location: 'Springfield, Tennessee',
    email: 'philiprmcdavid@gmail.com',
    links: {
      github: 'https://github.com/The-Dragon-s-Hoard',
      linkedin: 'https://www.linkedin.com/in/theunprofessionalprofessional/',
      // No résumé yet. To add one, put the PDF in /public and add: resume: '/resume.pdf',
    },
  },

  // Flip `open` to false when you are booked. The header badge updates everywhere.
  availability: {
    open: true,
    openLabel: 'Available for freelance work',
    openShortLabel: 'Available',
    closedLabel: 'Not taking new work right now',
    closedShortLabel: 'Booked',
  },

  hero: {
    eyebrow: 'Full-stack · Freelance · Springfield, Tennessee',
    valueStatement:
      'I build full-stack web applications end to end — data model, API, and interface — ' +
      'and ship them in a state I am willing to put my name on.',
    buildsLead: 'I build',
    builds: [
      'full-stack web applications',
      'APIs and the data models behind them',
      'responsive interfaces that hold up on any screen',
      'tools that help small businesses follow through',
    ],
    // Desktop hero panel: 'code' (an engineer.ts card built from your real details) or
    // 'logo' (the dragon, large). The dragon is always in the header medallion.
    visual: 'code',
  },

  credibility: {
    yearsExperience: 4,
    // shippedProjects is left out until something launches; add e.g. `shippedProjects: 1,`.
    coreTechnologies: [
      'TypeScript',
      'JavaScript',
      'React',
      'Next.js',
      'Node.js',
      'Supabase / PostgreSQL',
      'React Native',
      'Expo',
    ],
    education: 'Lambda School — Full Stack Web Development',
  },

  focusAreas: ['Full-stack development', 'Web application development'],

  work: {
    heading: 'Selected work',
    intro:
      'Products I am building now. Each one is a real problem I am working end to end, from schema ' +
      'to interface. Status labels are literal: nothing is marked shipped until it is.',
    projects: [
      {
        id: 'veldrune',
        title: 'Veldrune',
        summary: 'A household command center for families, roommates, and multigenerational homes.',
        role: 'Solo build — product, design, frontend, and backend',
        stack: ['React', 'TypeScript', 'Vite', 'TanStack Query', 'Radix UI', 'Supabase', 'Vercel'],
        status: 'in-progress',
        link: { href: 'https://github.com/The-Dragon-s-Hoard/veldrune', label: 'View code' },
        // Captured from Veldrune's sample-data mode (no real household data).
        image: {
          src: '/work/veldrune-1280.webp',
          srcset: {
            640: '/work/veldrune-640.webp',
            960: '/work/veldrune-960.webp',
            1280: '/work/veldrune-1280.webp',
            1920: '/work/veldrune-1920.webp',
          },
          alt: 'Veldrune’s Overview page in dark mode: today’s date, a household setup checklist, and tabs for the calendar, shopping, kitchen, chores, pets, health, garden, and budget.',
          width: 1280,
          height: 560,
        },
        problem:
          'Household logistics — chores, schedules, bills, documents — tend to live across group ' +
          'chats, spreadsheets, and one person’s memory. That gets worse when a family spans more ' +
          'than one household structure, because most tools assume there is exactly one.',
        approach:
          'A web app that installs to a phone’s home screen, works offline for reading and ' +
          'shopping, and sends phone notifications. Everyone in the home gets a role, with their ' +
          'own login or managed by someone who has one. Row-level security on every database ' +
          'table is the real permission check, so shared data stays correct as a household’s ' +
          'setup changes.',
        outcome:
          'In active development as a solo build. Working today: a shared calendar with Google ' +
          'Calendar sync, shopping list, pantry, recipe book, meal plan, chores, pets, garden, ' +
          'budget, and messages.',
      },
      {
        id: 'nosh-off',
        title: 'Nosh Off',
        summary:
          'Restaurant and cuisine voting for couples and groups, so “where should we eat?” ends in a decision.',
        role: 'Solo build',
        stack: ['Expo', 'React Native', 'TypeScript', 'Expo Router', 'Zustand'],
        status: 'concept',
        problem:
          'Choosing where to eat is a small decision that stalls easily: everyone defers, nobody ' +
          'commits, and the same few places win by default.',
        approach:
          'A cross-platform mobile app built with Expo and React Native, so one TypeScript ' +
          'codebase runs on iOS, Android, and the web.',
        outcome:
          'Early stage. The app foundation is set up; the voting features are not built yet.',
      },
      {
        id: 'social-anxiety',
        title: 'Social Anxiety',
        summary:
          'A social network built around calm, control, and respect — a better alternative to the large incumbent platforms.',
        role: 'Solo build — product, design, frontend, and backend',
        stack: ['Next.js', 'React', 'Supabase', 'Tailwind CSS', 'Motion', 'Vitest', 'Playwright'],
        status: 'in-progress',
        problem:
          'On the large platforms, people have little say over what they see or who can reach ' +
          'them, and keeping a community safe tends to mean either reading everyone’s messages ' +
          'or not moderating at all.',
        approach:
          'Give people the controls: friends-only posts, optional content warnings, block and ' +
          'mute, and settings for who can send friend requests. Privacy rules are enforced in ' +
          'the database, not only in the app. Moderators get roles, a reports queue, an ' +
          'activity log, and suspensions, without reading private messages. Ten colour themes ' +
          'and adjustable text size cover low vision and colour blindness.',
        outcome:
          'In active development and not yet open to the public. Accounts, posts, friends, live ' +
          'notifications, reporting, data export, and the moderation dashboard are built.',
      },
      {
        id: 'unfinished-business',
        title: 'Unfinished Business',
        summary: 'A follow-up and opportunity recovery tool for one-person businesses.',
        role: 'Solo build',
        stack: ['Next.js', 'React', 'Framer Motion'],
        status: 'in-progress',
        problem:
          'When one person handles the selling, the delivery, and the admin, follow-ups are the first ' +
          'thing to slip — and each missed one is work that quietly goes somewhere else.',
        approach:
          'A recovery inbox that shows who needs a reply today, flags leads going cold, drafts ' +
          'follow-ups from templates (or optionally with Claude), and tracks revenue recovered by ' +
          'channel. Business rules are kept apart from storage, so it can move from a local data ' +
          'file to Supabase without touching the interface.',
        outcome:
          'Runs locally with today, contacts, deals, pipeline, and settings views. Not deployed yet.',
      },
    ],
  },

  capabilities: {
    heading: 'What I do',
    intro: 'Four areas I own on a project, and how I handle each.',
    items: [
      {
        title: 'Product engineering',
        body:
          'I start from the job the software has to do, not the feature list. Before writing code I ' +
          'want to know who uses it, what they do today instead, and what “working” means in one ' +
          'sentence. That keeps scope honest and makes trade-offs easy to explain.',
      },
      {
        title: 'Frontend architecture',
        body:
          'I keep UI code deliberately boring: typed data at the edges, small pieces with one job, ' +
          'and state that lives in one obvious place. Interfaces are built mobile-first and checked ' +
          'at real breakpoints, not only at the width of my monitor.',
      },
      {
        title: 'API and data design',
        body:
          'A data model that does not match reality causes bugs no amount of UI work can fix. I ' +
          'design the schema and API contracts first, name things after the domain, and validate ' +
          'input at the boundary so the rest of the system can trust what it receives.',
      },
      {
        title: 'Performance and accessibility',
        body:
          'I treat both as requirements, not polish. Semantic HTML, keyboard support, and readable ' +
          'contrast go in with the first commit; page weight and load time get measured before ' +
          'release rather than after a complaint.',
      },
    ],
  },

  approach: {
    heading: 'How I work',
    intro: 'The same five steps on every engagement, scaled to its size.',
    steps: [
      {
        title: 'Discover',
        body:
          'I ask what problem we are solving and how we will know it is solved. You get a written ' +
          'summary of scope, risks, and open questions before build work starts.',
      },
      {
        title: 'Design',
        body:
          'I sketch the data model, the main flows, and the parts most likely to change. Decisions ' +
          'are written down with their reasons, so nobody has to reverse-engineer them later.',
      },
      {
        title: 'Build',
        body:
          'I work in small, reviewable increments you can see. Something runs early and gets more ' +
          'complete over time, instead of arriving all at once at the end.',
      },
      {
        title: 'Verify',
        body:
          'Type checks, linting, and automated tests run on every change. I test on real screen ' +
          'sizes and with a keyboard, and fix what I find before calling it done.',
      },
      {
        title: 'Ship',
        body:
          'I deploy with a repeatable process, hand over documentation you can actually use, and ' +
          'stay reachable for the issues that only show up in production.',
      },
    ],
  },

  contact: {
    heading: 'Start a conversation',
    intro:
      'I take on freelance full-stack work: new builds, features for an existing product, or a ' +
      'frontend that needs rebuilding. Tell me what you are working on and I will reply with ' +
      'questions or a next step.',
    subjectPrefix: 'Project inquiry',
    projectTypes: [
      'New product or MVP',
      'Feature work on an existing app',
      'Frontend rebuild',
      'Something else',
    ],
  },
};

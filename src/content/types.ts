/**
 * Content model for the site. Edit values in `profile.ts`, not here.
 *
 * Any field typed `Maybe<T>` accepts either a real value or `todo('note')`.
 * TODOs are shown as dashed markers in `npm run dev` and are omitted entirely
 * from production builds, so a visitor never sees a placeholder.
 */

export interface Todo {
  readonly kind: 'todo';
  readonly note: string;
}

export type Maybe<T> = T | Todo;

/** Mark a value you have not filled in yet. */
export function todo(note: string): Todo {
  return { kind: 'todo', note };
}

export function isTodo(value: unknown): value is Todo {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { kind?: unknown }).kind === 'todo' &&
    typeof (value as { note?: unknown }).note === 'string'
  );
}

export type ProjectStatus = 'shipped' | 'in-progress' | 'concept';

export interface ResponsiveImage {
  /** Default image URL (served from /public), e.g. `/work/hcc-800.webp`. */
  src: string;
  /** Widths you exported, e.g. `{ 400: '/work/hcc-400.webp', 800: '/work/hcc-800.webp' }`. */
  srcset: Record<number, string>;
  alt: string;
  /** Intrinsic size (any consistent scale) — sets the aspect ratio so nothing shifts on load. */
  width: number;
  height: number;
}

export type ProjectImage = ResponsiveImage;

/** A screenshot in a case study. Portrait images (height > width) lay out as phone screens. */
export interface GalleryImage extends ResponsiveImage {
  /** One short line shown under the screenshot. */
  caption: string;
}

export interface CaseStudy {
  /** Meta description for the page (search results and link previews), at most 170 characters. */
  description: string;
  /** Figures shown in a strip near the top of the page. Lower bounds should set atLeast. */
  figures: Stat[];
}

export interface Project {
  /** Stable, URL-safe id. Used for the detail dialog id. */
  id: string;
  title: string;
  summary: string;
  role: Maybe<string>;
  stack: Maybe<string[]>;
  status: ProjectStatus;
  /** Optional public link (live site, repo, or write-up). */
  link?: { href: string; label: string };
  image?: ProjectImage;
  /** Screenshots, shown in the case-study dialog and on the case-study page. */
  gallery?: GalleryImage[];
  /** Give the project its own case-study page at /work/<id>/. */
  caseStudy?: CaseStudy;
  /** Résumé bullets: what was built and how, each one a fact the case study backs up. */
  highlights?: string[];
  /** Résumé date line, e.g. "November 2026 – present". */
  period?: string;
  problem: Maybe<string>;
  approach: Maybe<string>;
  outcome: Maybe<string>;
}

/** Circuit emblem drawn on a capability or approach card (src/render/emblems.ts). */
export type Emblem =
  | 'compass'
  | 'layers'
  | 'database'
  | 'gauge'
  | 'magnifier'
  | 'blueprint'
  | 'brackets'
  | 'shield'
  | 'plane';

/** A headline figure in the credibility bar, also shown on the hero's code card. */
export interface Stat {
  /** Identifier used as the property name on the hero's engineer.ts card. */
  key: string;
  label: string;
  /** A whole number. Counts up when it scrolls into view. */
  value: number;
  /** The figure is a lower bound and is shown with a plus, e.g. 350+. */
  atLeast?: boolean;
  /** Optional word after the figure, e.g. "years". */
  unit?: string;
}

export interface Capability {
  title: string;
  body: string;
  /** Decorative; cards without one take the next in a fixed order. */
  emblem?: Emblem;
}

export interface ApproachStep {
  title: string;
  body: string;
  /** Decorative; steps without one take the next in a fixed order. */
  emblem?: Emblem;
}

export interface Profile {
  site: {
    /** Absolute production URL with no trailing slash. Used for canonical, OG and sitemap. */
    url: string;
    title: string;
    description: string;
    locale: string;
    /** Path under /public. */
    ogImage: string;
    ogImageAlt: string;
  };
  brand: {
    /** Logo shown in the header and hero. Regenerate the files with `npm run brand`. */
    logo: ResponsiveImage;
  };
  person: {
    name: string;
    title: string;
    location: string;
    email: string;
    links: {
      github: string;
      linkedin: string;
      /** Omit when there is no résumé; the link is then not shown. */
      resume?: Maybe<string>;
    };
  };
  availability: {
    open: boolean;
    openLabel: string;
    openShortLabel: string;
    closedLabel: string;
    closedShortLabel: string;
  };
  hero: {
    eyebrow: string;
    valueStatement: string;
    buildsLead: string;
    /** 3–4 short phrases cycled in the hero. */
    builds: string[];
    /** Right-hand hero panel on desktop: the code card ('code') or the large logo ('logo'). */
    visual: 'code' | 'logo';
  };
  credibility: {
    /** Headline figures, in display order. Only figures you can back up. */
    stats: Stat[];
    /** Omit to hide the stat (for example, before anything has launched). */
    shippedProjects?: Maybe<number>;
    coreTechnologies: Maybe<string[]>;
    education: Maybe<string>;
  };
  /** Used for JSON-LD `knowsAbout`. */
  focusAreas: string[];
  /** The résumé page (/resume/) and its PDF. Everything else on it comes from this file. */
  resume: {
    /** Two or three sentences at the top of the résumé. */
    summary: string;
    /** File name offered when the PDF is downloaded. */
    pdfName: string;
  };
  work: {
    heading: string;
    intro: string;
    /** The layers of a build, in order, drawn as one trace under the intro: "end to end". */
    span: string[];
    projects: Project[];
  };
  capabilities: { heading: string; intro: string; items: Capability[] };
  approach: { heading: string; intro: string; steps: ApproachStep[] };
  contact: {
    heading: string;
    intro: string;
    subjectPrefix: string;
    projectTypes: string[];
  };
}

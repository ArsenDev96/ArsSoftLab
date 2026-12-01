/**
 * Site-level content. Kept separate from components so copy can move to a
 * CMS later without touching presentation.
 */

export const SITE = {
  brand: "ArsSoftLab",
  owner: "Arsen Manukyan",
  role: "Software Engineer",
  title: "Arsen Manukyan — Inside My Lab | ArsSoftLab",
  description:
    "Explore the lab of software engineer Arsen Manukyan: products, tools and ideas across education, engineering, play, creative work and experience.",
  /** Email link used by the header's Let’s Talk button (and, M1.5F, every other contact action). */
  contactHref: "mailto:arsmanukyandev@gmail.com?subject=Let's%20Talk",
} as const;

/**
 * M1.5F: the creator's public profiles. Only destinations that are verified: the email address the site has published
 * since M1.1 (SITE.contactHref), and the GitHub account that owns this repository and the project repositories
 * (docs/m1.4l/*-CONTENT-AUDIT.md). LinkedIn and a CV are not listed: none has been verified or supplied
 * (docs/m1.5f/PROFESSIONAL-IDENTITY-CONTACT.md). Never add a profile here that the owner hasn't confirmed.
 */
export const PROFILES = {
  email: "arsmanukyandev@gmail.com",
  github: "https://github.com/ArsenDev96",
} as const;

/**
 * M1.5F: the About panel (components/lab/AboutPanel.tsx). Facts from the owner's brief and the project data: about
 * seven years of professional full-stack work as of 2026, backend-focused (Node.js, NestJS, TypeScript, PHP); the
 * products are the lab's own projects (developer tools: SQLOrbit, TableRefresh; education: AriMap, Armat; a game: AZIZ).
 * No employer, client, metric or qualification is named.
 */
export const ABOUT = {
  title: "Arsen Manukyan",
  // A no-break space joins "I work", so a line never ends on a lone "I".
  intro:
    "Full-stack software engineer with seven years of experience, specializing in backend development and system architecture. I work with Node.js, NestJS, TypeScript and PHP.",
  products:
    "I also build independent products—from developer tools to educational platforms and games. Explore them throughout this lab.",
} as const;

export const HERO = {
  eyebrow: "Inside my lab",
  /** Lines are kept explicit to match the approved line breaks. */
  lines: ["Explore my world", "of products, tools", "and"],
  highlight: "ideas.",
} as const;

export type NavIconName = "home" | "projects" | "experience" | "user";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconName;
}

/**
 * Only the Lab exists in M1.1, so the other entries jump to their in-lab
 * anchors. They become real routes once those pages are approved.
 */
export const NAV_ITEMS: NavItem[] = [
  { label: "Lab", href: "/", icon: "home" },
  { label: "Projects", href: "#lab-stations", icon: "projects" },
  { label: "Experience", href: "#station-experience", icon: "experience" },
  // M1.5F: opens the About panel in the lab (AboutPanel); from a project page, `/#about` opens it on arrival.
  { label: "About", href: "#about", icon: "user" },
];

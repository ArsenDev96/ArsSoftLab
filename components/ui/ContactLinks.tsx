import type { CSSProperties } from "react";
import { PROFILES, SITE } from "@/data/site";
import { SendIcon } from "./icons";

/**
 * M1.5F: the creator's contact links, one component for the About panel and the project pages. Email (the primary
 * contact: SITE.contactHref, the address the site has published since M1.1) and the verified GitHub profile; nothing
 * else until the owner confirms it (data/site.ts PROFILES). No hooks: usable from server and client components.
 *
 * Accessible names say where each link goes: "Email me at …" (the visible "Email me" first, so voice control matches
 * it) and "GitHub profile (opens in a new tab)". Callers give the look (`linkClassName`, `linkStyle`) and the layout
 * (`className`, `style`); `showAddress` writes the address out, for visitors without a mail client.
 */
export function ContactLinks({
  className = "",
  style,
  linkClassName = "",
  linkStyle,
  iconStyle,
  showAddress = false,
}: {
  className?: string;
  style?: CSSProperties;
  linkClassName?: string;
  linkStyle?: CSSProperties;
  iconStyle?: CSSProperties;
  showAddress?: boolean;
}) {
  return (
    <ul className={className} style={style}>
      <li>
        <a href={SITE.contactHref} className={linkClassName} style={linkStyle}>
          <SendIcon aria-hidden="true" style={iconStyle} className="shrink-0 text-[#fbcf86]" />
          {showAddress ? (
            <span>
              <span className="sr-only">Email me at </span>
              {PROFILES.email}
            </span>
          ) : (
            <span>
              Email me<span className="sr-only"> at {PROFILES.email}</span>
            </span>
          )}
        </a>
      </li>
      <li>
        <a href={PROFILES.github} target="_blank" rel="noopener noreferrer" className={linkClassName} style={linkStyle}>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
            style={iconStyle}
          >
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
          <span>
            GitHub<span className="sr-only"> profile (opens in a new tab)</span>
          </span>
        </a>
      </li>
    </ul>
  );
}

import { useEffect, useState, type RefObject } from "react";

/**
 * M1.4Z (`/lab-v2` only): landscape phones, wider than 5:4 but at most 1023 px wide and 500 px tall, where the scene's
 * in-scene labels are 10-12 px tall. The station dock (MobileLab) is shown there. Keep in step with globals.css.
 * docs/m1.4l/ANDROID-ACCESSIBILITY-FIXES.md.
 *
 * Kept apart from MobileLab so that LabStations, which the homepage also renders, doesn't pull the compact header and
 * the dock into the homepage's scripts.
 */
export const LANDSCAPE_PHONE_QUERY = "(max-width: 1023.98px) and (max-height: 500px) and (min-aspect-ratio: 5001/4000)";

/**
 * True while the landscape-phone dock is shown, on this page only ([data-lab-mobile]; the homepage has no dock).
 * There the in-scene station labels stay in view and still take taps, but LabStations leaves them out of the
 * accessibility tree and the Tab order, so each station is exposed once: as its dock button. (Station mode hides the
 * labels outright.) False on the server and during hydration, so the first render matches.
 */
export function useLandscapeDock(ref: RefObject<Element | null>): boolean {
  const [docked, setDocked] = useState(false);
  useEffect(() => {
    if (!ref.current?.closest("[data-lab-mobile]")) return;
    const mq = window.matchMedia(LANDSCAPE_PHONE_QUERY);
    const sync = () => setDocked(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [ref]);
  return docked;
}

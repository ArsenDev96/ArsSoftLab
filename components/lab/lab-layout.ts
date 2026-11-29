/**
 * M1.4V (`/lab-v2` only): which renderer a request is served with, before the browser can say.
 *
 * The renderer follows the station-mode media query (MobileLab's STATION_MODE_QUERY): the mobile station view
 * (MobileStationScene) in station mode, the scene (Cinematic or Static Lite) otherwise. Only the browser can evaluate
 * the query, so the server guesses and the client corrects (LabRendererSwitch). The guess decides what the first
 * response references: the Cinematic scene's preloads and images are in it only when the server renders the scene.
 *
 * The cookie records this browser's own media-query result, written by LabRendererSwitch on every load and every
 * change. Without it (a first visit), the request's mobile flag is the guess (app/lab-v2/page.tsx).
 */
export const LAB_LAYOUT_COOKIE = "lab-layout";
export type LabLayout = "station" | "scene";

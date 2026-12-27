/**
 * Opening animation: what it says and shows.
 *
 * The tiles always use the project's current picture from projects.ts, so you can
 * change a drawing, title or link there without touching the intro.
 *
 * phrase  text typed under the name
 * slug    project whose tile the figure turns into ('upcoming' = the blurred future-project tile)
 * figure  moving picture shown large: a film in public/intro, or 'ray' (drawn live)
 * size    film size in pixels (only the proportions matter)
 * seat    optional [x, y, width, height] in % of the tile: where the figure sits in the
 *         drawing, so one melts into the other. Leave it out and it lands in the middle.
 * hold    seconds the figure stays large
 * closeUp optional push-in while the film plays: when it starts and how long it takes (seconds),
 *         and the part of the tile to end on, [x, y, width, height] in %
 */
export interface IntroAct {
  phrase: string;
  slug: string;
  figure: string;
  size: [number, number];
  seat?: [number, number, number, number];
  hold: number;
  closeUp?: { at: number; seconds: number; view: [number, number, number, number] };
}

export const introActs: IntroAct[] = [
  {
    phrase: 'Bio-inspired soft robotics',
    slug: 'microspine_gripper',
    figure: '/intro/gripper.mp4',
    size: [530, 410],
    seat: [-5.556, 40.833, 58.889, 68.333],
    hold: 2.95,
  },
  {
    phrase: 'compliant mechanisms',
    slug: 'compliant-chronograph',
    figure: '/intro/watch.mp4',
    size: [412, 270],
    seat: [2, 53, 45.778, 45],
    hold: 3.7,
  },
  {
    phrase: 'mechanical design',
    slug: 'soft-space-gripper',
    figure: '/intro/space-gripper.mp4',
    size: [544, 810],
    seat: [-6.667, -9.667, 60.444, 135],
    hold: 4.1,
    closeUp: { at: 2.7, seconds: 1.6, view: [5.6, 6.5, 37.8, 86.5] },
  },
];

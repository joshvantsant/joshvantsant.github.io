import { useEffect, useRef } from 'react';
import { photographerInfo } from '@/data/photographer';
import { projects } from '@/data/projects';
import { introActs } from '@/data/intro';
import { markIntroSeen } from '@/lib/intro';
import { MantaRay } from './MantaRay';

/* ────────────────────────────────────────────────────────────────────────────
 * Opening animation. What it says and shows is set in src/data/intro.ts.
 *
 * One clock drives everything: render(t) places every element for time t.
 * A figure and its tile share one box, 900 × 600 units, that moves as a whole:
 * large → small tile → place in the project grid. The figure fades into the
 * project's current picture on the way, so the tiles are never baked in.
 * ──────────────────────────────────────────────────────────────────────────── */

const TYPE_START = 0.45;     // seconds before the first letter
const LIFT = 1.15;           // the name moves up
const NAME_SCALE = 0.46;     // size of the name while the figures play
const DROP = 1.25;           // figure → tile
const LAND = 1.5;            // everything → projects page
const SKIP = 1.1;            // the same, when the visitor scrolls, clicks or presses a key

const [FIRST, ...OTHERS] = photographerInfo.name.toUpperCase().split(' ');
const LINES = [FIRST, OTHERS.join(' ')];

const acts = introActs.filter((a) => a.slug === 'upcoming' || projects.some((p) => p.slug === a.slug));

// ── Typing: slightly uneven, with a breath at spaces and commas ─────────────
const typing = (text: string, from: number, pace: number) => {
  let t = from;
  return text.split('').map((c, i) => {
    const at = t;
    t += pace * (0.75 + 0.5 * Math.abs(Math.sin(i * 12.9898 + text.length))) + (c === ' ' ? pace * 0.35 : 0);
    return at;
  });
};
const NAME_AT = typing(LINES.join(''), TYPE_START, 0.085);
const nameEnd = NAME_AT[NAME_AT.length - 1] + 0.1;
const LIFT_AT = nameEnd + 0.4;

const TIMES = (() => {
  let type = LIFT_AT + 0.8;
  return acts.map((a, i) => {
    const text = (i ? ', ' : '') + a.phrase;
    const letters = typing(text, type, 0.042);
    const figure = type + 0.15;
    const drop = figure + 0.5 + a.hold;
    const out = { text, letters, typed: letters[letters.length - 1] + 0.12, figure, drop };
    type = drop + 0.4;                        // the next phrase starts while this one is still dropping
    return out;
  });
})();
const LAND_AT = (TIMES.length ? TIMES[TIMES.length - 1].drop + DROP : LIFT_AT) + 0.1;

// ── Easing ──────────────────────────────────────────────────────────────────
const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
const span = (t: number, a: number, d: number) => clamp((t - a) / d);
const soft = (u: number) => u * u * u * (u * (6 * u - 15) + 10);
/** one easing for every move: soft start, soft landing: cubic-bezier(.5, 0, .2, 1) */
const glide = (x: number) => {
  if (x <= 0 || x >= 1) return clamp(x);
  let u = x;
  for (let i = 0; i < 6; i++) {
    const v = 1 - u, fx = 3 * v * v * u * 0.5 + 3 * v * u * u * 0.2 + u * u * u - x;
    const dx = 3 * v * v * 0.5 + 6 * v * u * (0.2 - 0.5) + 3 * u * u * (1 - 0.2);
    u = clamp(u - fx / (dx || 1));
  }
  return 3 * (1 - u) * u * u + u * u * u;
};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

type Pose = { x: number; y: number; s: number };   // top-left corner and scale
/** Move the centre in a straight line and change size at an even rate. */
const mix = (a: Pose, b: Pose, u: number, w: number, h: number): Pose => {
  const s = a.s * Math.pow(b.s / a.s, u);
  return {
    s,
    x: lerp(a.x + (a.s * w) / 2, b.x + (b.s * w) / 2, u) - (s * w) / 2,
    y: lerp(a.y + (a.s * h) / 2, b.y + (b.s * h) / 2, u) - (s * h) / 2,
  };
};
const place = (el: HTMLElement, p: Pose) => { el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) scale(${p.s})`; };

/** Figure box inside the 900 × 600 tile: its seat, or centred when none is given. */
const seatOf = (i: number) => {
  const { seat, size: [w, h] } = acts[i];
  if (seat) return { x: seat[0] * 9, y: seat[1] * 6, w: seat[2] * 9, h: seat[3] * 6 };
  const k = Math.min(810 / w, 540 / h);
  return { x: (900 - w * k) / 2, y: (600 - h * k) / 2, w: w * k, h: h * k };
};

/** Paint the project's current picture once, so moving the tile costs nothing. */
async function paintTile(canvas: HTMLCanvasElement, src: string) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const k = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
}

interface IntroProps {
  onLand: () => void;   // the page underneath starts to appear
  onDone: () => void;   // remove the overlay
}

export function Intro({ onLand, onDone }: IntroProps) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const $ = <T extends HTMLElement>(q: string) => Array.from(el.querySelectorAll<T>(q));
    const backdrop = $('[data-backdrop]')[0];
    const lines = $('[data-line]');
    const letters = $('[data-letter]');
    const nameCaret = $('[data-name-caret]')[0];
    const phrases = $('[data-phrases]')[0];
    const words = $('[data-phrase]');
    const chars = words.map((w) => Array.from(w.querySelectorAll<HTMLElement>('span')));
    const caret = $('[data-caret]')[0];
    const boxes = $('[data-box]');
    const figures = $('[data-figure]');
    const films = figures.map((f) => f.querySelector('video'));
    const tiles = $<HTMLCanvasElement>('[data-tile]');
    const blur = $('[data-blur]')[0];
    const label = $('[data-label]')[0];
    const last = acts.length - 1;

    markIntroSeen();
    const page = document.documentElement;
    page.dataset.intro = 'on';   // hides the small name in the header until the big one lands there
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    // ── Layout ──────────────────────────────────────────────────────────────
    let big: Pose[] = [], small: Pose[] = [], stage: Pose[] = [], close: Pose[] = [], slot: Pose[] = [], grid: Pose[] = [], logo: Pose[] = [];
    let size: { w: number; h: number }[] = [];
    let carets: { x: number; y: number }[][] = [];
    let centres: number[] = [];   // how far to move the line so that what is typed so far sits centred
    let nameCarets: { line: number; x: number }[] = [];

    const measure = () => {
      const vw = page.clientWidth, vh = window.innerHeight;
      size = lines.map((l) => ({ w: l.offsetWidth, h: l.offsetHeight }));
      const track = parseFloat(getComputedStyle(lines[0]).letterSpacing) || 0;   // space after the last letter
      const row = (s: number, top: number) => {
        let y = top;
        return size.map(({ w, h }) => { const p = { s, x: (vw - (w - track) * s) / 2, y }; y += h * s; return p; });
      };
      const total = size[0].h + size[1].h;
      big = row(1, (vh - total) / 2);
      const top = Math.max(vh * 0.05, 24);
      small = row(NAME_SCALE, top);
      nameCarets = letters.map((l) => ({ line: lines.indexOf(l.parentElement!), x: l.offsetLeft + l.offsetWidth - track * 0.6 }));

      const lineY = top + total * NAME_SCALE + 14;
      phrases.style.top = `${lineY}px`;
      carets = chars.map((cs) => cs.map((c) => ({ x: c.offsetLeft + c.offsetWidth, y: c.offsetTop })));

      const full = chars.length ? carets[last][carets[last].length - 1].x : 0;
      centres = carets.map((cs) => (full - cs[cs.length - 1].x) / 2);

      const tileW = Math.min(230, vw * 0.2, vh * 0.27), tileH = (tileW * 2) / 3, gap = 28;
      const slotY = vh - tileH - Math.max(vh * 0.04, 22);
      const x0 = (vw - acts.length * tileW - last * gap) / 2;
      slot = acts.map((_, i) => ({ s: tileW / 900, x: x0 + i * (tileW + gap), y: slotY }));

      const areaTop = lineY + phrases.offsetHeight + 20, areaH = slotY - 24 - areaTop, areaW = Math.min(vw - 80, 1100);
      stage = acts.map((_, i) => {
        const f = seatOf(i);
        const room = i ? areaH : areaH + tileH * 0.5;       // no tiles below the first figure yet
        const s = Math.min(room / f.h, areaW / f.w);
        return { s, x: vw / 2 - s * (f.x + f.w / 2), y: areaTop + room / 2 - s * (f.y + f.h / 2) };
      });

      close = acts.map(({ closeUp }, i) => {
        if (!closeUp) return stage[i];
        const [x, y, w, h] = closeUp.view, s = Math.min((areaH * 0.97) / (h * 6), areaW / (w * 9));
        return { s, x: vw / 2 - s * (x + w / 2) * 9, y: areaTop + areaH / 2 - s * (y + h / 2) * 6 };
      });

      grid = acts.map(({ slug }) => {
        const r = document.querySelector(`[data-intro-tile="${slug}"]`)!.getBoundingClientRect();
        return { s: r.width / 900, x: r.left, y: r.top };
      });
      logo = lines.map((_, i) => {
        const r = document.querySelector(`[data-logo-part="${i}"]`)!.getBoundingClientRect();
        const s = r.width / size[i].w;
        return { s, x: r.left, y: r.top + r.height / 2 - (size[i].h * s) / 2 };
      });
    };

    // ── One frame ───────────────────────────────────────────────────────────
    const count = (times: number[], t: number) => { let n = 0; while (n < times.length && times[n] <= t) n++; return n; };
    const shown = [-1, ...acts.map(() => -1)];
    /** Letters only ever appear, never disappear, and the caret never blinks. */
    const reveal = (k: number, els: HTMLElement[], n: number) => {
      if (shown[k] === n) return;
      shown[k] = n;
      els.forEach((e, i) => { e.style.opacity = i < n ? '1' : '0'; });
    };

    const soften = (k: number) => { blur.style.filter = k > 0.03 ? `blur(${(7.5 * k).toFixed(1)}px)` : ''; };
    const pin = (p: Pose) => { label.style.transform = `translate3d(${p.x + p.s * 450}px, ${p.y + p.s * 300}px, 0) translate(-50%, -50%)`; };
    const nowName: Pose[] = [], nowBox: Pose[] = [];   // where everything is at this moment

    const render = (t: number) => {
      // name
      const lift = glide(span(t, LIFT_AT, LIFT));
      lines.forEach((l, i) => {
        const p = mix(big[i], small[i], lift, size[i].w, size[i].h);
        place(l, p);
        nowName[i] = p;
      });
      const n = count(NAME_AT, t);
      reveal(0, letters, n);
      const nc = nameCarets[Math.max(n - 1, 0)], lp = big[nc.line];
      nameCaret.style.transform = `translate3d(${n ? lp.x + nc.x : big[0].x}px, ${lp.y + size[nc.line].h * 0.14}px, 0)`;
      nameCaret.style.height = `${size[0].h * 0.72}px`;
      nameCaret.style.opacity = String(span(t, 0.05, 0.25) * (1 - span(t, nameEnd + 0.1, 0.25)));

      // phrases
      let c: { x: number; y: number } | null = null, co = 0;
      TIMES.forEach((a, i) => {
        const k = count(a.letters, t);
        reveal(i + 1, chars[i], k);
        words[i].style.opacity = String(1 - 0.45 * soft(span(t, a.drop, 0.8)));
        if (k) { c = carets[i][k - 1]; co = 1 - span(t, a.typed, 0.25); }
      });
      caret.style.opacity = String(co);
      if (c) caret.style.transform = `translate3d(${(c as { x: number }).x + 2}px, ${(c as { y: number }).y}px, 0)`;
      const shift = TIMES.reduce((x, a, i) => (i ? lerp(x, centres[i], glide(span(t, a.letters[0] - 0.55, 1.2))) : x), centres[0] ?? 0);
      phrases.style.transform = `translate3d(${shift}px, 0, 0)`;
      phrases.style.opacity = String(1 - span(t, LAND_AT - 0.35, 0.4));

      // figures and tiles
      TIMES.forEach((a, i) => {
        const seen = soft(span(t, a.figure, 0.8));
        const u = glide(span(t, a.drop, DROP));
        const push = acts[i].closeUp;
        const from = push ? mix(stage[i], close[i], soft(span(t, a.figure + push.at, push.seconds)), 900, 600) : stage[i];
        const p = mix(from, slot[i], u, 900, 600);
        p.y += 14 * (1 - seen);
        place(boxes[i], p);
        nowBox[i] = p;
        boxes[i].style.opacity = String(seen);
        const upcoming = acts[i].slug === 'upcoming';
        const swap = soft(span(t, a.drop + DROP * 0.34, DROP * 0.4));
        tiles[i].style.opacity = String(swap);
        if (!upcoming) {
          figures[i].style.opacity = String(1 - soft(span(t, a.drop + DROP * 0.45, DROP * 0.4)));
        }
        if (upcoming) {
          soften(swap);
          label.style.opacity = String(soft(span(t, a.drop + DROP * 0.45, 0.5)));
          pin(p);
        }
      });
    };

    // ── Clock ───────────────────────────────────────────────────────────────
    let raf = 0, before = 0, t = 0, waited = 0, landed = false, alive = true;
    const started = acts.map(() => false);

    const tick = (now: number) => {
      const dt = Math.min((now - before) / 1000, 0.05);
      before = now;
      // Wait for a film that is still loading, for a few seconds at most.
      const next = TIMES.findIndex((a, i) => !started[i] && t + dt >= a.figure);
      const film = next >= 0 ? films[next] : null;
      if (film && (film.error || waited > 5)) return leave();   // no film: go straight to the projects
      if (film && film.readyState < 3) waited += dt;
      else {
        if (next >= 0) { started[next] = true; film?.play().catch(() => {}); }
        t += dt;
      }
      render(t);
      if (t >= LAND_AT) return morph(LAND);
      raf = requestAnimationFrame(tick);
    };

    /**
     * Morph to the projects page from wherever things are now: at the end of the
     * intro, or halfway through it when the visitor skips.
     */
    const morph = (seconds: number) => {
      if (landed) return;
      landed = true;
      cancelAnimationFrame(raf);
      if (!nowName.length) { measure(); render(0); }        // skipped before the first frame
      const names = nowName.map((p) => ({ ...p })), from = nowBox.map((p) => ({ ...p }));
      measure();
      const num = (e: HTMLElement) => parseFloat(e.style.opacity || '0');
      const seen = boxes.map(num), pics = tiles.map(num), figs = figures.map((f) => (f.style.opacity === '' ? 1 : num(f)));
      const blurred = pics[last], tag = num(label);
      const fading = [phrases, caret, nameCaret].map((e) => ({ e, o: num(e) }));
      grid.forEach((g, i) => {
        // not on stage yet: it simply grows into its place
        if (seen[i] < 0.05) from[i] = { s: g.s * 0.92, x: g.x + g.s * 36, y: g.y + g.s * 24 };
      });
      letters.forEach((l) => { l.style.transition = 'opacity .35s'; l.style.opacity = '1'; });
      onLand();

      const begin = performance.now();
      const step = (now: number) => {
        const x = clamp((now - begin) / 1000 / seconds), u = glide(x), early = soft(span(x, 0, 0.55));
        lines.forEach((l, i) => {
          const p = mix(names[i], logo[i], u, size[i].w, size[i].h);
          // the first line slides aside a little sooner, so the two never cross as they join up
          if (i === 0) p.x = mix(names[0], logo[0], 1 - Math.pow(1 - u, 2.4), size[0].w, size[0].h).x;
          place(l, p);
        });
        boxes.forEach((b, i) => {
          const p = mix(from[i], grid[i], u, 900, 600);
          place(b, p);
          b.style.opacity = String(lerp(seen[i], 1, early));
          tiles[i].style.opacity = String(lerp(pics[i], 1, early));
          if (acts[i].slug === 'upcoming') { soften(lerp(blurred, 1, early)); label.style.opacity = String(lerp(tag, 1, early)); pin(p); }
          else figures[i].style.opacity = String(lerp(figs[i], 0, soft(span(x, 0.15, 0.5))));
        });
        fading.forEach(({ e, o }) => { e.style.opacity = String(o * (1 - span(x, 0, 0.3))); });
        backdrop.style.opacity = String(1 - soft(span(x, 0.2, 0.7)));
        if (x < 1) raf = requestAnimationFrame(step);
        else if (alive) onDone();
      };
      raf = requestAnimationFrame(step);
    };
    const leave = () => morph(SKIP);

    // ── Skip on any scroll, tap or key ──────────────────────────────────────
    const onSkip = () => leave();
    const onWheel = (e: Event) => { if (e.cancelable) e.preventDefault(); leave(); };
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      leave();
    };
    const onResize = () => { if (landed) return; measure(); render(t); };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchmove', onWheel, { passive: false });
    window.addEventListener('scroll', onSkip, { passive: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    el.addEventListener('click', onSkip);

    // Prepare the tiles and the font before the first letter, so nothing heavy happens mid-animation.
    const pictures = acts.map((a, i) => {
      const p = projects.find((q) => q.slug === a.slug);
      return p ? paintTile(tiles[i], p.drawing ?? p.coverImage).catch(() => {}) : null;
    });
    const patience = new Promise((r) => setTimeout(r, 2500));
    Promise.race([Promise.all([document.fonts?.ready, ...pictures]), patience]).then(() => {
      if (!alive || landed) return;
      measure();
      render(0);
      raf = requestAnimationFrame((now) => { before = now; tick(now); });
    });

    return () => {
      alive = false;
      delete page.dataset.intro;
      cancelAnimationFrame(raf);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchmove', onWheel);
      window.removeEventListener('scroll', onSkip);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('click', onSkip);
    };
  }, [onLand, onDone]);

  return (
    <div ref={root} aria-hidden="true" className="fixed inset-0 z-[60] overflow-hidden select-none">
      <div data-backdrop className="absolute inset-0 bg-background" />

      {/* tiles already in place lie in front of the next film, so its background never covers them */}
      <div className="absolute inset-0 isolate">
        {acts.map((a, i) => {
          const f = seatOf(i);
          const upcoming = a.slug === 'upcoming';
          const box = { left: f.x, top: f.y, width: f.w, height: f.h };
          return (
            <div key={a.slug} data-box style={{ zIndex: acts.length - i }} className="absolute left-0 top-0 w-[900px] h-[600px] origin-top-left opacity-0 will-change-transform">
              <div {...(upcoming ? { 'data-blur': '' } : {})} className="absolute inset-0">
                {/* the project's picture; just a soft grey field for the upcoming one */}
                <canvas data-tile width={1350} height={900} className={`absolute inset-0 w-full h-full opacity-0 will-change-[opacity] ${upcoming ? 'bg-muted' : 'dark:invert'}`} />
                <div data-figure className="absolute will-change-[opacity]" style={box}>
                  {a.figure === 'ray'
                    ? <MantaRay />
                    : <video src={a.figure} muted playsInline preload="auto" className="w-full h-full max-w-none dark:invert-[.96]" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <span data-label className="absolute left-0 top-0 opacity-0 whitespace-nowrap bg-background text-foreground font-mono text-xs uppercase tracking-wider px-3 py-1.5 shadow-sm dark:border dark:border-border">
        In progress
      </span>

      {LINES.map((line) => (
        <div
          key={line}
          data-line
          className="absolute left-0 top-0 origin-top-left will-change-transform whitespace-pre text-5xl sm:text-6xl md:text-8xl lg:text-9xl font-extralight tracking-[0.15em] leading-[1.1]"
        >
          {line.split('').map((c, i) => <span key={i} data-letter className="opacity-0">{c}</span>)}
        </div>
      ))}
      <span data-name-caret className="absolute left-0 top-0 w-[2px] bg-foreground opacity-0" />

      <div data-phrases className="absolute inset-x-0 flex justify-center text-xl md:text-2xl font-light tracking-wide">
        <div className="relative whitespace-pre">
          {TIMES.map(({ text }) => (
            <span key={text} data-phrase>
              {text.split('').map((c, i) => <span key={i} className="opacity-0">{c}</span>)}
            </span>
          ))}
          <span data-caret className="absolute left-0 top-[0.2em] w-px h-[1.1em] bg-foreground opacity-0" />
        </div>
      </div>
    </div>
  );
}

// A strip that drifts sideways on its own, slowly and round and round, and holds still for anyone
// looking at it: a pointer moving over it, a finger, keyboard focus, a scroll it didn't make.
// For someone who asked for less motion it never moves, and it only runs while on screen.
//
// The strip is a scroll container whose only child (the track) holds one list. A copy of the list
// goes in front of it and the strip opens one copy along, so from the first moment the album's end
// is already trailing off to the left of its first photo: it has no beginning, only a place it is
// at. (The copy used to go behind, and the strip opened on bare paper with one side missing.)

interface Options {
  /** CSS pixels a second. */
  speed?: number;
  /** Anything else that should hold it still, asked every frame (a photo open full-screen). */
  held?: () => boolean;
}

export interface Drift {
  /** Hold still for a while: someone is about to move the strip by hand. */
  hold(ms: number): void;
  /** Make room to go this far either way, coming round first if need be. Nothing is seen to move. */
  room(by: number): void;
  /** Whether it comes round, so there is always somewhere to go either way. */
  endless: boolean;
}

export function drift(strip: HTMLElement, { speed = 20, held = () => false }: Options = {}): Drift {
  const track = strip.firstElementChild as HTMLElement;
  const original = track.firstElementChild as HTMLElement;

  let restUntil = 0;
  const hold = (ms: number) => (restUntil = Math.max(restUntil, performance.now() + ms));
  // An album shorter than the screen can't come round without a gap: it simply stays put.
  if (original.getBoundingClientRect().width < strip.clientWidth) return { hold, room: () => {}, endless: false };

  // Copied inside a document with no window, where pictures never load: Chrome fetches a copied
  // picture the moment it is copied, lazy or not, and the copy would cost the whole album on arrival.
  const copy = document.implementation.createHTMLDocument('').importNode(original, true) as HTMLElement;
  copy.setAttribute('aria-hidden', 'true');
  // Clickable, but never a second time round for a keyboard or a screen reader.
  for (const el of copy.querySelectorAll('a, button, [tabindex]')) el.setAttribute('tabindex', '-1');
  // Its pictures go without addresses until they are wanted. And they are drawn along with their
  // black prints, never a moment after: nobody should see the strip come round.
  const pictures = [...copy.querySelectorAll('img')].map((img) => {
    const kept = { img, src: img.getAttribute('src'), srcset: img.getAttribute('srcset') };
    img.removeAttribute('srcset');
    img.removeAttribute('src');
    img.decoding = 'sync';
    return kept;
  });
  // Last in the document, so a keyboard and a screen reader meet the album itself first; first on
  // the strip, so the eye finds the album's end already there.
  copy.style.order = '-1';
  track.append(copy);

  // Where the copy begins, and how long one round is. Measured afresh whenever the window changes:
  // the padding that lines the album up with the text grows with it even when the photos don't.
  // Sub-pixel, so coming round never nudges.
  let start = 0;
  let length = 0;
  const measure = () => {
    start = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    length = original.getBoundingClientRect().left - copy.getBoundingClientRect().left;
  };
  measure();
  // One round along, before anything is painted: the first photo stays exactly where it was.
  let pos = length;
  let expected = 0;
  const go = (to: number) => (strip.scrollLeft = expected = Math.floor(to));
  go(pos);

  // One round further on or back is the same picture, so the step can be taken at any time without
  // being seen. It is taken as late as possible: the album goes by whole before any of the copy.
  const end = () => start + 2 * length - strip.clientWidth;
  const room = (by: number) => {
    // Someone's hand is on it, and may go back: a screenful more, for that.
    reveal(strip.getBoundingClientRect().left - strip.clientWidth);
    ahead();
    if (strip.scrollLeft + by < start) go(strip.scrollLeft + length);
    else if (strip.scrollLeft + by > end()) go(strip.scrollLeft - length);
  };

  // The copy's pictures are given their addresses from its end back, as far as this point of the
  // screen.
  const reveal = (from: number, now = true) => {
    while (pictures.length && pictures[pictures.length - 1].img.closest('li')!.getBoundingClientRect().right > from) {
      const { img, src, srcset } = pictures.pop()!;
      if (now) img.loading = 'eager';
      if (srcset) img.setAttribute('srcset', srcset);
      if (src) img.setAttribute('src', src);
    }
  };
  // What trails off to the left as the strip opens. On a phone that is nothing.
  const opening = () => reveal(strip.getBoundingClientRect().left + 12, false);
  opening();
  // Nearly round: the screenful it will come round to. The album's own pictures have loaded it.
  const ahead = () => {
    if (strip.scrollLeft > end() - 1.5 * strip.clientWidth) reveal(copy.getBoundingClientRect().right - strip.clientWidth);
  };

  const resized = new ResizeObserver(() => {
    // Not yet moved, it stays in line with the text as the window changes.
    const unmoved = Math.abs(strip.scrollLeft - length) < 2;
    measure();
    if (unmoved) go((pos = length));
    opening();
  });
  resized.observe(original);
  resized.observe(strip);

  // A scroll it didn't make is someone's hand: a swipe, a wheel, a key. It waits for them. A hand
  // that reaches either end comes round too, so nobody ever meets the bare edge.
  strip.addEventListener('scroll', () => {
    if (Math.abs(strip.scrollLeft - expected) <= 1.5) return;
    hold(2500);
    // Except while a keyboard is on one of the photos: it would come round without the one it is on.
    if (!strip.querySelector(':focus-visible')) room(0);
  }, { passive: true });
  strip.addEventListener('pointerdown', () => room(0), { passive: true });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return { hold, room, endless: true };

  let last = 0;
  let frame = 0;
  let focused = false;
  let pointer = '';
  // A pointer's own hold is kept apart, so its leaving lets go of that and nothing else.
  let pointerUntil = 0;
  const tick = (t: number) => {
    frame = requestAnimationFrame(tick);
    if (focused || t < restUntil || t < pointerUntil || held()) {
      last = 0;
      track.style.transform = '';
      return;
    }
    // Carry on from wherever a hand left it.
    if (!last) pos = strip.scrollLeft;
    pos += (speed * Math.min(t - (last || t), 50)) / 1000;
    last = t;
    if (pictures.length) ahead();
    if (pos > end()) pos -= length;
    // Whole pixels by scrolling, the fraction by a transform: it glides at any speed.
    go(pos);
    track.style.transform = pos > expected ? `translateX(${(expected - pos).toFixed(2)}px)` : '';
  };
  new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame);
    last = 0;
    if (entries[entries.length - 1].isIntersecting) frame = requestAnimationFrame(tick);
  }).observe(strip);

  // A pointer that moves over it is someone looking; one that only rests there isn't.
  strip.addEventListener('pointermove', (event) => {
    const at = `${event.clientX},${event.clientY}`;
    if (event.pointerType !== 'touch' && at !== pointer) pointerUntil = performance.now() + 3000;
    pointer = at;
  });
  strip.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch') pointerUntil = 0;
  });
  strip.addEventListener('pointerdown', (event) => event.pointerType === 'touch' && hold(4000));
  strip.addEventListener('pointerup', (event) => event.pointerType === 'touch' && hold(3000));
  // Reached by keyboard it holds still to be read; a click doesn't freeze it for good.
  strip.addEventListener('focusin', (event) => (focused = (event.target as Element).matches(':focus-visible')));
  strip.addEventListener('focusout', () => (focused = false));

  return { hold, room, endless: true };
}

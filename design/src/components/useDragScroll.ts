import { animate } from 'motion/react';
import { useEffect, useRef } from 'react';

/** Lets a mouse fling a horizontal scroller. Touch and trackpads already scroll natively. */
export function useDragScroll() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let glide: { stop: () => void } | undefined;
    let drag: { x: number; left: number; moved: boolean; lastX: number; lastT: number; speed: number } | null = null;

    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      glide?.stop();
      drag = { x: e.clientX, left: el.scrollLeft, moved: false, lastX: e.clientX, lastT: e.timeStamp, speed: 0 };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      // The stage may be scaled down, so convert screen pixels to layout pixels.
      const scale = el.getBoundingClientRect().width / el.offsetWidth;
      if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true;
      if (!drag.moved) return;
      el.scrollLeft = drag.left - (e.clientX - drag.x) / scale;
      const dt = e.timeStamp - drag.lastT;
      if (dt > 0) drag.speed = (-(e.clientX - drag.lastX) / scale / dt) * 1000;
      drag.lastX = e.clientX;
      drag.lastT = e.timeStamp;
    };
    const up = () => {
      if (drag?.moved) {
        glide = animate(el.scrollLeft, el.scrollLeft, {
          type: 'inertia',
          velocity: drag.speed,
          timeConstant: 220,
          onUpdate: (v) => (el.scrollLeft = v),
        });
        // A drag that ends on a button must not also press it.
        const swallow = (e: MouseEvent) => {
          e.stopPropagation();
          e.preventDefault();
        };
        el.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => el.removeEventListener('click', swallow, { capture: true }));
      }
      drag = null;
    };

    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      glide?.stop();
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  return ref;
}

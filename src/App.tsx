/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, RotateCcw } from 'lucide-react';

interface BandColor {
  name: string;
  className: string;
}

interface Band extends BandColor {
  id: number;
  isNew?: boolean;
}

const INITIAL_COLORS: readonly BandColor[] = [
  { name: 'Orange', className: 'bg-orange-500' },
  { name: 'Yellow', className: 'bg-yellow-400' },
  { name: 'Blue', className: 'bg-blue-600' },
  { name: 'Green', className: 'bg-green-600' },
  { name: 'Red', className: 'bg-red-600' },
  { name: 'Black', className: 'bg-black' },
  { name: 'Sky blue', className: 'bg-sky-400' },
  { name: 'Violet', className: 'bg-violet-600' },
  { name: 'Peach', className: 'bg-[#FFCBA4]' },
  { name: 'Burgundy', className: 'bg-[#800020]' },
];

const EXTRA_COLORS: readonly BandColor[] = [
  { name: 'Crimson', className: 'bg-[#DC143C]' },
  { name: 'Teal', className: 'bg-teal-600' },
  { name: 'Turquoise', className: 'bg-[#40E0D0]' },
  { name: 'Indigo', className: 'bg-indigo-600' },
  { name: 'Magenta', className: 'bg-[#FF00FF]' },
  { name: 'Coral', className: 'bg-[#FF7F50]' },
  { name: 'Olive', className: 'bg-[#808000]' },
  { name: 'Maroon', className: 'bg-[#800000]' },
];

const ALL_COLORS: readonly BandColor[] = [...INITIAL_COLORS, ...EXTRA_COLORS];

function pickRandomColor(excludeName?: string): BandColor {
  const candidates = excludeName
    ? ALL_COLORS.filter((color) => color.name !== excludeName)
    : ALL_COLORS;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

interface DraggableBandProps {
  band: Band;
  onDelete: (id: number) => void;
  onInteract: () => void;
}

function DraggableBand({ band, onDelete, onInteract }: DraggableBandProps) {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const exitingRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    currentX: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useLayoutEffect(() => {
    if (!band.isNew) return;
    const slot = slotRef.current;
    const bar = barRef.current;
    if (!slot || !bar) return;

    const targetHeight = slot.offsetHeight;
    const targetMargin = window.getComputedStyle(slot).marginBottom;

    slot.style.height = '0px';
    slot.style.marginBottom = '0px';
    slot.style.overflow = 'hidden';
    bar.style.transform = 'translate3d(0, -36px, 0)';
    bar.style.opacity = '0';

    void slot.offsetHeight;

    let cleanupTimer: number | null = null;
    const rafId = window.requestAnimationFrame(() => {
      if (exitingRef.current) return;
      slot.style.transition =
        'height 220ms cubic-bezier(0.2, 0.8, 0.2, 1), margin-bottom 220ms cubic-bezier(0.2, 0.8, 0.2, 1)';
      slot.style.height = `${targetHeight}px`;
      slot.style.marginBottom = targetMargin;

      bar.style.transition =
        'transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 220ms ease-out';
      bar.style.transform = 'translate3d(0, 0, 0)';
      bar.style.opacity = '1';

      cleanupTimer = window.setTimeout(() => {
        if (exitingRef.current) return;
        slot.style.transition = '';
        slot.style.height = '';
        slot.style.marginBottom = '';
        slot.style.overflow = '';
        bar.style.transition = '';
      }, 270);
      timersRef.current.push(cleanupTimer);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (cleanupTimer !== null) {
        window.clearTimeout(cleanupTimer);
      }
    };
  }, [band.isNew]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const triggerExit = useCallback(
    (direction: 1 | -1) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      dragRef.current = null;
      setIsDragging(false);

      const bar = barRef.current;
      const slot = slotRef.current;
      if (!bar || !slot) {
        onDelete(band.id);
        return;
      }

      slot.style.overflow = 'visible';
      bar.style.transition =
        'transform 220ms cubic-bezier(0.2, 0, 0.4, 1), opacity 200ms ease-out';
      bar.style.transform = `translate3d(${direction * 360}px, 0, 0)`;
      bar.style.opacity = '0';

      const collapseTimer = window.setTimeout(() => {
        slot.style.transition = 'height 160ms ease-out, margin-bottom 160ms ease-out';
        slot.style.height = `${slot.offsetHeight}px`;
        void slot.offsetHeight;
        slot.style.height = '0px';
        slot.style.marginBottom = '0px';
        slot.style.overflow = 'hidden';

        const deleteTimer = window.setTimeout(() => {
          onDelete(band.id);
        }, 160);
        timersRef.current.push(deleteTimer);
      }, 190);

      timersRef.current.push(collapseTimer);
    },
    [band.id, onDelete],
  );

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (exitingRef.current) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    onInteract();
    event.currentTarget.setPointerCapture(event.pointerId);

    const slot = slotRef.current;
    if (slot) {
      slot.style.transition = '';
      slot.style.height = '';
      slot.style.marginBottom = '';
      slot.style.overflow = 'visible';
    }

    const bar = barRef.current;
    if (bar) {
      bar.style.transition = 'none';
      bar.style.opacity = '1';
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      currentX: 0,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocityX: 0,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || exitingRef.current) return;

    onInteract();
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityX = (event.clientX - drag.lastX) / dt;
    drag.lastX = event.clientX;
    drag.lastTime = now;

    const dx = event.clientX - drag.startX;
    drag.currentX = dx;

    const bar = barRef.current;
    if (bar) {
      bar.style.transform = `translate3d(${dx}px, 0, 0)`;
      bar.style.opacity = String(Math.max(0.15, 1 - Math.abs(dx) / 260));
    }

    if (Math.abs(dx) >= 200) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      triggerExit(dx >= 0 ? 1 : -1);
    }
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || exitingRef.current) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const { currentX, velocityX } = drag;
    dragRef.current = null;
    setIsDragging(false);

    const shouldDelete =
      Math.abs(currentX) >= 48 ||
      (Math.abs(currentX) >= 20 && Math.abs(velocityX) >= 0.35);

    if (shouldDelete) {
      const direction = currentX !== 0 ? (currentX > 0 ? 1 : -1) : velocityX >= 0 ? 1 : -1;
      triggerExit(direction);
      return;
    }

    const bar = barRef.current;
    if (bar) {
      bar.style.transition =
        'transform 200ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 200ms ease';
      bar.style.transform = 'translate3d(0px, 0, 0)';
      bar.style.opacity = '1';
    }
  };

  return (
    <div ref={slotRef} className="mb-[2px] h-8 w-full last:mb-0 sm:h-10">
      <div
        ref={barRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`h-full w-full touch-none select-none ${band.className} ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        aria-label={`${band.name} section — drag left or right to delete`}
      />
    </div>
  );
}

export default function App() {
  const nextIdRef = useRef(INITIAL_COLORS.length + 1);
  const [bands, setBands] = useState<readonly Band[]>(() =>
    INITIAL_COLORS.map((color, index) => ({ ...color, id: index + 1 })),
  );
  const [hasModified, setHasModified] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(false);
  const hideTimerRef = useRef<number | null>(null);

  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 1500);
  }, []);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const handleDeleteBand = useCallback((id: number) => {
    setBands((prev) => {
      const remaining = prev.filter((band) => band.id !== id);
      if (remaining.length === prev.length) return prev;
      const topColorName = remaining[0]?.name;
      const nextColor = pickRandomColor(topColorName);
      const newBand: Band = {
        ...nextColor,
        id: nextIdRef.current++,
        isNew: true,
      };
      return [newBand, ...remaining];
    });
    setHasModified(true);
  }, []);

  const handleReset = useCallback(() => {
    setBands(
      INITIAL_COLORS.map((color) => ({
        ...color,
        id: nextIdRef.current++,
      })),
    );
    setHasModified(false);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted by browser or iframe policy
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'f' || event.key === 'F') {
        void toggleFullscreen();
      }
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, [toggleFullscreen]);

  return (
    <main
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      onDoubleClick={() => void toggleFullscreen()}
      className={`fixed inset-0 flex items-center justify-center bg-white select-none ${
        controlsVisible ? 'cursor-default' : 'cursor-none'
      }`}
      aria-label="White screen with centered interactive 10-color shape"
    >
      <div
        onDoubleClick={(event) => event.stopPropagation()}
        className="flex w-56 flex-col sm:w-72"
        aria-label="Centered shape divided into 10 colored horizontal parts"
      >
        {bands.map((band) => (
          <DraggableBand
            key={band.id}
            band={band}
            onDelete={handleDeleteBand}
            onInteract={revealControls}
          />
        ))}
      </div>

      <div
        className={`fixed right-5 bottom-5 flex items-center gap-2 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {hasModified && (
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset colors"
            title="Reset colors"
            className="flex items-center justify-center rounded-md border border-black/15 bg-black/5 p-2.5 text-black/60 transition-colors hover:bg-black/10 hover:text-black focus:outline-none focus-visible:ring-1 focus-visible:ring-black/40"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit fullscreen (F)' : 'Enter fullscreen (F)'}
          className="flex items-center justify-center rounded-md border border-black/15 bg-black/5 p-2.5 text-black/60 transition-colors hover:bg-black/10 hover:text-black focus:outline-none focus-visible:ring-1 focus-visible:ring-black/40"
        >
          {isFullscreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>
      </div>
    </main>
  );
}

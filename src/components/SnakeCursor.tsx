import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { createSnakeCursor, type SnakeCursorHandle } from '@/lib/snake-cursor';

const STORAGE_KEY = 'vkb-snake-cursor';
const COARSE_POINTER_QUERY = '(pointer: coarse)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const HINT_DURATION_MS = 7500;

function readStoredPreference(): boolean | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (value === 'on') return true;
    if (value === 'off') return false;
  } catch {
    // Storage can be blocked; fall back to the motion/pointer defaults.
  }
  return null;
}

function storePreference(enabled: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore: preference simply won't persist across reloads.
  }
}

/**
 * Replaces the native cursor with a living snake: it trails the pointer,
 * slithers hard on scroll, strikes on click, and coils while held. Only active
 * on fine-pointer devices, pauses for reduced-motion users, and always exposes
 * a keyboard-reachable toggle to get the native cursor back.
 */
export function SnakeCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [eligible, setEligible] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [hasUsedToggle, setHasUsedToggle] = useState(false);

  useEffect(() => {
    const coarsePointer = window.matchMedia(COARSE_POINTER_QUERY);
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);

    const resolve = () => {
      const canHover = !coarsePointer.matches;
      setEligible(canHover);
      if (!canHover) {
        setEnabled(false);
        return;
      }
      const stored = readStoredPreference();
      setEnabled(stored ?? !reducedMotion.matches);
    };

    resolve();
    coarsePointer.addEventListener('change', resolve);
    return () => coarsePointer.removeEventListener('change', resolve);
  }, []);

  useEffect(() => {
    if (!eligible || !enabled) return;

    const root = document.documentElement;
    root.dataset.snakeCursor = 'on';

    let engine: SnakeCursorHandle | null = null;
    if (canvasRef.current) {
      engine = createSnakeCursor(canvasRef.current);
    }

    return () => {
      engine?.destroy();
      delete root.dataset.snakeCursor;
    };
  }, [eligible, enabled]);

  useEffect(() => {
    if (!enabled) {
      setHintVisible(false);
      return;
    }
    setHintVisible(true);
    const timer = window.setTimeout(() => setHintVisible(false), HINT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  const toggle = useCallback(() => {
    setHasUsedToggle(true);
    setEnabled((previous) => {
      const next = !previous;
      storePreference(next);
      return next;
    });
  }, []);

  if (!eligible) return null;

  return createPortal(
    <>
      {enabled && (
        <canvas ref={canvasRef} className="snake-cursor-canvas" aria-hidden="true" />
      )}
      <div className="snake-cursor-ui">
        {enabled && !hasUsedToggle && (
          <p
            id="snake-cursor-hint"
            className={`snake-cursor-hint${hintVisible ? ' is-visible' : ''}`}
            aria-hidden="true"
          >
            <strong>Cursor captured</strong>
            Scroll to make it slither, click to strike, hold to constrict.
          </p>
        )}
        <button
          type="button"
          className="snake-toggle"
          aria-pressed={enabled}
          aria-describedby={enabled && !hasUsedToggle ? 'snake-cursor-hint' : undefined}
          onClick={toggle}
          title={
            enabled
              ? 'Switch back to the regular cursor'
              : 'Replace the pointer with a living venom snake'
          }
        >
          <span className="snake-toggle-dot" aria-hidden="true" />
          <span className="snake-toggle-label">Snake cursor</span>
          <span className="snake-toggle-state">{enabled ? 'On' : 'Off'}</span>
        </button>
      </div>
    </>,
    document.body
  );
}

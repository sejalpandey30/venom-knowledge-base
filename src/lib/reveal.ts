import { useLayoutEffect, type RefObject } from 'react';

/**
 * Top-level content blocks that enter with a staggered rise-and-fade the first
 * time they scroll into view. Matched by selector so pages don't need manual
 * annotations; `[data-reveal]` is available for one-off targets.
 */
const REVEAL_TARGETS = [
  '[data-reveal]',
  '.lab-hero-copy',
  '.lab-scan',
  '.atlas-page-head',
  '.atlas-detail-bar',
  '.atlas-filters',
  '.atlas-ledger',
  '.atlas-sections > *',
  '.atlas-stack > *',
  '.atlas-split',
  '.atlas-publications > *',
].join(', ');

const STAGGER_MS = 70;
const MAX_STAGGER_STEPS = 5;
// Threshold stays at 0 so very tall blocks (a whole taxon's publication list)
// reveal as soon as their top edge crosses the line; a ratio threshold would
// leave blocks taller than the viewport permanently hidden.
const OBSERVER_OPTIONS: IntersectionObserverInit = {
  rootMargin: '0px 0px -8% 0px',
  threshold: 0,
};

/**
 * Arms the reveal system for whatever is currently inside `rootRef` and keeps
 * watching for lazily mounted route content. No-ops for reduced-motion users,
 * leaving every block in its final, visible state.
 */
export function useScrollReveal(rootRef: RefObject<HTMLElement | null>, routeKey: string) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    document.documentElement.classList.add('motion-ready');

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    }, OBSERVER_OPTIONS);

    const prepare = (element: HTMLElement) => {
      if (element.dataset.motion) return;
      // Nested matches (e.g. a stack inside a stack) ride their parent's reveal.
      if (element.parentElement?.closest('[data-motion]')) return;
      element.dataset.motion = 'pending';
      element.dataset.reveal = '';

      const siblings = element.parentElement
        ? Array.from(element.parentElement.children).filter(
            (child): child is HTMLElement =>
              child instanceof HTMLElement && child.matches(REVEAL_TARGETS)
          )
        : [element];
      const order = Math.min(Math.max(siblings.indexOf(element), 0), MAX_STAGGER_STEPS);
      element.style.setProperty('--reveal-delay', `${order * STAGGER_MS}ms`);

      observer.observe(element);
    };

    const scan = (scope: ParentNode) => {
      scope.querySelectorAll<HTMLElement>(REVEAL_TARGETS).forEach(prepare);
      if (scope instanceof HTMLElement && scope.matches(REVEAL_TARGETS)) prepare(scope);
    };

    scan(root);

    // Lazy routes mount their content after the fallback, so keep watching.
    const mutations = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((node) => {
          if (node instanceof HTMLElement) scan(node);
        });
      }
    });
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, [rootRef, routeKey]);
}

import { useEffect } from 'react';

let lockCount = 0;
let savedScrollY = 0;
let savedBodyStyles = {
  overflow: '',
  position: '',
  top: '',
  left: '',
  right: '',
  width: '',
};
let savedHtmlOverflow = '';

/**
 * Ref-counted body scroll lock for modals and drawers.
 * Safe for nested overlays (e.g. Player Card opened on top of Team Drawer)
 * and prevents touch-scroll bleed on mobile Safari/Chrome.
 */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked || typeof window === 'undefined') return;

    if (lockCount === 0) {
      const { body, documentElement } = document;
      savedScrollY = window.scrollY;
      savedHtmlOverflow = documentElement.style.overflow;
      savedBodyStyles = {
        overflow: body.style.overflow,
        position: body.style.position,
        top: body.style.top,
        left: body.style.left,
        right: body.style.right,
        width: body.style.width,
      };

      documentElement.style.overflow = 'hidden';
      body.style.overflow = 'hidden';
      body.style.position = 'fixed';
      body.style.top = `-${savedScrollY}px`;
      body.style.left = '0';
      body.style.right = '0';
      body.style.width = '100%';
    }

    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0) {
        const { body, documentElement } = document;
        documentElement.style.overflow = savedHtmlOverflow;
        body.style.overflow = savedBodyStyles.overflow;
        body.style.position = savedBodyStyles.position;
        body.style.top = savedBodyStyles.top;
        body.style.left = savedBodyStyles.left;
        body.style.right = savedBodyStyles.right;
        body.style.width = savedBodyStyles.width;
        window.scrollTo({ top: savedScrollY, behavior: 'auto' });
      }
    };
  }, [locked]);
}

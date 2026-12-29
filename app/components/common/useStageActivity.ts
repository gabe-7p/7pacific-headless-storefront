import { type RefObject, useEffect, useState } from 'react';

/**
 * True while the element is on screen and the tab is visible: a canvas
 * stage (the 3D card, the footer dither) renders only then. Starts true so the first frame paints straight away.
 */
export const useStageActivity = (ref: RefObject<HTMLElement | null>) => {
  const [isOnScreen, setIsOnScreen] = useState(true);
  const [isPageVisible, setIsPageVisible] = useState(true);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setIsOnScreen(entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    const update = () => setIsPageVisible(document.visibilityState === 'visible');
    update();
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return isOnScreen && isPageVisible;
};

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import SplitFlapText from './SplitFlapText.jsx';
import './Loader.css';

// All copy, responsive dimensions, and loader timings live here.
const SETTINGS = {
  WORDS: ['LAUNCH READY', 'SYNC ONLINE', 'SIGNAL LIVE'],
  PAD_TO: 12,
  FONT_SIZE: 52,
  DESKTOP_GAP: 6,
  MOBILE_GAP: 3,
  MAX_VIEWPORT_WIDTH: 0.9,
  FLIP_DURATION: 0.08,
  STAGGER: 0.04,
  CYCLE_DELAY: 1300,
  FLIPS_PER_CHAR: 6,
  PROGRESS_MILESTONES: [33, 66],
  PROGRESS_TWEEN_MS: 350,
  FINAL_PROGRESS_TWEEN_MS: 350,
  HOLD_AT_100_MS: 400,
  EXIT_MS: 800,
  BOARD_FADE_MS: 300,
  REDUCED_STATIC_MS: 600,
  REDUCED_FADE_MS: 200,
  RESIZE_DEBOUNCE_MS: 150,
};

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

export default function Loader({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [boardSize, setBoardSize] = useState({
    fontSize: SETTINGS.FONT_SIZE,
    gap: SETTINGS.DESKTOP_GAP,
  });
  const [boardReady, setBoardReady] = useState(false);
  const [lastWordComplete, setLastWordComplete] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [windowLoaded, setWindowLoaded] = useState(false);
  const [motionPreferenceReady, setMotionPreferenceReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [exiting, setExiting] = useState(false);

  const boardShellRef = useRef(null);
  const tileWidthPerFontRef = useRef(0);
  const boardSizeRef = useRef(boardSize);
  const progressRef = useRef(0);
  const progressFrameRef = useRef(0);
  const resizeTimerRef = useRef(0);
  const holdTimerRef = useRef(0);
  const reducedTimerRef = useRef(0);
  const finishedRef = useRef(false);
  const doneRef = useRef(false);

  boardSizeRef.current = boardSize;

  // Lock page scrolling until the overlay is removed.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = body.style.overflow;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';

    return () => {
      html.style.overflow = previousHtmlOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, []);

  // Resolve motion preference before starting the word sequence.
  useLayoutEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => {
      setReducedMotion(query.matches);
      setMotionPreferenceReady(true);
    };

    updatePreference();
    query.addEventListener?.('change', updatePreference);
    return () => query.removeEventListener?.('change', updatePreference);
  }, []);

  // The actual document load and font readiness gate the final progress state.
  useEffect(() => {
    let active = true;
    const handleLoad = () => setWindowLoaded(true);

    if (document.readyState === 'complete') {
      setWindowLoaded(true);
    } else {
      window.addEventListener('load', handleLoad, { once: true });
    }

    document.fonts.ready.then(() => {
      if (active) setFontsReady(true);
    });

    return () => {
      active = false;
      window.removeEventListener('load', handleLoad);
    };
  }, []);

  // Fit to 90vw using the rendered tile width measured from SplitFlapText.
  const fitBoard = useCallback(() => {
    const tile = boardShellRef.current?.querySelector('.split-flap__tile');
    if (!tile) return;

    if (!tileWidthPerFontRef.current) {
      tileWidthPerFontRef.current = tile.getBoundingClientRect().width
        / boardSizeRef.current.fontSize;
    }

    const gap = window.innerWidth < 600 ? SETTINGS.MOBILE_GAP : SETTINGS.DESKTOP_GAP;
    const availableWidth = window.innerWidth * SETTINGS.MAX_VIEWPORT_WIDTH;
    const tileWidth = tileWidthPerFontRef.current;
    const fittedFontSize = Math.min(
      SETTINGS.FONT_SIZE,
      (availableWidth - gap * (SETTINGS.PAD_TO - 1)) / (tileWidth * SETTINGS.PAD_TO),
    );
    const nextSize = { fontSize: Math.max(1, fittedFontSize), gap };

    boardSizeRef.current = nextSize;
    setBoardSize(nextSize);
    setBoardReady(true);
  }, []);

  useLayoutEffect(() => {
    fitBoard();
  }, [fitBoard]);

  useEffect(() => {
    const handleResize = () => {
      window.clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = window.setTimeout(fitBoard, SETTINGS.RESIZE_DEBOUNCE_MS);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.clearTimeout(resizeTimerRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [fitBoard]);

  // Tween the percentage and fill together instead of jumping between milestones.
  const tweenProgress = useCallback((target, duration, onComplete) => {
    window.cancelAnimationFrame(progressFrameRef.current);
    const from = progressRef.current;
    const startTime = performance.now();

    const tick = now => {
      const amount = Math.min(1, (now - startTime) / duration);
      const next = from + (target - from) * easeOutCubic(amount);
      progressRef.current = next;
      setProgress(next);

      if (amount < 1) {
        progressFrameRef.current = window.requestAnimationFrame(tick);
      } else {
        progressRef.current = target;
        onComplete?.();
      }
    };

    progressFrameRef.current = window.requestAnimationFrame(tick);
  }, []);

  const handleWordComplete = useCallback(index => {
    if (reducedMotion) return;

    if (index === 0 || index === 1) {
      tweenProgress(SETTINGS.PROGRESS_MILESTONES[index], SETTINGS.PROGRESS_TWEEN_MS);
    } else if (index === SETTINGS.WORDS.length - 1) {
      setLastWordComplete(true);
    }
  }, [reducedMotion, tweenProgress]);

  // Reduced motion holds the final word, then fades; normal motion waits for all gates.
  useEffect(() => {
    if (!motionPreferenceReady) return undefined;

    if (reducedMotion) {
      progressRef.current = 100;
      setProgress(100);
      reducedTimerRef.current = window.setTimeout(
        () => setExiting(true),
        SETTINGS.REDUCED_STATIC_MS,
      );
      return () => window.clearTimeout(reducedTimerRef.current);
    }

    if (!lastWordComplete || !fontsReady || !windowLoaded || finishedRef.current) {
      return undefined;
    }

    finishedRef.current = true;
    tweenProgress(100, SETTINGS.FINAL_PROGRESS_TWEEN_MS, () => {
      holdTimerRef.current = window.setTimeout(
        () => setExiting(true),
        SETTINGS.HOLD_AT_100_MS,
      );
    });

    return undefined;
  }, [
    fontsReady,
    lastWordComplete,
    motionPreferenceReady,
    reducedMotion,
    tweenProgress,
    windowLoaded,
  ]);

  // Cancel pending animation work and timers if the overlay unmounts early.
  useEffect(() => () => {
    window.cancelAnimationFrame(progressFrameRef.current);
    window.clearTimeout(holdTimerRef.current);
    window.clearTimeout(reducedTimerRef.current);
    window.clearTimeout(resizeTimerRef.current);
  }, []);

  const handleTransitionEnd = event => {
    if (event.target !== event.currentTarget || doneRef.current) return;
    const expectedProperty = reducedMotion ? 'opacity' : 'transform';
    if (!exiting || event.propertyName !== expectedProperty) return;

    doneRef.current = true;
    onDone?.();
  };

  const classes = [
    'loader',
    reducedMotion ? 'loader--reduced' : '',
    exiting ? 'loader--exiting' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={classes}
      role="status"
      aria-live="polite"
      style={{
        '--loader-exit-ms': `${SETTINGS.EXIT_MS}ms`,
        '--loader-board-fade-ms': `${SETTINGS.BOARD_FADE_MS}ms`,
        '--loader-reduced-fade-ms': `${SETTINGS.REDUCED_FADE_MS}ms`,
      }}
      onTransitionEnd={handleTransitionEnd}
    >
      <span className="loader__sr-only">Loading</span>

      <div className="loader__center">
        <div
          ref={boardShellRef}
          className={`loader__board-shell${boardReady ? ' is-ready' : ''}`}
        >
          <SplitFlapText
            words={reducedMotion ? [SETTINGS.WORDS[SETTINGS.WORDS.length - 1]] : SETTINGS.WORDS}
            flipDuration={SETTINGS.FLIP_DURATION}
            stagger={SETTINGS.STAGGER}
            cycleDelay={SETTINGS.CYCLE_DELAY}
            charset="alphanumeric"
            flipsPerChar={SETTINGS.FLIPS_PER_CHAR}
            order="left"
            align="left"
            tileStyle="board"
            tileColor="#161616"
            textColor="#F2EFE9"
            glare={0}
            depth={0.5}
            tileRadius={8}
            gap={boardSize.gap}
            fontSize={boardSize.fontSize}
            loop={false}
            padTo={SETTINGS.PAD_TO}
            intro={motionPreferenceReady && !reducedMotion}
            motionDisabled={!motionPreferenceReady || reducedMotion}
            onWordComplete={handleWordComplete}
          />

          <div
            className="loader__progress-track"
            role="progressbar"
            aria-label="Portfolio loading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <div className="loader__progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      <div className="loader__label">RUDY. PORTFOLIO</div>
      <div className="loader__percentage">{Math.round(progress)}%</div>
    </div>
  );
}

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './SplitFlapText.css';

function getCharacters(charset) {
  if (charset === 'alphanumeric') {
    return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
  }

  const characters = Array.from(charset || 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');
  return characters.length ? characters : [' '];
}

function randomCharacter(characters) {
  return characters[(Math.random() * characters.length) | 0];
}

function SplitFlapTile({
  index,
  target,
  runId,
  active,
  motionDisabled,
  characters,
  flipsPerChar,
  flipDuration,
  staggerDelay,
  tileColor,
  textColor,
  tileRadius,
  depth,
  glare,
  tileStyle,
  onComplete,
}) {
  const [face, setFace] = useState(() => ({
    character: active && !motionDisabled ? randomCharacter(characters) : target,
    flip: 0,
    animating: active && !motionDisabled,
    runId,
  }));
  const faceRef = useRef(face);
  const seenRunRef = useRef(runId);
  faceRef.current = face;

  useLayoutEffect(() => {
    if (seenRunRef.current !== runId) {
      seenRunRef.current = runId;
      const next = {
        character: active && !motionDisabled ? randomCharacter(characters) : target,
        flip: 0,
        animating: active && !motionDisabled,
        runId,
      };
      faceRef.current = next;
      setFace(next);
      return;
    }

    if (!active || motionDisabled) {
      if (faceRef.current.character !== target || faceRef.current.animating) {
        const next = { character: target, flip: faceRef.current.flip, animating: false, runId };
        faceRef.current = next;
        setFace(next);
      }
    }
  }, [active, characters, motionDisabled, runId, target]);

  const handleAnimationEnd = useCallback((event) => {
    if (event.animationName !== 'split-flap-turn') return;

    const current = faceRef.current;
    if (!current.animating || current.runId !== runId) return;

    const nextFlip = current.flip + 1;
    if (nextFlip >= flipsPerChar) {
      const next = { character: target, flip: nextFlip, animating: false, runId };
      faceRef.current = next;
      setFace(next);
      onComplete(index, runId);
      return;
    }

    const next = {
      character: randomCharacter(characters),
      flip: nextFlip,
      animating: true,
      runId,
    };
    faceRef.current = next;
    setFace(next);
  }, [characters, flipsPerChar, index, onComplete, runId, target]);

  const isAnimating = face.animating && active && !motionDisabled;

  return (
    <span
      className={`split-flap__tile split-flap__tile--${tileStyle}`}
      style={{
        backgroundColor: tileColor,
        borderRadius: `${tileRadius}px`,
        boxShadow: depth > 0
          ? `0 ${depth * 5}px ${depth * 14}px rgba(0, 0, 0, ${depth * 0.28})`
          : 'none',
        '--split-flap-glare': glare,
      }}
    >
      <span
        key={`${face.runId}-${face.flip}`}
        className={`split-flap__character${isAnimating ? ' is-flipping' : ''}`}
        style={{
          color: textColor,
          animationDuration: `${flipDuration}s`,
          animationDelay: isAnimating && face.flip === 0 ? `${staggerDelay}s` : '0s',
        }}
        onAnimationEnd={handleAnimationEnd}
      >
        {face.character}
      </span>
    </span>
  );
}

export default function SplitFlapText({
  words,
  flipDuration,
  stagger,
  cycleDelay,
  charset = 'alphanumeric',
  flipsPerChar,
  order = 'left',
  align = 'center',
  tileStyle = 'board',
  tileColor = '#161616',
  textColor = '#F2EFE9',
  glare = 0,
  depth = 0.5,
  tileRadius = 8,
  gap = 6,
  fontSize = 52,
  loop = false,
  padTo = 12,
  intro = false,
  motionDisabled = false,
  className = '',
  onWordComplete,
}) {
  const safeWords = Array.isArray(words) ? words : [];
  const [sequence, setSequence] = useState(() => ({
    wordIndex: 0,
    runId: 0,
    active: Boolean(intro && !motionDisabled),
  }));
  const sequenceRef = useRef(sequence);
  const wordsRef = useRef(safeWords);
  const completionRef = useRef({ runId: -1, tiles: new Set() });
  const nextWordTimerRef = useRef(0);
  const onWordCompleteRef = useRef(null);
  const motionDisabledRef = useRef(motionDisabled);
  const wasMotionDisabledRef = useRef(motionDisabled);

  sequenceRef.current = sequence;
  wordsRef.current = safeWords;
  onWordCompleteRef.current = onWordComplete;
  motionDisabledRef.current = motionDisabled;

  useLayoutEffect(() => {
    if (motionDisabled) {
      wasMotionDisabledRef.current = true;
      window.clearTimeout(nextWordTimerRef.current);
      const finalIndex = Math.max(0, safeWords.length - 1);
      setSequence(current => {
        if (current.wordIndex === finalIndex && !current.active) return current;
        const next = { wordIndex: finalIndex, runId: current.runId + 1, active: false };
        completionRef.current = { runId: next.runId, tiles: new Set() };
        return next;
      });
    } else if (wasMotionDisabledRef.current) {
      wasMotionDisabledRef.current = false;
      setSequence(current => {
        const next = { wordIndex: 0, runId: current.runId + 1, active: Boolean(intro) };
        completionRef.current = { runId: next.runId, tiles: new Set() };
        return next;
      });
    }
  }, [intro, motionDisabled, safeWords.length]);

  useEffect(() => () => {
    window.clearTimeout(nextWordTimerRef.current);
  }, []);

  const handleTileComplete = useCallback((tileIndex, runId) => {
    const current = sequenceRef.current;
    if (!current.active || current.runId !== runId || motionDisabledRef.current) return;

    if (completionRef.current.runId !== runId) {
      completionRef.current = { runId, tiles: new Set() };
    }

    completionRef.current.tiles.add(tileIndex);
    if (completionRef.current.tiles.size < padTo) return;

    const completedIndex = current.wordIndex;
    const inactive = { ...current, active: false };
    sequenceRef.current = inactive;
    setSequence(inactive);
    onWordCompleteRef.current?.(completedIndex);

    const nextIndex = completedIndex + 1;
    if (nextIndex < wordsRef.current.length || loop) {
      nextWordTimerRef.current = window.setTimeout(() => {
        setSequence(previous => {
          const next = {
            wordIndex: nextIndex % wordsRef.current.length,
            runId: previous.runId + 1,
            active: true,
          };
          completionRef.current = { runId: next.runId, tiles: new Set() };
          return next;
        });
      }, cycleDelay);
    }
  }, [cycleDelay, loop, padTo]);

  const text = safeWords[sequence.wordIndex] || '';
  const paddedText = Array.from(text.toUpperCase()).slice(0, padTo);
  while (paddedText.length < padTo) paddedText.push(' ');
  const characters = getCharacters(charset);
  const alignment = align === 'left' ? 'flex-start' : align === 'right' ? 'flex-end' : 'center';

  return (
    <div
      className={`split-flap-text ${className}`.trim()}
      style={{
        gap: `${gap}px`,
        fontSize: `${fontSize}px`,
        justifyContent: alignment,
      }}
      aria-hidden="true"
    >
      {paddedText.map((character, index) => {
        const staggerOrder = order === 'right' ? padTo - index - 1 : index;
        return (
          <SplitFlapTile
            key={index}
            index={index}
            target={character}
            runId={sequence.runId}
            active={sequence.active}
            motionDisabled={motionDisabled}
            characters={characters}
            flipsPerChar={flipsPerChar}
            flipDuration={flipDuration}
            staggerDelay={stagger * staggerOrder}
            tileColor={tileColor}
            textColor={textColor}
            tileRadius={tileRadius}
            depth={depth}
            glare={glare}
            tileStyle={tileStyle}
            onComplete={handleTileComplete}
          />
        );
      })}
    </div>
  );
}

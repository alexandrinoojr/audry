import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Contrato técnico das animações (UI-SPEC A, SITE-02): todo @keyframes e toda animation ficam
// dentro de prefers-reduced-motion: no-preference, nada repete e nada passa de 3 s.
const ANIMATIONS_CSS = readFileSync(
  new URL('../src/styles/animations.css', import.meta.url),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '');

const MOTION_QUERY = /@media\s*\(\s*prefers-reduced-motion:\s*no-preference\s*\)\s*\{/g;
const MAX_TOTAL_MS = 3000;

/** Índice da chave que fecha o bloco aberto logo antes de `openIndex`. */
function findClosingBrace(css: string, openIndex: number): number {
  let depth = 1;
  for (let index = openIndex; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1;
    if (css[index] === '}') depth -= 1;
    if (depth === 0) return index;
  }
  throw new Error(`Bloco aberto em ${openIndex} sem chave de fechamento; CSS malformado.`);
}

/** Separa o CSS em [dentro dos blocos de movimento, fora deles]. */
function splitByMotionQuery(css: string): { inside: string; outside: string } {
  let inside = '';
  let outside = '';
  let cursor = 0;
  for (const match of css.matchAll(MOTION_QUERY)) {
    const bodyStart = match.index + match[0].length;
    const bodyEnd = findClosingBrace(css, bodyStart);
    outside += css.slice(cursor, match.index);
    inside += css.slice(bodyStart, bodyEnd);
    cursor = bodyEnd + 1;
  }
  return { inside, outside: outside + css.slice(cursor) };
}

/** Tempos (em ms) escritos num valor de CSS, na ordem em que aparecem. */
function timesIn(value: string): number[] {
  return [...value.matchAll(/(\d+(?:\.\d+)?)(ms|s)\b/g)].map(([, amount, unit]) =>
    unit === 's' ? Number(amount) * 1000 : Number(amount),
  );
}

/** Valores de todas as declarações de `property` (forma longa ou curta) no CSS. */
function declarationValues(css: string, property: string): string[] {
  const pattern = new RegExp(`(?:^|[;{\\s])${property}\\s*:\\s*([^;}]+)`, 'g');
  return [...css.matchAll(pattern)].map((match) => match[1] ?? '');
}

/** Na forma curta, o primeiro tempo é a duração e o segundo, o atraso. */
function animationTimings(css: string): { durations: number[]; delays: number[] } {
  const shorthand = declarationValues(css, 'animation').map(timesIn);
  return {
    durations: [
      ...shorthand.map((times) => times[0] ?? 0),
      ...declarationValues(css, 'animation-duration').flatMap(timesIn),
    ],
    delays: [
      ...shorthand.map((times) => times[1] ?? 0),
      ...declarationValues(css, 'animation-delay').flatMap(timesIn),
    ],
  };
}

describe('animations.css (UI-SPEC A, contrato das animações)', () => {
  const { inside, outside } = splitByMotionQuery(ANIMATIONS_CSS);

  it('tem o bloco prefers-reduced-motion: no-preference com animações dentro', () => {
    expect(inside).toMatch(/@keyframes/);
    expect(inside).toMatch(/animation\s*:/);
  });

  it('fora do bloco de movimento não há @keyframes nem animation', () => {
    expect(outside).not.toMatch(/@keyframes/);
    expect(outside).not.toMatch(/animation[a-z-]*\s*:/);
  });

  it('nada repete em laço', () => {
    expect(ANIMATIONS_CSS).not.toMatch(/infinite/);
    expect(ANIMATIONS_CSS).not.toMatch(/animation-iteration-count/);
  });

  it('a maior duração somada ao maior atraso fica em até 3 s', () => {
    const { durations, delays } = animationTimings(inside);
    const longestDuration = Math.max(0, ...durations);
    const longestDelay = Math.max(0, ...delays);
    expect(longestDuration).toBeGreaterThan(0);
    expect(longestDuration + longestDelay).toBeLessThanOrEqual(MAX_TOTAL_MS);
  });
});

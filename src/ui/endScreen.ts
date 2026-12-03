import { notifyEndCard } from '../notify';
import type { GameResult } from '../rules';
import { resultCardText } from './copy';
import { h } from './dom';
import { confettiBurst, sparkles, swapScreen } from './fx';
import { levelSelector } from './level';
import { EASE, MOTION, Scope } from './motion';

export interface EndOptions {
  gameNo: number;
  onAgain(): void;
}

type Outcome = 'win' | 'lose' | 'draw';

function outcomeOf(result: GameResult): Outcome {
  return result.winner === 0 ? 'win' : result.winner === 1 ? 'lose' : 'draw';
}

/** Small result-specific flourish once the card has landed: confetti for a win, sparkles for a draw. */
function flourish(scope: Scope, card: HTMLElement, outcome: Outcome): void {
  if (outcome === 'lose') return;
  scope.timeout(() => {
    const text = card.querySelector<HTMLElement>('.end-text');
    if (outcome === 'win') confettiBurst(scope);
    else sparkles(scope, card);
    if (text) {
      scope.play(
        text,
        [{ transform: 'scale(1)' }, { transform: 'scale(1.06)', offset: 0.4 }, { transform: 'scale(1)' }],
        { duration: 600, easing: EASE.spring },
        'skip',
      );
    }
  }, MOTION.endFlourishDelayMs + MOTION.cardInMs * 0.5);
}

/** Mounts the end screen; returns a cleanup that removes any running effects. */
export function mountEnd(root: HTMLElement, result: GameResult, opts: EndOptions): () => void {
  notifyEndCard(opts.gameNo);
  const scope = new Scope();
  const outcome = outcomeOf(result);
  const again = h('button', 'btn yes big', 'Új játék');
  again.type = 'button';
  again.addEventListener('click', opts.onAgain);
  const card = h(
    'section',
    `card end-card ${outcome}`,
    undefined,
    h('p', 'end-text', resultCardText(result)),
    again,
    h('div', 'level-row', undefined, levelSelector()),
  );
  swapScreen(root, h('main', 'screen end', undefined, card), { slide: false });
  flourish(scope, card, outcome);
  return () => scope.dispose();
}

/** Preview helper: `?preview=win|lose|draw` shows the end card for that result. */
export function previewResult(kind: string): { result: GameResult } | null {
  if (kind === 'win') return { result: { winner: 0, reason: 'fewer-than-three' } };
  if (kind === 'lose') return { result: { winner: 1, reason: 'fewer-than-three' } };
  if (kind === 'draw') return { result: { winner: 'draw', reason: 'repetition' } };
  return null;
}

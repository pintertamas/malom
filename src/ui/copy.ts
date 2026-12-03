import type { GameResult, GameState } from '../rules';
import { phase } from '../rules';

export const INTRO_TEXT = 'Játssz egy malmot a gép ellen! Válassz nehézséget, és kezdjük. ♟️';

/** Result card text. */
export function resultCardText(result: GameResult): string {
  if (result.winner === 0) return 'Nyertél! 🏆';
  if (result.winner === 1) return 'A gép nyert 😏';
  return 'Döntetlen!';
}

export function statusText(state: GameState, thinking: boolean): string {
  if (state.result) return 'Vége a játéknak';
  if (thinking || state.turn === 1) return 'Gondolkodom…';
  if (state.pendingRemoval) return 'Malom! Vegyél le egy ellenséges bábut';
  const p = phase(state, 0);
  if (p === 'placing') return 'Te jössz: tegyél le egy bábut';
  if (p === 'flying') return 'Már repülhetsz: bármelyik szabad mezőre léphetsz!';
  return 'Húzz egy bábut egy szomszédos szabad mezőre';
}

import { parseDevice } from './device';
import { PairThrottle, SendQueue, formatDuration } from './util';

export { parseDevice } from './device';

export const NTFY_TOPIC = 'malom-515a8047400b3701d64b';
const NTFY_URL = `https://ntfy.sh/${NTFY_TOPIC}`;
const VISITS_KEY = 'malom.visits';
const MAX_PER_LOAD = 30; // low-priority cap; important events are exempt, leaving headroom within ~40
const VISIBILITY_GAP_MS = 2 * 60 * 1000;

type Priority = 2 | 3 | 4 | 5;

interface Item {
  title: string;
  text: string;
  priority: Priority;
  tags: string;
}

export const session = {
  preview: false,
  /** Current game progress, for the "left during game" event. */
  inGame: false,
  gameNo: 0,
  moves: 0,
};

export function initNotify(preview: boolean): void {
  session.preview = preview;
}

function ascii(s: string): string {
  return s.replace(/[^\x20-\x7e]/g, '');
}

function budapestTime(): string {
  try {
    return new Intl.DateTimeFormat('hu-HU', {
      timeZone: 'Europe/Budapest',
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

function footer(compact: boolean): string {
  const time = budapestTime();
  if (compact) return time;
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const width = typeof window === 'undefined' ? '?' : String(window.screen.width || window.innerWidth);
  return `Ido: ${time} (Budapest)\nEszkoz: ${parseDevice(ua)}\nKepernyo: ${width}px`;
}

async function sendItem(item: Item): Promise<boolean> {
  if (session.preview) return true;
  const compact = item.priority === 2;
  try {
    const res = await fetch(NTFY_URL, {
      method: 'POST',
      body: compact ? `${item.text} | ${footer(true)}` : `${item.text}\n\n${footer(false)}`,
      headers: { Title: ascii(item.title), Priority: String(item.priority), Tags: ascii(item.tags) },
      keepalive: true,
    });
    return res.ok;
  } catch {
    return false;
  }
}

const queue = new SendQueue<Item>(sendItem, MAX_PER_LOAD);

/** Ordered, non-blocking. `important` items are exempt from the per-load cap. */
function enqueue(title: string, text: string, priority: Priority, tags: string, important = false): void {
  queue.enqueue({ title, text, priority, tags }, important);
}

export function recordVisit(): number {
  let n = 1;
  try {
    n = Number(localStorage.getItem(VISITS_KEY) ?? '0') + 1;
    localStorage.setItem(VISITS_KEY, String(n));
  } catch {
    /* ignore */
  }
  return n;
}

export function notifyOpened(visit: number): void {
  if (visit > 1) {
    enqueue('Malom: visszatero', `Visszatero latogato, ez a ${visit}. latogatas.`, 3, 'repeat', true);
  } else {
    enqueue('Malom: megnyitva', 'Valaki megnyitotta az oldalt (1. latogatas).', 3, 'eyes', true);
  }
}
export function notifyIntroPressed(): void {
  enqueue('Malom: Kezdjuk', 'Megnyomtak a Kezdjuk gombot.', 2, 'point_right');
}
export function notifyGameStarted(n: number, level: string): void {
  session.inGame = true;
  session.gameNo = n;
  session.moves = 0;
  enqueue('Malom: jatek indult', `${n}. jatek indult, nehezseg: ${level}.`, 3, 'video_game', true);
}
export function notifyMilestone(text: string, n: number): void {
  enqueue('Malom: allas', `${n}. jatek: ${text}`, 2, 'hourglass_flowing_sand');
}
export function notifyGameEnded(
  winner: 0 | 1 | 'draw',
  moves: number,
  n: number,
  durationMs: number,
  level: string,
): void {
  session.inGame = false;
  const who = winner === 'draw' ? 'Dontetlen' : winner === 0 ? 'A jatekos nyert' : 'Az AI nyert';
  enqueue(
    'Malom: vege',
    `${n}. jatek vege: ${who}. Lepesek: ${moves}, ido: ${formatDuration(durationMs)}, nehezseg: ${level}.`,
    3,
    winner === 0 ? 'trophy' : 'checkered_flag',
    true,
  );
}
export function notifyEndCard(n: number): void {
  enqueue('Malom: eredmeny', `${n}. jatek: megjelent az eredmeny kartya.`, 2, 'clipboard');
}
export function notifyLevel(level: string): void {
  enqueue('Malom: nehezseg', `Nehezseg valtas: ${level}.`, 2, 'gear');
}

/** Tab hidden/returned and leaving mid-game. */
export function initLifecycleNotifications(): void {
  if (typeof document === 'undefined') return;
  const throttle = new PairThrottle(VISIBILITY_GAP_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (throttle.onHidden(Date.now())) enqueue('Malom: lap elrejtve', 'Elhagytak a lapot.', 2, 'zzz');
    } else if (throttle.onVisible()) {
      enqueue('Malom: visszajott', 'Visszajottek a lapra.', 2, 'wave');
    }
  });
  window.addEventListener('pagehide', () => {
    if (!session.inGame) return;
    session.inGame = false;
    void sendItem({
      title: 'Malom: kilepett',
      text: `Kilepett valaki a ${session.gameNo}. jatek kozben, ${session.moves} lepes utan.`,
      priority: 3,
      tags: 'door',
    });
  });
}

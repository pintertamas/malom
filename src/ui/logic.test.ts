import { describe, expect, it } from 'vitest';
import { applyMove, newGame } from '../rules';
import { parseDevice } from '../notify/device';
import { INTRO_TEXT, statusText } from './copy';

describe('statusText', () => {
  it('describes the placing phase and the AI turn', () => {
    const s = newGame();
    expect(statusText(s, false)).toBe('Te jössz: tegyél le egy bábut');
    expect(statusText(applyMove(s, { type: 'place', to: 0 }), false)).toBe('Gondolkodom…');
  });
});

describe('intro text', () => {
  it('is generic', () => {
    expect(INTRO_TEXT).not.toMatch(/Enik/);
  });
});

describe('device', () => {
  it('parses user agents', () => {
    expect(
      parseDevice(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Version/17.0 Mobile/15E148 Safari/604.1',
      ),
    ).toBe('iPhone / Safari');
    expect(parseDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537 Chrome/120 Mobile Safari/537')).toBe(
      'Android / Chrome',
    );
    expect(parseDevice('Mozilla/5.0 (Windows NT 10.0; Win64) AppleWebKit/537 Chrome/120 Safari/537 Edg/120')).toBe(
      'Windows / Edge',
    );
    expect(parseDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit CriOS/120 Mobile Safari')).toBe(
      'iPhone / Chrome',
    );
  });
});

import { describe, expect, it } from 'vitest';
import { formatDuration } from './formatDuration';

describe('formatDuration', () => {
  it('formats minutes under an hour', () => {
    expect(formatDuration(1)).toBe('1 min');
    expect(formatDuration(18)).toBe('18 mins');
  });

  it('formats hours and minutes below 24 hours', () => {
    expect(formatDuration(60)).toBe('1 hr');
    expect(formatDuration(135)).toBe('2 hrs 15 mins');
  });

  it('formats 24 hrs and above using day/days - hrs - mins', () => {
    expect(formatDuration(1440)).toBe('1 day 0 hrs 0 mins');
    expect(formatDuration(1462)).toBe('1 day 0 hrs 22 mins');
    expect(formatDuration(2905)).toBe('2 days 0 hrs 25 mins');
    expect(formatDuration(3065)).toBe('2 days 3 hrs 5 mins');
  });
});


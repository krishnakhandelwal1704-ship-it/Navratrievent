const { computeStreaks } = require('../services/streakService');

describe('computeStreaks(dates, today)', () => {
  const today = '2026-12-03';

  test('1. no check-ins -> all zeros', () => {
    expect(computeStreaks([], today)).toEqual({
      currentStreak: 0,
      longestStreak: 0,
    });
  });

  test('2. only today -> current 1, longest 1', () => {
    expect(computeStreaks(['2026-12-03'], today)).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  test('3. only yesterday (today missing) -> current 1, longest 1', () => {
    expect(computeStreaks(['2026-12-02'], today)).toEqual({
      currentStreak: 1,
      longestStreak: 1,
    });
  });

  test('4. two days ago only (gap yesterday & today) -> current 0, longest 1', () => {
    expect(computeStreaks(['2026-12-01'], today)).toEqual({
      currentStreak: 0,
      longestStreak: 1,
    });
  });

  test('5. consecutive days ending today -> current 3, longest 3', () => {
    expect(
      computeStreaks(['2026-12-01', '2026-12-02', '2026-12-03'], today)
    ).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  test('6. consecutive days ending yesterday (today missing) -> current 3, longest 3', () => {
    expect(
      computeStreaks(['2026-11-30', '2026-12-01', '2026-12-02'], today)
    ).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });
  });

  test('7. a gap inside recent dates -> current streak stops at gap', () => {
    expect(
      computeStreaks(['2026-11-30', '2026-12-02', '2026-12-03'], today)
    ).toEqual({
      currentStreak: 2,
      longestStreak: 2,
    });
  });

  test('8. longest streak in the past greater than current streak', () => {
    expect(
      computeStreaks(
        [
          '2026-11-10',
          '2026-11-11',
          '2026-11-12',
          '2026-11-13',
          '2026-11-14',
          '2026-12-02',
          '2026-12-03',
        ],
        today
      )
    ).toEqual({
      currentStreak: 2,
      longestStreak: 5,
    });
  });

  test('9. duplicate dates and unsorted input are handled cleanly', () => {
    expect(
      computeStreaks(
        ['2026-12-03', '2026-12-01', '2026-12-02', '2026-12-02'],
        today
      )
    ).toEqual({
      currentStreak: 3,
      longestStreak: 3,
    });
  });
});

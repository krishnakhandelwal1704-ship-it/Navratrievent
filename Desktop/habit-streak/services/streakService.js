function parseIsoDateToUtcMs(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function formatUtcMsToIsoDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}

function previousDay(dateStr) {
  const oneDayMs = 24 * 60 * 60 * 1000;
  return formatUtcMsToIsoDate(parseIsoDateToUtcMs(dateStr) - oneDayMs);
}

function nextDay(dateStr) {
  const oneDayMs = 24 * 60 * 60 * 1000;
  return formatUtcMsToIsoDate(parseIsoDateToUtcMs(dateStr) + oneDayMs);
}

function computeStreaks(dates, today) {
  if (!Array.isArray(dates) || dates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const uniqueSortedDates = Array.from(new Set(dates)).sort();
  const dateSet = new Set(uniqueSortedDates);

  let longestStreak = 0;
  let runLength = 0;
  let prevDate = null;

  for (const d of uniqueSortedDates) {
    if (prevDate !== null && nextDay(prevDate) === d) {
      runLength += 1;
    } else {
      runLength = 1;
    }
    if (runLength > longestStreak) {
      longestStreak = runLength;
    }
    prevDate = d;
  }

  let anchorDate = null;
  if (dateSet.has(today)) {
    anchorDate = today;
  } else {
    const yesterday = previousDay(today);
    if (dateSet.has(yesterday)) {
      anchorDate = yesterday;
    }
  }

  let currentStreak = 0;
  let cursor = anchorDate;
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = previousDay(cursor);
  }

  return {
    currentStreak,
    longestStreak,
  };
}

module.exports = {
  computeStreaks,
};

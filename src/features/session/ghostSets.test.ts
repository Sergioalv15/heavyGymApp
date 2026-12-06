import { buildGhostSets, formatGhostDate, ghostSourceLabel, visibleGhostSets, type ExerciseHistory } from './ghostSets';

const history = (overrides: Partial<ExerciseHistory> = {}): ExerciseHistory => ({
  lastCompletedAt: '2026-11-28T18:00:00.000Z',
  lastSets: [],
  best: null,
  ...overrides
});

describe('buildGhostSets', () => {
  it('uses every set of the last session, in order', () => {
    const ghosts = buildGhostSets(
      history({
        lastSets: [
          { weight: 100, reps: 5, rir: 2 },
          { weight: 105, reps: 4, rir: 1 },
          { weight: 105, reps: 3, rir: 1 }
        ],
        best: { weight: 110, reps: 2, rir: 0 }
      })
    );
    expect(ghosts).toEqual([
      { setIndex: 1, weight: 100, reps: 5, rir: 2, source: 'last' },
      { setIndex: 2, weight: 105, reps: 4, rir: 1, source: 'last' },
      { setIndex: 3, weight: 105, reps: 3, rir: 1, source: 'last' }
    ]);
  });

  it('fills a last-session set missing weight or reps with the best mark', () => {
    const ghosts = buildGhostSets(
      history({
        lastSets: [
          { weight: 180, reps: 10, rir: 2 },
          { weight: null, reps: 8, rir: null }
        ],
        best: { weight: 200, reps: 8, rir: 2 }
      })
    );
    expect(ghosts[1]).toEqual({ setIndex: 2, weight: 200, reps: 8, rir: 2, source: 'best' });
  });

  it('keeps an incomplete last-session set as is when there is no best mark', () => {
    const ghosts = buildGhostSets(history({ lastSets: [{ weight: null, reps: 12, rir: null }] }));
    expect(ghosts).toEqual([{ setIndex: 1, weight: null, reps: 12, rir: null, source: 'last' }]);
  });

  it('shows the best mark as one set when the last session has no sets for the exercise', () => {
    expect(buildGhostSets(history({ best: { weight: 60, reps: 10, rir: 2 } }))).toEqual([
      { setIndex: 1, weight: 60, reps: 10, rir: 2, source: 'best' }
    ]);
  });

  it('returns nothing without any history', () => {
    expect(buildGhostSets(history({ lastCompletedAt: null }))).toEqual([]);
  });
});

describe('visibleGhostSets', () => {
  const ghosts = buildGhostSets(
    history({
      lastSets: [
        { weight: 100, reps: 5, rir: 2 },
        { weight: 105, reps: 4, rir: 1 },
        { weight: 105, reps: 3, rir: 1 }
      ]
    })
  );

  it('hides the ghost of every position already logged', () => {
    expect(visibleGhostSets(ghosts, 1).map((ghost) => ghost.setIndex)).toEqual([2, 3]);
  });

  it('hides all ghosts once as many real sets exist', () => {
    expect(visibleGhostSets(ghosts, 4)).toEqual([]);
  });
});

describe('labels', () => {
  it('formats the last session day as a short Spanish date', () => {
    expect(formatGhostDate(new Date(2026, 10, 28, 19, 0).toISOString())).toBe('28 nov');
  });

  it('names the last session when any ghost comes from it', () => {
    const h = history({
      lastCompletedAt: new Date(2026, 10, 28, 19, 0).toISOString(),
      lastSets: [{ weight: 1, reps: 1, rir: 1 }]
    });
    expect(ghostSourceLabel(h, buildGhostSets(h))).toBe('Última sesión · 28 nov');
  });

  it('says "Mejor marca" when every ghost is a best mark', () => {
    const h = history({ best: { weight: 60, reps: 10, rir: 2 } });
    expect(ghostSourceLabel(h, buildGhostSets(h))).toBe('Mejor marca');
  });
});

import {
  buildWorkoutNotification,
  syncWorkoutNotification,
  type WorkoutNotificationNative
} from './workoutNotification';

describe('buildWorkoutNotification', () => {
  it('uses the routine as title and the set progress as body', () => {
    expect(
      buildWorkoutNotification(
        { id: 7, routineName: 'Pierna', startedAt: '2026-12-05T17:00:00.000Z' },
        { done: 5, total: 9 }
      )
    ).toEqual({
      sessionId: 7,
      title: 'Pierna',
      body: '5 de 9 series',
      startedAtMs: Date.parse('2026-12-05T17:00:00.000Z')
    });
  });

  it('uses the singular for one set and a neutral text without sets', () => {
    const session = { id: 1, routineName: null, startedAt: '2026-12-05T17:00:00.000Z' };
    expect(buildWorkoutNotification(session, { done: 0, total: 1 })).toMatchObject({
      title: 'Sesión sin rutina',
      body: '0 de 1 serie'
    });
    expect(buildWorkoutNotification(session, { done: 0, total: 0 }).body).toBe('Sin series todavía');
  });
});

describe('syncWorkoutNotification', () => {
  const native = (): WorkoutNotificationNative & { show: jest.Mock; hide: jest.Mock } => ({
    show: jest.fn(),
    hide: jest.fn()
  });

  it('shows the notification for the active session', () => {
    const n = native();
    syncWorkoutNotification(
      n,
      { id: 3, routineName: 'Espalda', startedAt: '2026-12-05T17:00:00.000Z' },
      { done: 1, total: 4 }
    );
    expect(n.show).toHaveBeenCalledWith(3, 'Espalda', '1 de 4 series', Date.parse('2026-12-05T17:00:00.000Z'));
    expect(n.hide).not.toHaveBeenCalled();
  });

  it('hides it when there is no active session', () => {
    const n = native();
    syncWorkoutNotification(n, null, null);
    expect(n.hide).toHaveBeenCalledTimes(1);
    expect(n.show).not.toHaveBeenCalled();
  });

  it('does nothing without the native module (iOS, web, Expo Go)', () => {
    expect(() =>
      syncWorkoutNotification(null, { id: 3, routineName: 'Espalda', startedAt: '2026-12-05T17:00:00.000Z' }, null)
    ).not.toThrow();
  });
});

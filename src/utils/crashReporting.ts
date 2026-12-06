import * as Sentry from '@sentry/react-native';

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();

let initialized = false;

export const initCrashReporting = (): void => {
  if (initialized || sentryDsn == null || sentryDsn.length === 0) {
    return;
  }

  Sentry.init({
    dsn: sentryDsn,
    // Privacy policy and Play data safety promise no personal data: no IP, user or request bodies.
    sendDefaultPii: false,
    // Touch and UI breadcrumbs can carry on-screen text (exercise or routine names); keep them out.
    beforeBreadcrumb: (breadcrumb) =>
      breadcrumb.category === 'touch' || breadcrumb.category?.startsWith('ui.') === true ? null : breadcrumb,
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
    environment: __DEV__ ? 'development' : 'production'
  });

  initialized = true;
};

export const captureException = (error: unknown): void => {
  if (error instanceof Error && sentryDsn != null && sentryDsn.length > 0) {
    Sentry.captureException(error);
  }
};

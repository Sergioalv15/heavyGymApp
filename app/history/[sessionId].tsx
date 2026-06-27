import { Redirect, useLocalSearchParams } from 'expo-router';

export default function HistorySessionRedirect(): React.JSX.Element {
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const sessionId = Number(params.sessionId);
  const openSessionId = Number.isInteger(sessionId) && sessionId > 0 ? String(sessionId) : undefined;

  if (openSessionId == null) {
    return <Redirect href="/(tabs)/history" />;
  }

  return <Redirect href={`/(tabs)/history?openSessionId=${openSessionId}&openRequest=${Date.now()}`} />;
}

import { Redirect } from 'expo-router';

/** Rutinas lives in the Entrenar hub; the old tab route keeps resolving. */
export default function RoutinesTabRedirect(): React.JSX.Element {
  return <Redirect href="/(tabs)/train?segment=rutinas" />;
}

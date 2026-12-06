import { Redirect } from 'expo-router';

/** The exercise library lives in the Entrenar hub; the old tab route keeps resolving. */
export default function ExercisesTabRedirect(): React.JSX.Element {
  return <Redirect href="/(tabs)/train?segment=ejercicios" />;
}

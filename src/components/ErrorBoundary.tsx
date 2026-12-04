import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { captureException } from '@/src/utils/crashReporting';

type Props = React.PropsWithChildren;
type State = { hasError: boolean };

/**
 * Frontera de errores global de Heavy.
 *
 * Captura errores de render que de otro modo dejarían la app en blanco o
 * congelada, y muestra una pantalla simple con copy en español y un botón
 * para reintentar.
 *
 * Usa colores hardcodeados a propósito: si la frontera depende del
 * ThemeProvider y el provider es el que falla, el fallback debe seguir
 * pintando algo legible.
 */
export class AppErrorBoundary extends React.Component<Props, State> {
  public override state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error): void {
    if (__DEV__) {
      // En producción este log se silencia mediante el babel preset
      // y la futura integración con Sentry tomará el control.
      console.error('[AppErrorBoundary]', error);
    }

    captureException(error);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.container} accessibilityRole="alert">
        <Text style={styles.title}>Algo salió mal</Text>
        <Text style={styles.description}>
          Heavy no pudo mostrar esta pantalla correctamente. Probá volver a intentar.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reintentar"
          onPress={this.handleRetry}
          style={({ pressed }) => [styles.button, { opacity: pressed ? 0.9 : 1 }]}
        >
          <Text style={styles.buttonText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  // Dark premium palette (src/ui/tokens.ts), hardcoded on purpose (see the comment above). System font.
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#0B0B0C',
    gap: 12
  },
  title: {
    color: '#F5F5F7',
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700'
  },
  description: {
    color: '#A1A1A6',
    fontSize: 17,
    lineHeight: 22
  },
  button: {
    marginTop: 12,
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: '#FF6A1F',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  buttonText: {
    color: '#0B0B0C',
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600'
  }
});

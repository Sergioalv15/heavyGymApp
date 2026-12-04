import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

import { confirmAsync } from '@/src/utils/confirm';

/**
 * Asks "Descartar cambios" before the screen is removed (back button, gesture, header back, replace) while
 * `dirty` is true. Call the returned `allowLeave()` right before navigating away after a successful save/delete.
 */
export const useDiscardChangesGuard = (dirty: boolean): (() => void) => {
  const navigation = useNavigation();
  const dirtyRef = useRef(dirty);
  const bypassRef = useRef(false);

  useEffect(() => {
    dirtyRef.current = dirty;
  }, [dirty]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (!dirtyRef.current || bypassRef.current) {
          return;
        }
        event.preventDefault();
        void confirmAsync({
          title: 'Descartar cambios',
          message: 'Tenés cambios sin guardar. Si salís ahora, se van a perder.',
          confirmLabel: 'Descartar',
          cancelLabel: 'Seguir editando',
          destructive: true
        }).then((confirmed) => {
          if (confirmed) {
            bypassRef.current = true;
            navigation.dispatch(event.data.action);
          }
        });
      }),
    [navigation]
  );

  return useCallback(() => {
    bypassRef.current = true;
  }, []);
};

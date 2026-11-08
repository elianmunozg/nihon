import { createContext, useContext } from 'react';
import type { InputDevice, UiSoundEvent } from './focus-model';

export interface FocusNavigation {
  device: InputDevice;
  emit: (event: UiSoundEvent) => void;
  back: () => void;
  registerBackHandler: (handler: () => boolean | void, priority?: number) => () => void;
}

export const FocusNavigationContext = createContext<FocusNavigation>({
  device: 'keyboard',
  emit: () => undefined,
  back: () => undefined,
  registerBackHandler: () => () => undefined,
});

export const useFocusNavigation = () => useContext(FocusNavigationContext);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ExtensionPreferences {
  trustAcknowledged: boolean;
  recentUpdates: Record<string, number>;
  setTrustAcknowledged(value: boolean): void;
  recordUpdate(packageName: string): void;
}

export const useExtensionPreferences = create<ExtensionPreferences>()(
  persist(
    (set) => ({
      trustAcknowledged: false,
      recentUpdates: {},
      setTrustAcknowledged: (trustAcknowledged) => set({ trustAcknowledged }),
      recordUpdate: (packageName) =>
        set((state) => ({ recentUpdates: { ...state.recentUpdates, [packageName]: Date.now() } })),
    }),
    {
      name: 'nihon-extension-preferences-v1',
      merge: (saved, current) => {
        if (!saved || typeof saved !== 'object') return current;
        const data = saved as Partial<ExtensionPreferences>;
        const entries =
          data.recentUpdates && typeof data.recentUpdates === 'object'
            ? Object.entries(data.recentUpdates)
            : [];
        return {
          ...current,
          trustAcknowledged: data.trustAcknowledged === true,
          recentUpdates: Object.fromEntries(
            entries.filter(
              ([key, value]) =>
                key.length < 300 &&
                typeof value === 'number' &&
                Number.isFinite(value) &&
                value >= 0,
            ),
          ),
        };
      },
    },
  ),
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  defaultProductionLineId: number | null;
  defaultProductionLineName: string | null;
  rights: Array<{
    id: number;
    code: string;
    name: string;
    can_view: boolean;
    can_edit: boolean;
    can_publish: boolean;
  }>;
}

interface AuthState {
  token: string | null;
  user: User | null;
  currentProductionLineId: number | null;
  setToken: (token: string | null) => void;
  setAuth: (token: string, user: User) => void;
  setUser: (user: User) => void;
  setCurrentProductionLine: (id: number | null) => void;
  logout: () => void;
}

function resolveProductionLineId(user: User, preferredId: number | null) {
  const rights = user.rights ?? [];
  if (preferredId !== null && rights.some((right) => Number(right.id) === Number(preferredId))) {
    return preferredId;
  }

  const defaultId = user.defaultProductionLineId;
  if (defaultId !== null && rights.some((right) => Number(right.id) === Number(defaultId))) return defaultId;
  return rights.find((right) => right.can_edit)?.id ?? rights[0]?.id ?? null;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      currentProductionLineId: null,
      setToken: (token) => set({ token }),
      setAuth: (token, user) => {
        set({
          token,
          user,
          currentProductionLineId: resolveProductionLineId(user, null),
        });
      },
      setUser: (user) => set((state) => ({
        user,
        currentProductionLineId: resolveProductionLineId(user, state.currentProductionLineId),
      })),
      setCurrentProductionLine: (id) => set({ currentProductionLineId: id }),
      logout: () => {
        set({ token: null, user: null, currentProductionLineId: null });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ currentProductionLineId: state.currentProductionLineId }),
    }
  )
);

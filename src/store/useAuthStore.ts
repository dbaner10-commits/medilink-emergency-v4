import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Address, User, UserRole } from '../types/models';
import { DEMO_USERS } from '../data/seed';
import { safeStorage } from './safeStorage';

interface AuthState {
  user: User | null;
  authModalOpen: boolean;
  authModalRole: UserRole;
  pendingRedirect: string | null;
  openAuthModal: (role?: UserRole) => void;
  closeAuthModal: () => void;
  signInWithOtp: (mobile: string, role: UserRole) => User;
  switchRole: (role: UserRole, redirectTo?: string) => void;
  clearPendingRedirect: () => void;
  addAddress: (addr: Omit<Address, 'id'>) => void;
  savePrescription: (fileName: string) => void;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: DEMO_USERS[0],
      authModalOpen: false,
      authModalRole: 'PATIENT',
      pendingRedirect: null,
      openAuthModal: (role = 'PATIENT') => set({ authModalOpen: true, authModalRole: role }),
      closeAuthModal: () => set({ authModalOpen: false }),
      signInWithOtp: (mobile, role) => {
        const clean = mobile.startsWith('+91') ? mobile : `+91${mobile.replace(/\D/g, '').slice(-10)}`;
        const template = DEMO_USERS.find((u) => u.mobile === clean && u.role === role) ?? DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
        const signed: User = { ...template, mobile: clean };
        set({ user: signed, authModalOpen: false, pendingRedirect: null });
        return signed;
      },
      switchRole: (role, redirectTo) => {
        const next = DEMO_USERS.find((u) => u.role === role) ?? DEMO_USERS[0];
        set({ user: next, pendingRedirect: redirectTo ?? null });
      },
      clearPendingRedirect: () => set({ pendingRedirect: null }),
      addAddress: (addr) =>
        set((s) =>
          s.user
            ? { user: { ...s.user, addresses: [...s.user.addresses, { ...addr, id: `addr-${Date.now()}` }] } }
            : s
        ),
      savePrescription: (fileName) =>
        set((s) =>
          s.user && !s.user.savedPrescriptions.includes(fileName)
            ? { user: { ...s.user, savedPrescriptions: [fileName, ...s.user.savedPrescriptions] } }
            : s
        ),
      signOut: () => set({ user: null, pendingRedirect: '/login' }),
    }),
    {
      name: 'medilink-v4-1-auth',
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ user: s.user }),
    }
  )
);

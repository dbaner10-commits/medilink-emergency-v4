import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Address, User, UserRole } from '../types/models';
import { DEMO_USERS } from '../data/seed';
import { safeStorage } from './safeStorage';

interface AuthState {
  user: User | null;
  registeredUsers: User[];
  authModalOpen: boolean;
  authModalRole: UserRole;
  pendingRedirect: string | null;
  openAuthModal: (role?: UserRole) => void;
  closeAuthModal: () => void;
  registerUser: (newUser: User) => void;
  findUserByMobile: (mobile: string) => User | undefined;
  signInWithOtp: (mobile: string, role: UserRole) => User;
  switchRole: (role: UserRole, redirectTo?: string) => void;
  clearPendingRedirect: () => void;
  addAddress: (addr: Omit<Address, 'id'>) => void;
  savePrescription: (fileName: string) => void;
  signOut: () => void;
  resetRegisteredUsers: () => void;
}

export const normalizeIndianMobile = (mobile: string) => {
  const digits = mobile.replace(/\D/g, '').slice(-10);
  return `+91${digits}`;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: DEMO_USERS[0],
      registeredUsers: [],
      authModalOpen: false,
      authModalRole: 'PATIENT',
      pendingRedirect: null,
      openAuthModal: (role = 'PATIENT') => set({ authModalOpen: true, authModalRole: role }),
      closeAuthModal: () => set({ authModalOpen: false }),
      registerUser: (newUser) =>
        set((s) => {
          const clean = normalizeIndianMobile(newUser.mobile);
          const normalized: User = { ...newUser, mobile: clean };
          const filtered = s.registeredUsers.filter((u) => normalizeIndianMobile(u.mobile) !== clean);
          return { registeredUsers: [normalized, ...filtered] };
        }),
      findUserByMobile: (mobile) => {
        const clean = normalizeIndianMobile(mobile);
        const s = get();
        return (
          s.registeredUsers.find((u) => normalizeIndianMobile(u.mobile) === clean) ??
          DEMO_USERS.find((u) => normalizeIndianMobile(u.mobile) === clean)
        );
      },
      signInWithOtp: (mobile, role) => {
        const clean = normalizeIndianMobile(mobile);
        const s = get();
        // Prioritize newly approved partner users matching exact mobile number
        const partnerMatch = s.registeredUsers.find((u) => normalizeIndianMobile(u.mobile) === clean);
        const demoExact = DEMO_USERS.find((u) => normalizeIndianMobile(u.mobile) === clean);
        const template =
          partnerMatch ??
          demoExact ??
          DEMO_USERS.find((u) => u.role === role) ??
          DEMO_USERS[0];
        const signed: User = {
          ...template,
          mobile: clean,
          role: partnerMatch ? partnerMatch.role : demoExact ? demoExact.role : role,
        };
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
      resetRegisteredUsers: () => set({ registeredUsers: [] }),
    }),
    {
      name: 'medilink-v4-2-auth',
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ user: s.user, registeredUsers: s.registeredUsers }),
    }
  )
);

import { create } from 'zustand'

export const useAppStore = create((set) => ({
  activeSessionId: null,
  setActiveSessionId: (activeSessionId) => set({ activeSessionId }),
}))

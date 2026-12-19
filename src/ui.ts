import { create } from 'zustand'

export type DrawerTab = 'queue' | 'favorites' | 'recent'

interface UiState {
  drawer: DrawerTab | null
  openDrawer: (tab: DrawerTab) => void
  closeDrawer: () => void
}

export const useUi = create<UiState>()((set) => ({
  drawer: null,
  openDrawer: (tab) => set({ drawer: tab }),
  closeDrawer: () => set({ drawer: null }),
}))

import { create } from "zustand";
export const useChallengeStore = create<{
  id: string | null;
  select: (id: string | null) => void;
}>((set) => ({ id: null, select: (id) => set({ id }) }));

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface GameState {
  stars: number;
  score: number;
  highScore: number;
  level: number;
  
  addStar: (amount: number) => void;
  addScore: (amount: number) => void;
  levelUp: () => void;
  resetProgress: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set) => ({
      stars: 0,
      score: 0,
      highScore: 0,
      level: 1,
      
      addStar: (amount) => set((state) => ({ stars: state.stars + amount })),
      
      addScore: (amount) => set((state) => {
        const newScore = state.score + amount;
        return {
          score: newScore,
          highScore: Math.max(state.highScore, newScore)
        };
      }),
      
      levelUp: () => set((state) => ({ level: state.level + 1 })),
      
      resetProgress: () => set({ stars: 0, score: 0, level: 1 }),
    }),
    {
      name: 'dunia-kiya-storage',
    }
  )
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type MealCategory = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snacks';

export interface DailyGoal {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface UserProfile {
  id: string;
  name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  dailyGoal: DailyGoal;
  onboarded: boolean;
}

export interface MealEntry {
  id: string;
  userId: string;
  name: string;
  image?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar?: number;
  servingSize: string;
  category: MealCategory;
  date: string; // YYYY-MM-DD (local)
  time: string;
}

export interface ScannedFoodItem {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  serving_size?: string;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultMealCategory(date: Date = new Date()): MealCategory {
  const hour = date.getHours();
  if (hour < 11) return 'Breakfast';
  if (hour < 16) return 'Lunch';
  if (hour < 19) return 'Snacks';
  return 'Dinner';
}

export function computeDayTotals(meals: MealEntry[]) {
  return meals.reduce(
    (acc, m) => ({
      calories: acc.calories + (Number(m.calories) || 0),
      protein: acc.protein + (Number(m.protein) || 0),
      carbs: acc.carbs + (Number(m.carbs) || 0),
      fat: acc.fat + (Number(m.fat) || 0),
      fiber: acc.fiber + (Number(m.fiber) || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
  );
}

export function computeNovaScore(meals: MealEntry[], goal: DailyGoal): { score: number; label: string } {
  if (!meals || meals.length === 0) {
    return { score: 0, label: 'NEEDS DATA' };
  }

  const totals = computeDayTotals(meals);
  const calGoal = Math.max(1, goal.calories);
  const proGoal = Math.max(1, goal.protein);
  const carbGoal = Math.max(1, goal.carbs);
  const fatGoal = Math.max(1, goal.fat);

  // 1. Calorie alignment (40%): peaks at 100% of goal, penalizes under/over
  const calRatio = totals.calories / calGoal;
  const calScore = Math.max(0, 100 - Math.abs(1 - calRatio) * 100);

  // 2. Protein progress (35%): rewards hitting protein target
  const proScore = Math.min(100, (totals.protein / proGoal) * 100);

  // 3. Macro balance across carbs & fat (15%)
  const carbScore = Math.max(0, 100 - Math.abs(1 - totals.carbs / carbGoal) * 80);
  const fatScore = Math.max(0, 100 - Math.abs(1 - totals.fat / fatGoal) * 80);
  const balanceScore = (carbScore + fatScore) / 2;

  // 4. Meal tracking consistency / spread across categories (10%)
  const uniqueCategories = new Set(meals.map((m) => m.category)).size;
  const consistencyScore = Math.min(100, uniqueCategories * 33.4);

  const score = Math.round(
    calScore * 0.4 + proScore * 0.35 + balanceScore * 0.15 + consistencyScore * 0.1
  );

  let label = 'NEEDS WORK';
  if (score >= 85) label = 'EXCELLENT';
  else if (score >= 70) label = 'GOOD';
  else if (score >= 50) label = 'FAIR';

  return { score: Math.max(0, Math.min(100, score)), label };
}

interface UserState {
  activeUserId: string | null;
  profiles: Record<string, UserProfile>;
  meals: MealEntry[];
  selectedDate: string;
  lastScannedFoods: ScannedFoodItem[];
  lastScannedImage: string | null;

  createOrUpdateProfile: (data: {
    name: string;
    age: number;
    gender: UserProfile['gender'];
    dailyGoal?: DailyGoal;
  }) => string;
  updateDailyGoal: (goal: DailyGoal) => void;
  setSelectedDate: (date: string) => void;
  setLastScannedFoods: (foods: ScannedFoodItem[]) => void;
  setLastScannedImage: (image: string | null) => void;
  addMeal: (meal: Omit<MealEntry, 'userId'>) => void;
  updateMeal: (id: string, updates: Partial<MealEntry>) => void;
  deleteMeal: (id: string) => void;
  switchUser: (userId: string) => void;
}

const DEFAULT_GOAL: DailyGoal = {
  calories: 2200,
  protein: 140,
  carbs: 250,
  fat: 70,
};

export const useStore = create<UserState>()(
  persist(
    (set, get) => ({
      activeUserId: null,
      profiles: {},
      meals: [],
      selectedDate: getLocalDateString(),
      lastScannedFoods: [],
      lastScannedImage: null,

      createOrUpdateProfile: ({ name, age, gender, dailyGoal }) => {
        const state = get();
        const existingId = state.activeUserId;
        const id = existingId && state.profiles[existingId] ? existingId : crypto.randomUUID();
        const existing = state.profiles[id];

        // Sensible default goal based on gender if creating for first time
        const initialGoal: DailyGoal =
          dailyGoal ||
          existing?.dailyGoal ||
          (gender === 'Female'
            ? { calories: 1900, protein: 115, carbs: 215, fat: 60 }
            : DEFAULT_GOAL);

        const updated: UserProfile = {
          id,
          name: name.trim(),
          age,
          gender,
          dailyGoal: initialGoal,
          onboarded: true,
        };

        set({
          activeUserId: id,
          profiles: {
            ...state.profiles,
            [id]: updated,
          },
        });
        return id;
      },

      updateDailyGoal: (goal) => {
        const state = get();
        if (!state.activeUserId || !state.profiles[state.activeUserId]) return;
        const current = state.profiles[state.activeUserId];
        set({
          profiles: {
            ...state.profiles,
            [state.activeUserId]: {
              ...current,
              dailyGoal: goal,
            },
          },
        });
      },

      setSelectedDate: (date) => set({ selectedDate: date }),

      setLastScannedFoods: (foods) => set({ lastScannedFoods: foods }),

      setLastScannedImage: (image) => set({ lastScannedImage: image }),

      addMeal: (meal) => {
        const state = get();
        const userId = state.activeUserId || 'default';
        const entry: MealEntry = {
          ...meal,
          userId,
        };
        set({
          meals: [entry, ...state.meals],
        });
      },

      updateMeal: (id, updates) => {
        set((state) => ({
          meals: state.meals.map((m) => (m.id === id ? { ...m, ...updates } : m)),
        }));
      },

      deleteMeal: (id) => {
        set((state) => ({
          meals: state.meals.filter((m) => m.id !== id),
        }));
      },

      switchUser: (userId) => {
        if (get().profiles[userId]) {
          set({ activeUserId: userId });
        }
      },
    }),
    {
      name: 'novafoods-storage-v2',
    }
  )
);

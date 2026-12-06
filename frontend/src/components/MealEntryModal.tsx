import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2 } from 'lucide-react';
import {
  type MealCategory,
  type MealEntry,
  getDefaultMealCategory,
  getLocalDateString,
  useStore,
} from '../store/useStore';

interface MealEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  meal?: MealEntry | null;
  defaultDate?: string;
  defaultCategory?: MealCategory;
}

const CATEGORIES: MealCategory[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export default function MealEntryModal({
  isOpen,
  onClose,
  meal,
  defaultDate,
  defaultCategory,
}: MealEntryModalProps) {
  const { addMeal, updateMeal, deleteMeal } = useStore();
  const isEditing = Boolean(meal);

  const [name, setName] = useState(meal?.name || '');
  const [calories, setCalories] = useState(meal ? String(meal.calories) : '');
  const [protein, setProtein] = useState(meal ? String(meal.protein) : '');
  const [carbs, setCarbs] = useState(meal ? String(meal.carbs) : '');
  const [fat, setFat] = useState(meal ? String(meal.fat) : '');
  const [fiber, setFiber] = useState(meal ? String(meal.fiber) : '');
  const [servingSize, setServingSize] = useState(meal?.servingSize || '1 serving');
  const [category, setCategory] = useState<MealCategory>(
    meal?.category || defaultCategory || getDefaultMealCategory()
  );
  const [date, setDate] = useState(meal?.date || defaultDate || getLocalDateString());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      calories: Math.max(0, Math.round(Number(calories) || 0)),
      protein: Math.max(0, Math.round(Number(protein) || 0)),
      carbs: Math.max(0, Math.round(Number(carbs) || 0)),
      fat: Math.max(0, Math.round(Number(fat) || 0)),
      fiber: Math.max(0, Math.round(Number(fiber) || 0)),
      servingSize: servingSize.trim() || '1 serving',
      category,
      date,
    };

    if (isEditing && meal) {
      updateMeal(meal.id, payload);
    } else {
      addMeal({
        id: crypto.randomUUID(),
        ...payload,
        time: new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    }
    onClose();
  };

  const handleDelete = () => {
    if (meal) {
      deleteMeal(meal.id);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-sm"
        >
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            className="w-full max-w-md bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-t-2xl sm:rounded-2xl p-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-medium tracking-tight">
                {isEditing ? 'Edit Food Entry' : 'Add Food Manually'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-[var(--color-nova-text-secondary)] hover:text-white rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {meal?.image && (
              <div className="mb-5 rounded-xl overflow-hidden border border-[var(--color-nova-border)] h-36">
                <img
                  src={meal.image}
                  alt={meal.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                  Food Name *
                </label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Masala Dosa"
                  className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                    Serving Size
                  </label>
                  <input
                    type="text"
                    value={servingSize}
                    onChange={(e) => setServingSize(e.target.value)}
                    placeholder="e.g. 1 plate"
                    className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                  Meal Category
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`py-2 rounded-xl text-xs font-medium border transition-colors ${
                        category === cat
                          ? 'bg-[var(--color-nova-green)] text-[#080A0A] border-[var(--color-nova-green)]'
                          : 'bg-[var(--color-nova-bg)] text-[var(--color-nova-text-secondary)] border-[var(--color-nova-border)] hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                    Calories *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="kcal"
                    className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    placeholder="g"
                    className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    placeholder="g"
                    className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                    Fat (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    placeholder="g"
                    className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-1.5">
                    Fiber (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={fiber}
                    onChange={(e) => setFiber(e.target.value)}
                    placeholder="g"
                    className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                {isEditing && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="px-4 py-3 rounded-full border border-[var(--color-nova-red)]/40 text-[var(--color-nova-red)] hover:bg-[var(--color-nova-red)]/10 transition-colors flex items-center justify-center"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-3 bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] rounded-full font-medium text-xs uppercase tracking-widest hover:opacity-90 transition-opacity"
                >
                  {isEditing ? 'Save Changes' : 'Add Meal'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

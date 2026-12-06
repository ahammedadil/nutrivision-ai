import { motion } from 'framer-motion';
import {
  type MealCategory,
  getDefaultMealCategory,
  getLocalDateString,
  useStore,
} from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, Plus, Minus } from 'lucide-react';

const CATEGORIES: MealCategory[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];

export default function Results() {
  const navigate = useNavigate();
  const { lastScannedFoods, lastScannedImage, selectedDate, addMeal, setLastScannedImage } =
    useStore();

  const [multipliers, setMultipliers] = useState<{ [key: number]: number }>(
    lastScannedFoods.reduce((acc, _, idx) => ({ ...acc, [idx]: 1 }), {})
  );
  const [category, setCategory] = useState<MealCategory>(getDefaultMealCategory());
  const [date, setDate] = useState<string>(selectedDate || getLocalDateString());

  const handleAdjust = (index: number, delta: number) => {
    setMultipliers((prev) => ({
      ...prev,
      [index]: Math.max(0.25, Number(((prev[index] ?? 1) + delta).toFixed(2))),
    }));
  };

  const handleAddAll = () => {
    const timeStr = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });

    lastScannedFoods.forEach((food, idx) => {
      const m = multipliers[idx] ?? 1;
      const baseServing = food.serving_size || '1 serving';
      const servingLabel = m === 1 ? baseServing : `${baseServing} (${m}x)`;

      addMeal({
        id: crypto.randomUUID(),
        name: food.name,
        image: lastScannedImage || undefined,
        calories: Math.round((food.calories || 0) * m),
        protein: Math.round((food.protein || 0) * m),
        carbs: Math.round((food.carbs || 0) * m),
        fat: Math.round((food.fat || 0) * m),
        fiber: Math.round((food.fiber || 0) * m),
        sugar: Math.round((food.sugar || 0) * m),
        servingSize: servingLabel,
        category,
        date,
        time: timeStr,
      });
    });

    setLastScannedImage(null);
    navigate('/');
  };

  if (!lastScannedFoods || lastScannedFoods.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <p className="text-[var(--color-nova-text-secondary)] mb-4">
          No food items were detected in that scan.
        </p>
        <button
          onClick={() => navigate('/scanner')}
          className="text-[var(--color-nova-text)] border border-[var(--color-nova-border)] px-6 py-2.5 rounded-full text-xs uppercase tracking-widest hover:bg-[var(--color-nova-surface)] transition-colors"
        >
          Scan Again
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="max-w-2xl mx-auto p-6 pt-10 pb-36 font-sans"
    >
      <button
        onClick={() => navigate(-1)}
        className="mb-8 flex items-center gap-2 text-[var(--color-nova-text-secondary)] hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-xs uppercase tracking-widest">Back</span>
      </button>

      {lastScannedImage && (
        <div className="mb-8 rounded-2xl overflow-hidden border border-[var(--color-nova-border)] h-48 bg-[var(--color-nova-surface)]">
          <img
            src={lastScannedImage}
            alt="Scanned meal"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Meal Category & Date Selection */}
      <div className="mb-10 bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-5 space-y-4">
        <div>
          <label className="block text-[10px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-2">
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

        <div>
          <label className="block text-[10px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-2">
            Log Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
          />
        </div>
      </div>

      <div className="space-y-16">
        {lastScannedFoods.map((food, idx) => {
          const m = multipliers[idx] ?? 1;
          return (
            <div key={idx} className="flex flex-col">
              <h2 className="text-2xl font-medium tracking-tight uppercase mb-2">
                {food.name.split('(')[0].trim()}
              </h2>
              <div className="text-[var(--color-nova-text-secondary)] text-sm tracking-wide mb-8">
                Estimated portion
                <br />
                <span className="text-[var(--color-nova-text)]">
                  {food.serving_size || '1 serving'}
                </span>
              </div>

              <div className="mb-10">
                <div className="text-5xl font-medium tabular-nums tracking-tighter leading-none mb-2">
                  {Math.round((food.calories || 0) * m)}
                </div>
                <div className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)]">
                  KCAL
                </div>
              </div>

              <div className="space-y-4 mb-10">
                {[
                  { label: 'Protein', val: food.protein || 0 },
                  { label: 'Carbs', val: food.carbs || 0 },
                  { label: 'Fat', val: food.fat || 0 },
                  { label: 'Fiber', val: food.fiber || 0 },
                  { label: 'Sugar', val: food.sugar || 0 },
                ].map((macro) => (
                  <div
                    key={macro.label}
                    className="flex justify-between items-center text-sm border-b border-[var(--color-nova-border)] pb-2"
                  >
                    <span className="uppercase tracking-widest text-[var(--color-nova-text-secondary)]">
                      {macro.label}
                    </span>
                    <span className="tabular-nums font-medium">
                      {Math.round(macro.val * m)}g
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-4">
                  Portion
                </span>
                <div className="flex items-center gap-6">
                  <button
                    type="button"
                    onClick={() => handleAdjust(idx, -0.25)}
                    className="text-[var(--color-nova-text-secondary)] hover:text-white p-2 rounded-full border border-[var(--color-nova-border)]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="tabular-nums font-medium text-lg w-14 text-center">
                    {m.toFixed(2)}x
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAdjust(idx, 0.25)}
                    className="text-[var(--color-nova-text-secondary)] hover:text-white p-2 rounded-full border border-[var(--color-nova-border)]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="fixed bottom-24 md:bottom-8 left-0 right-0 px-6 flex justify-center pointer-events-none z-40">
        <button
          onClick={handleAddAll}
          className="pointer-events-auto bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] px-12 py-4 rounded-full font-medium tracking-widest text-xs uppercase shadow-2xl hover:scale-105 transition-transform"
        >
          Add to my day
        </button>
      </div>
    </motion.div>
  );
}

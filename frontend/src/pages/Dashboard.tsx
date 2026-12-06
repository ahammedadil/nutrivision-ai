import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  type MealEntry,
  computeDayTotals,
  computeNovaScore,
  getLocalDateString,
  useStore,
} from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { Utensils, Plus, Camera } from 'lucide-react';
import MealEntryModal from '../components/MealEntryModal';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { activeUserId, profiles, meals } = useStore();
  const profile = activeUserId ? profiles[activeUserId] : null;
  const dailyGoal = profile?.dailyGoal || {
    calories: 2200,
    protein: 140,
    carbs: 250,
    fat: 70,
  };

  const todayKey = getLocalDateString();
  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const todayMeals = meals.filter(
    (m) => m.date === todayKey && (!activeUserId || m.userId === activeUserId)
  );
  const totals = computeDayTotals(todayMeals);
  const { score: novaScore, label: scoreText } = computeNovaScore(todayMeals, dailyGoal);

  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const calPercent = Math.min((totals.calories / Math.max(1, dailyGoal.calories)) * 100, 100);

  const getStrokeColor = (val: number, goal: number, isCalories = false) => {
    if (val === 0) return 'var(--color-nova-elevated)';
    const pct = val / Math.max(1, goal);
    if (isCalories && pct > 1.1) return 'var(--color-nova-red)';
    if (!isCalories && pct >= 0.9) return 'var(--color-nova-green)';
    if (isCalories && pct >= 0.85 && pct <= 1.1) return 'var(--color-nova-green)';
    if (pct > 0.4) return 'var(--color-nova-blue)';
    return 'var(--color-nova-yellow)';
  };

  const scoreColor =
    novaScore >= 70
      ? 'var(--color-nova-green)'
      : novaScore >= 50
        ? 'var(--color-nova-yellow)'
        : novaScore > 0
          ? 'var(--color-nova-blue)'
          : 'var(--color-nova-text-muted)';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="max-w-2xl mx-auto p-6 pt-12 md:pt-16 font-sans"
    >
      {/* Header */}
      <header className="mb-12 flex items-start justify-between gap-4">
        <div>
          <motion.h1
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-4xl md:text-[44px] font-medium leading-[1.1] mb-4"
          >
            {getGreeting()},
            <br />
            {profile?.name ? `${profile.name}.` : 'Welcome.'}
          </motion.h1>
          <p className="text-[var(--color-nova-text-secondary)]">{todayLabel}</p>
        </div>

        {!profile?.onboarded && (
          <button
            onClick={() => navigate('/scanner')}
            className="mt-2 px-4 py-2 rounded-full border border-[var(--color-nova-green)]/40 text-[var(--color-nova-green)] text-xs font-medium uppercase tracking-widest hover:bg-[var(--color-nova-green)]/10 transition-colors shrink-0"
          >
            Set Profile
          </button>
        )}
      </header>

      {/* NOVA SCORE Dial */}
      <section className="mb-16 flex flex-col items-center justify-center">
        <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-text-secondary)] mb-6 uppercase">
          NOVA Score
        </p>
        <div className="relative w-48 h-48 flex items-center justify-center mb-6">
          <svg className="absolute inset-0 w-full h-full -rotate-90">
            <circle
              cx="96"
              cy="96"
              r="88"
              fill="none"
              stroke="var(--color-nova-elevated)"
              strokeWidth="4"
            />
            <motion.circle
              cx="96"
              cy="96"
              r="88"
              fill="none"
              stroke={novaScore > 0 ? scoreColor : 'var(--color-nova-elevated)'}
              strokeWidth="4"
              strokeDasharray="553"
              initial={{ strokeDashoffset: 553 }}
              animate={{ strokeDashoffset: 553 - 553 * (novaScore / 100) }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              strokeLinecap="round"
            />
          </svg>
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center"
          >
            <span className="text-6xl font-medium tabular-nums tracking-tighter">
              {novaScore}
            </span>
          </motion.div>
        </div>
        <div className="flex items-center gap-4 w-full">
          <div className="h-[1px] flex-1 bg-[var(--color-nova-border)]" />
          <span
            className="text-xs font-medium tracking-widest uppercase"
            style={{ color: scoreColor }}
          >
            {scoreText}
          </span>
          <div className="h-[1px] flex-1 bg-[var(--color-nova-border)]" />
        </div>
      </section>

      {/* TODAY'S NUTRITION */}
      <section className="mb-16">
        <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-text-secondary)] mb-8 uppercase">
          Today&apos;s Nutrition
        </p>

        <div className="flex flex-col gap-8">
          {/* Calories */}
          <div>
            <div className="flex justify-between items-baseline mb-2">
              <div className="flex flex-col">
                <span className="text-4xl font-medium tabular-nums leading-none tracking-tight">
                  {totals.calories.toLocaleString()}
                </span>
                <span className="text-xs text-[var(--color-nova-text-secondary)] uppercase tracking-wider mt-1">
                  Calories
                </span>
              </div>
              <div className="text-right flex flex-col">
                <span className="text-xl text-[var(--color-nova-text-muted)] tabular-nums leading-none">
                  {dailyGoal.calories.toLocaleString()}
                </span>
                <span className="text-[10px] text-[var(--color-nova-text-muted)] uppercase tracking-wider mt-1">
                  Goal
                </span>
              </div>
            </div>
            <div className="w-full h-1 bg-[var(--color-nova-elevated)] rounded-full overflow-hidden mt-4">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${calPercent}%` }}
                transition={{ duration: 0.8 }}
                className="h-full rounded-full"
                style={{
                  backgroundColor: getStrokeColor(totals.calories, dailyGoal.calories, true),
                }}
              />
            </div>
          </div>

          <div className="h-[1px] w-full bg-[var(--color-nova-border)] my-2" />

          {/* Macros */}
          {[
            { label: 'Protein', val: totals.protein, goal: dailyGoal.protein },
            { label: 'Carbs', val: totals.carbs, goal: dailyGoal.carbs },
            { label: 'Fat', val: totals.fat, goal: dailyGoal.fat },
          ].map((macro) => {
            const pct = Math.min((macro.val / Math.max(1, macro.goal)) * 100, 100);
            return (
              <div key={macro.label}>
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm text-[var(--color-nova-text-secondary)] uppercase tracking-wider">
                    {macro.label}
                  </span>
                  <div className="text-right flex items-baseline gap-2">
                    <span className="text-2xl font-medium tabular-nums">{macro.val}g</span>
                    <span className="text-sm text-[var(--color-nova-text-muted)] tabular-nums w-12 text-right">
                      {macro.goal}g
                    </span>
                  </div>
                </div>
                <div className="w-full h-1 bg-[var(--color-nova-elevated)] rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, delay: 0.1 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: getStrokeColor(macro.val, macro.goal) }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TODAY'S FOOD */}
      <section className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-text-secondary)] uppercase">
            Today&apos;s Food
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="text-xs font-medium text-[var(--color-nova-text-secondary)] hover:text-white flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
            <button
              onClick={() => navigate('/scanner')}
              className="text-xs font-medium text-[var(--color-nova-green)] hover:opacity-80 flex items-center gap-1.5 transition-opacity"
            >
              <Camera className="w-3.5 h-3.5" /> Scan
            </button>
          </div>
        </div>

        {todayMeals.length === 0 ? (
          <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-8 text-center">
            <p className="text-[var(--color-nova-text-secondary)] text-sm mb-5">
              No meals logged today yet. Scan your plate to start tracking.
            </p>
            <button
              onClick={() => navigate('/scanner')}
              className="px-6 py-3 bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] rounded-full text-xs font-medium uppercase tracking-widest hover:opacity-90 transition-opacity"
            >
              Scan Food
            </button>
          </div>
        ) : (
          <div className="flex flex-col">
            {todayMeals.map((meal) => (
              <button
                key={meal.id}
                type="button"
                onClick={() => setEditingMeal(meal)}
                className="w-full text-left flex justify-between items-center py-4 border-b border-[var(--color-nova-border)] group hover:bg-[var(--color-nova-surface)]/40 px-2 -mx-2 rounded-xl transition-colors"
              >
                <div className="flex gap-4 items-center min-w-0">
                  {meal.image ? (
                    <img
                      src={meal.image}
                      alt={meal.name}
                      className="w-12 h-12 rounded-xl object-cover border border-[var(--color-nova-border)] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] flex items-center justify-center text-[var(--color-nova-text-muted)] shrink-0">
                      <Utensils className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-base font-medium text-[var(--color-nova-text)] truncate">
                      {meal.name}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[var(--color-nova-text-secondary)] mt-0.5">
                      <span className="text-[var(--color-nova-green)]">{meal.category}</span>
                      <span>•</span>
                      <span className="tabular-nums">{meal.protein}g protein</span>
                      <span>•</span>
                      <span className="tabular-nums text-[var(--color-nova-text-muted)]">
                        {meal.time}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-4">
                  <span className="tabular-nums font-medium text-[var(--color-nova-text)]">
                    {meal.calories}
                  </span>
                  <span className="block text-[10px] text-[var(--color-nova-text-muted)] uppercase">
                    kcal
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* MOBILE SCAN CTA */}
      <div className="md:hidden flex justify-center pb-8">
        <button
          onClick={() => navigate('/scanner')}
          className="text-xs font-medium tracking-widest text-[var(--color-nova-text)] hover:text-white transition-colors uppercase flex items-center gap-2"
        >
          [ + Scan Meal ]
        </button>
      </div>

      {/* Add / Edit Meal Modal */}
      {showAddModal && (
        <MealEntryModal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          defaultDate={todayKey}
        />
      )}
      {editingMeal && (
        <MealEntryModal
          isOpen={Boolean(editingMeal)}
          onClose={() => setEditingMeal(null)}
          meal={editingMeal}
        />
      )}
    </motion.div>
  );
}

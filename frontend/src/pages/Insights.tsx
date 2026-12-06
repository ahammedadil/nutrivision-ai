import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import {
  computeDayTotals,
  getLocalDateString,
  useStore,
} from '../store/useStore';

type RangeDays = 7 | 30 | 90;

export default function Insights() {
  const navigate = useNavigate();
  const { activeUserId, profiles, meals } = useStore();
  const [range, setRange] = useState<RangeDays>(7);

  const profile = activeUserId ? profiles[activeUserId] : null;
  const dailyGoal = profile?.dailyGoal || {
    calories: 2200,
    protein: 140,
    carbs: 250,
    fat: 70,
  };

  const userMeals = useMemo(
    () => meals.filter((m) => !activeUserId || m.userId === activeUserId),
    [meals, activeUserId]
  );

  const todayKey = getLocalDateString();
  const todayTotals = useMemo(
    () => computeDayTotals(userMeals.filter((m) => m.date === todayKey)),
    [userMeals, todayKey]
  );

  // Build day-by-day series for selected range (oldest -> newest)
  const series = useMemo(() => {
    const days: {
      dateStr: string;
      shortLabel: string;
      calories: number;
      protein: number;
      hasMeals: boolean;
    }[] = [];

    const byDate = new Map<string, typeof userMeals>();
    userMeals.forEach((m) => {
      const list = byDate.get(m.date) || [];
      list.push(m);
      byDate.set(m.date, list);
    });

    for (let i = range - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      const dayMeals = byDate.get(dateStr) || [];
      const totals = computeDayTotals(dayMeals);
      days.push({
        dateStr,
        shortLabel:
          range === 7
            ? d.toLocaleDateString('en-US', { weekday: 'short' })
            : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        calories: totals.calories,
        protein: totals.protein,
        hasMeals: dayMeals.length > 0,
      });
    }
    return days;
  }, [userMeals, range]);

  const trackedDays = useMemo(() => series.filter((d) => d.hasMeals), [series]);
  const avgCalories = useMemo(() => {
    if (trackedDays.length === 0) return 0;
    return Math.round(
      trackedDays.reduce((sum, d) => sum + d.calories, 0) / trackedDays.length
    );
  }, [trackedDays]);

  const avgProtein = useMemo(() => {
    if (trackedDays.length === 0) return 0;
    return Math.round(
      trackedDays.reduce((sum, d) => sum + d.protein, 0) / trackedDays.length
    );
  }, [trackedDays]);

  const consistencyPct = Math.round((trackedDays.length / range) * 100);
  const maxCal = Math.max(dailyGoal.calories, ...series.map((d) => d.calories), 1);
  const maxPro = Math.max(dailyGoal.protein, ...series.map((d) => d.protein), 1);

  if (userMeals.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="max-w-2xl mx-auto p-6 pt-12 min-h-[70vh] flex flex-col justify-center font-sans"
      >
        <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-text-secondary)] uppercase mb-2">
          Insights
        </p>
        <h1 className="text-3xl font-medium tracking-tight mb-8">
          Your nutrition, over time.
        </h1>
        <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-10 text-center">
          <p className="text-[var(--color-nova-text-secondary)] text-sm mb-6">
            No food history recorded yet. Scan your first meal to unlock daily, weekly, and monthly nutrition insights.
          </p>
          <button
            onClick={() => navigate('/scanner')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] rounded-full text-xs font-medium uppercase tracking-widest hover:opacity-90 transition-opacity"
          >
            <Camera className="w-4 h-4" /> Scan First Meal
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="max-w-2xl mx-auto p-6 pt-10 pb-28 font-sans"
    >
      <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-text-secondary)] uppercase mb-2">
        Insights
      </p>
      <h1 className="text-3xl font-medium tracking-tight mb-8">
        Your nutrition, over time.
      </h1>

      {/* Range Selector */}
      <div className="flex gap-2 mb-10">
        {([
          { days: 7 as RangeDays, label: '7 Days' },
          { days: 30 as RangeDays, label: '30 Days' },
          { days: 90 as RangeDays, label: '90 Days' },
        ]).map((opt) => (
          <button
            key={opt.days}
            onClick={() => setRange(opt.days)}
            className={`px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider border transition-colors ${
              range === opt.days
                ? 'bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] border-[var(--color-nova-text)]'
                : 'bg-[var(--color-nova-surface)] text-[var(--color-nova-text-secondary)] border-[var(--color-nova-border)] hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Daily Insights */}
      <section className="mb-10 bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-6">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--color-nova-text-muted)] mb-4">
          Daily Insights (Today)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <span className="text-2xl font-medium tabular-nums">
              {todayTotals.calories.toLocaleString()}
            </span>
            <span className="block text-[11px] text-[var(--color-nova-text-secondary)] mt-0.5">
              / {dailyGoal.calories} kcal
            </span>
          </div>
          <div>
            <span className="text-2xl font-medium tabular-nums text-[var(--color-nova-green)]">
              {todayTotals.protein}g
            </span>
            <span className="block text-[11px] text-[var(--color-nova-text-secondary)] mt-0.5">
              / {dailyGoal.protein}g protein
            </span>
          </div>
          <div>
            <span className="text-2xl font-medium tabular-nums">{todayTotals.carbs}g</span>
            <span className="block text-[11px] text-[var(--color-nova-text-secondary)] mt-0.5">
              / {dailyGoal.carbs}g carbs
            </span>
          </div>
          <div>
            <span className="text-2xl font-medium tabular-nums">{todayTotals.fat}g</span>
            <span className="block text-[11px] text-[var(--color-nova-text-secondary)] mt-0.5">
              / {dailyGoal.fat}g fat
            </span>
          </div>
        </div>
      </section>

      {/* Summary Metrics for Selected Range */}
      <section className="grid grid-cols-3 gap-3 mb-10">
        <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-4">
          <span className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)] block mb-1">
            Avg Calories
          </span>
          <span className="text-2xl font-medium tabular-nums">
            {avgCalories.toLocaleString()}
          </span>
          <span className="block text-[11px] text-[var(--color-nova-text-secondary)]">
            kcal / tracked day
          </span>
        </div>

        <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-4">
          <span className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)] block mb-1">
            Avg Protein
          </span>
          <span className="text-2xl font-medium tabular-nums text-[var(--color-nova-green)]">
            {avgProtein}g
          </span>
          <span className="block text-[11px] text-[var(--color-nova-text-secondary)]">
            of {dailyGoal.protein}g goal
          </span>
        </div>

        <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-4">
          <span className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)] block mb-1">
            Consistency
          </span>
          <span className="text-2xl font-medium tabular-nums">{consistencyPct}%</span>
          <span className="block text-[11px] text-[var(--color-nova-text-secondary)]">
            {trackedDays.length} of {range} days
          </span>
        </div>
      </section>

      {/* Daily Calories Chart */}
      <section className="mb-10 bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <span className="text-xs uppercase tracking-[0.2em] text-[var(--color-nova-text-secondary)]">
            Calories ({range}D)
          </span>
          <span className="text-xs text-[var(--color-nova-text-muted)] tabular-nums">
            Goal: {dailyGoal.calories} kcal
          </span>
        </div>

        <div className="h-40 flex items-end gap-1">
          {series.map((d) => {
            const heightPct = d.calories > 0 ? Math.max(6, (d.calories / maxCal) * 100) : 2;
            const onTarget =
              d.calories >= dailyGoal.calories * 0.8 && d.calories <= dailyGoal.calories * 1.1;
            return (
              <div
                key={d.dateStr}
                className="flex-1 flex flex-col items-center justify-end h-full group relative"
                title={`${d.dateStr}: ${d.calories} kcal`}
              >
                <div
                  className="w-full rounded-t transition-all duration-300"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: !d.hasMeals
                      ? 'var(--color-nova-elevated)'
                      : onTarget
                        ? 'var(--color-nova-green)'
                        : 'var(--color-nova-blue)',
                  }}
                />
              </div>
            );
          })}
        </div>

        {range === 7 && (
          <div className="flex justify-between mt-3">
            {series.map((d) => (
              <span
                key={d.dateStr}
                className="flex-1 text-center text-[10px] text-[var(--color-nova-text-muted)]"
              >
                {d.shortLabel}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Daily Protein Chart */}
      <section className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <span className="text-xs uppercase tracking-[0.2em] text-[var(--color-nova-text-secondary)]">
            Protein ({range}D)
          </span>
          <span className="text-xs text-[var(--color-nova-text-muted)] tabular-nums">
            Goal: {dailyGoal.protein}g
          </span>
        </div>

        <div className="h-40 flex items-end gap-1">
          {series.map((d) => {
            const heightPct = d.protein > 0 ? Math.max(6, (d.protein / maxPro) * 100) : 2;
            const hitProtein = d.protein >= dailyGoal.protein * 0.9;
            return (
              <div
                key={d.dateStr}
                className="flex-1 flex flex-col items-center justify-end h-full"
                title={`${d.dateStr}: ${d.protein}g protein`}
              >
                <div
                  className="w-full rounded-t transition-all duration-300"
                  style={{
                    height: `${heightPct}%`,
                    backgroundColor: !d.hasMeals
                      ? 'var(--color-nova-elevated)'
                      : hitProtein
                        ? 'var(--color-nova-green)'
                        : 'var(--color-nova-yellow)',
                  }}
                />
              </div>
            );
          })}
        </div>

        {range === 7 && (
          <div className="flex justify-between mt-3">
            {series.map((d) => (
              <span
                key={d.dateStr}
                className="flex-1 text-center text-[10px] text-[var(--color-nova-text-muted)]"
              >
                {d.shortLabel}
              </span>
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Camera,
  Utensils,
  Calendar as CalendarIcon,
} from 'lucide-react';
import {
  type MealCategory,
  type MealEntry,
  computeDayTotals,
  getLocalDateString,
  useStore,
} from '../store/useStore';
import MealEntryModal from '../components/MealEntryModal';

const CATEGORIES: MealCategory[] = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function MealsList() {
  const navigate = useNavigate();
  const { activeUserId, meals, selectedDate, setSelectedDate } = useStore();

  const todayKey = getLocalDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayKey = getLocalDateString(yesterdayDate);

  const initialMonth = useMemo(() => {
    const [y, m] = selectedDate.split('-').map(Number);
    return new Date(y, (m || 1) - 1, 1);
  }, [selectedDate]);

  const [viewMonth, setViewMonth] = useState<Date>(initialMonth);
  const [showCalendar, setShowCalendar] = useState(true);
  const [addingCategory, setAddingCategory] = useState<MealCategory | null>(null);
  const [editingMeal, setEditingMeal] = useState<MealEntry | null>(null);

  const userMeals = useMemo(
    () => meals.filter((m) => !activeUserId || m.userId === activeUserId),
    [meals, activeUserId]
  );

  // Dates that have at least one meal recorded
  const datesWithMeals = useMemo(() => {
    const set = new Set<string>();
    userMeals.forEach((m) => set.add(m.date));
    return set;
  }, [userMeals]);

  const dayMeals = useMemo(
    () => userMeals.filter((m) => m.date === selectedDate),
    [userMeals, selectedDate]
  );
  const dayTotals = useMemo(() => computeDayTotals(dayMeals), [dayMeals]);

  // Build calendar grid for viewMonth
  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { dateStr: string; dayNum: number }[] = [];
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ dateStr: '', dayNum: 0 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateStr, dayNum: d });
    }
    return cells;
  }, [viewMonth]);

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    const [y, m] = dateStr.split('-').map(Number);
    setViewMonth(new Date(y, m - 1, 1));
  };

  const changeMonth = (delta: number) => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const selectedDateFormatted = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDate]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="max-w-2xl mx-auto p-6 pt-10 pb-28 font-sans"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-text-secondary)] uppercase mb-1">
            Food Diary
          </p>
          <h1 className="text-3xl font-medium tracking-tight">Meals</h1>
        </div>
        <button
          onClick={() => setShowCalendar((s) => !s)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] text-xs text-[var(--color-nova-text-secondary)] hover:text-white transition-colors"
        >
          <CalendarIcon className="w-3.5 h-3.5 text-[var(--color-nova-green)]" />
          {showCalendar ? 'Hide Calendar' : 'Calendar'}
        </button>
      </div>

      {/* Quick Date Pills */}
      <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
        <button
          onClick={() => handleSelectDate(todayKey)}
          className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors shrink-0 ${
            selectedDate === todayKey
              ? 'bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] border-[var(--color-nova-text)]'
              : 'bg-[var(--color-nova-surface)] text-[var(--color-nova-text-secondary)] border-[var(--color-nova-border)] hover:text-white'
          }`}
        >
          Today
        </button>
        <button
          onClick={() => handleSelectDate(yesterdayKey)}
          className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors shrink-0 ${
            selectedDate === yesterdayKey
              ? 'bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] border-[var(--color-nova-text)]'
              : 'bg-[var(--color-nova-surface)] text-[var(--color-nova-text-secondary)] border-[var(--color-nova-border)] hover:text-white'
          }`}
        >
          Yesterday
        </button>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => e.target.value && handleSelectDate(e.target.value)}
          className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-full px-3 py-1 text-xs text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
        />
      </div>

      {/* Food Calendar */}
      {showCalendar && (
        <div className="mb-8 bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => changeMonth(-1)}
              className="p-1.5 rounded-full hover:bg-[var(--color-nova-elevated)] text-[var(--color-nova-text-secondary)] hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium tracking-wide">
              {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
            <button
              onClick={() => changeMonth(1)}
              className="p-1.5 rounded-full hover:bg-[var(--color-nova-elevated)] text-[var(--color-nova-text-secondary)] hover:text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {WEEKDAYS.map((w) => (
              <span
                key={w}
                className="text-[10px] uppercase tracking-wider text-[var(--color-nova-text-muted)]"
              >
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell.dateStr) {
                return <div key={`empty-${idx}`} className="h-10" />;
              }
              const isSelected = cell.dateStr === selectedDate;
              const isToday = cell.dateStr === todayKey;
              const isFuture = cell.dateStr > todayKey;
              const hasMeals = datesWithMeals.has(cell.dateStr);

              return (
                <button
                  key={cell.dateStr}
                  onClick={() => handleSelectDate(cell.dateStr)}
                  className={`h-10 rounded-xl flex flex-col items-center justify-center relative transition-colors ${
                    isSelected
                      ? 'bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] font-semibold'
                      : isToday
                        ? 'border border-[var(--color-nova-green)]/50 text-white hover:bg-[var(--color-nova-elevated)]'
                        : isFuture
                          ? 'text-[var(--color-nova-text-muted)]/60 hover:bg-[var(--color-nova-elevated)]/40'
                          : 'text-[var(--color-nova-text-secondary)] hover:bg-[var(--color-nova-elevated)] hover:text-white'
                  }`}
                >
                  <span className="text-xs tabular-nums">{cell.dayNum}</span>
                  {hasMeals && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        isSelected ? 'bg-[#080A0A]' : 'bg-[var(--color-nova-green)]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Date Summary */}
      <div className="mb-8 bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <p className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)]">
              Selected Date
            </p>
            <h2 className="text-base font-medium">{selectedDateFormatted}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAddingCategory('Breakfast')}
              className="px-3.5 py-2 rounded-full border border-[var(--color-nova-border)] text-xs font-medium text-[var(--color-nova-text)] hover:bg-[var(--color-nova-elevated)] flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Manual
            </button>
            <button
              onClick={() => navigate('/scanner')}
              className="px-4 py-2 rounded-full bg-[var(--color-nova-green)] text-[#080A0A] text-xs font-semibold flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <Camera className="w-3.5 h-3.5" /> Scan Food
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 pt-3 border-t border-[var(--color-nova-border)]">
          <div>
            <span className="text-xl font-medium tabular-nums">
              {dayTotals.calories.toLocaleString()}
            </span>
            <span className="block text-[10px] uppercase tracking-wider text-[var(--color-nova-text-muted)]">
              Calories
            </span>
          </div>
          <div>
            <span className="text-xl font-medium tabular-nums text-[var(--color-nova-green)]">
              {dayTotals.protein}g
            </span>
            <span className="block text-[10px] uppercase tracking-wider text-[var(--color-nova-text-muted)]">
              Protein
            </span>
          </div>
          <div>
            <span className="text-xl font-medium tabular-nums">{dayTotals.carbs}g</span>
            <span className="block text-[10px] uppercase tracking-wider text-[var(--color-nova-text-muted)]">
              Carbs
            </span>
          </div>
          <div>
            <span className="text-xl font-medium tabular-nums">{dayTotals.fat}g</span>
            <span className="block text-[10px] uppercase tracking-wider text-[var(--color-nova-text-muted)]">
              Fat
            </span>
          </div>
        </div>
      </div>

      {/* Categorized Meals */}
      <div className="space-y-6">
        {CATEGORIES.map((category) => {
          const items = dayMeals.filter((m) => m.category === category);
          const catCalories = items.reduce((sum, item) => sum + item.calories, 0);

          return (
            <section key={category}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-nova-text-secondary)]">
                    {category}
                  </h3>
                  {items.length > 0 && (
                    <span className="text-xs tabular-nums text-[var(--color-nova-text-muted)]">
                      {catCalories} kcal
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setAddingCategory(category)}
                  className="text-xs text-[var(--color-nova-green)] hover:opacity-80 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              {items.length === 0 ? (
                <div className="py-4 px-4 rounded-xl border border-dashed border-[var(--color-nova-border)] text-xs text-[var(--color-nova-text-muted)]">
                  No {category.toLowerCase()} recorded.
                </div>
              ) : (
                <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl divide-y divide-[var(--color-nova-border)]">
                  {items.map((meal) => (
                    <button
                      key={meal.id}
                      type="button"
                      onClick={() => setEditingMeal(meal)}
                      className="w-full text-left flex items-center justify-between p-4 hover:bg-[var(--color-nova-elevated)]/60 transition-colors first:rounded-t-2xl last:rounded-b-2xl"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {meal.image ? (
                          <img
                            src={meal.image}
                            alt={meal.name}
                            className="w-11 h-11 rounded-xl object-cover border border-[var(--color-nova-border)] shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] flex items-center justify-center text-[var(--color-nova-text-muted)] shrink-0">
                            <Utensils className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[var(--color-nova-text)] truncate">
                            {meal.name}
                          </div>
                          <div className="text-xs text-[var(--color-nova-text-secondary)] mt-0.5 tabular-nums">
                            {meal.servingSize} • P {meal.protein}g • C {meal.carbs}g • F {meal.fat}g
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <span className="text-sm font-medium tabular-nums">{meal.calories}</span>
                        <span className="block text-[10px] text-[var(--color-nova-text-muted)] uppercase">
                          kcal
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {addingCategory && (
        <MealEntryModal
          isOpen={Boolean(addingCategory)}
          onClose={() => setAddingCategory(null)}
          defaultDate={selectedDate}
          defaultCategory={addingCategory}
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

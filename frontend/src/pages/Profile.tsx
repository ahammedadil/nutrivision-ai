import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, UserPlus } from 'lucide-react';
import { type UserProfile, useStore } from '../store/useStore';
import OnboardingPrompt from '../components/OnboardingPrompt';

export default function Profile() {
  const {
    activeUserId,
    profiles,
    meals,
    createOrUpdateProfile,
    updateDailyGoal,
    switchUser,
  } = useStore();

  const profile = activeUserId ? profiles[activeUserId] : null;
  const allProfiles = Object.values(profiles);

  const [name, setName] = useState(profile?.name || '');
  const [age, setAge] = useState(profile ? String(profile.age) : '');
  const [gender, setGender] = useState<UserProfile['gender']>(profile?.gender || 'Male');

  const [calories, setCalories] = useState(String(profile?.dailyGoal.calories || 2200));
  const [protein, setProtein] = useState(String(profile?.dailyGoal.protein || 140));
  const [carbs, setCarbs] = useState(String(profile?.dailyGoal.carbs || 250));
  const [fat, setFat] = useState(String(profile?.dailyGoal.fat || 70));

  const [saved, setSaved] = useState(false);
  const [creatingNewUser, setCreatingNewUser] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setAge(String(profile.age));
      setGender(profile.gender);
      setCalories(String(profile.dailyGoal.calories));
      setProtein(String(profile.dailyGoal.protein));
      setCarbs(String(profile.dailyGoal.carbs));
      setFat(String(profile.dailyGoal.fat));
    }
  }, [profile]);

  if (!profile || creatingNewUser) {
    return (
      <div className="max-w-2xl mx-auto p-6 pt-12 pb-28 min-h-screen flex flex-col justify-center font-sans">
        {creatingNewUser && (
          <button
            onClick={() => setCreatingNewUser(false)}
            className="self-start mb-6 text-xs uppercase tracking-widest text-[var(--color-nova-text-secondary)] hover:text-white"
          >
            ← Back to Profile
          </button>
        )}
        <OnboardingPrompt onComplete={() => setCreatingNewUser(false)} />
      </div>
    );
  }

  const userMeals = meals.filter((m) => m.userId === profile.id);
  const uniqueDays = new Set(userMeals.map((m) => m.date)).size;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = Math.max(10, Math.min(120, parseInt(age, 10) || profile.age));
    const goal = {
      calories: Math.max(500, parseInt(calories, 10) || 2200),
      protein: Math.max(20, parseInt(protein, 10) || 140),
      carbs: Math.max(20, parseInt(carbs, 10) || 250),
      fat: Math.max(10, parseInt(fat, 10) || 70),
    };

    createOrUpdateProfile({
      name: name.trim() || profile.name,
      age: parsedAge,
      gender,
      dailyGoal: goal,
    });
    updateDailyGoal(goal);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="max-w-2xl mx-auto p-6 pt-10 pb-28 font-sans"
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-text-secondary)] uppercase mb-1">
            Profile
          </p>
          <h1 className="text-3xl font-medium tracking-tight">You</h1>
        </div>
        <button
          onClick={() => setCreatingNewUser(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--color-nova-border)] bg-[var(--color-nova-surface)] text-xs text-[var(--color-nova-text-secondary)] hover:text-white transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" /> New Profile
        </button>
      </div>

      {/* Profile Summary Stats */}
      <div className="grid grid-cols-2 gap-3 mb-8">
        <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-4">
          <span className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)] block mb-1">
            Meals Logged
          </span>
          <span className="text-2xl font-medium tabular-nums">{userMeals.length}</span>
        </div>
        <div className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-4">
          <span className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)] block mb-1">
            Days Tracked
          </span>
          <span className="text-2xl font-medium tabular-nums text-[var(--color-nova-green)]">
            {uniqueDays}
          </span>
        </div>
      </div>

      {/* Switch User if multiple profiles exist */}
      {allProfiles.length > 1 && (
        <div className="mb-8">
          <p className="text-[10px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-2">
            Switch Profile
          </p>
          <div className="flex flex-wrap gap-2">
            {allProfiles.map((p) => (
              <button
                key={p.id}
                onClick={() => switchUser(p.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  p.id === profile.id
                    ? 'bg-[var(--color-nova-green)] text-[#080A0A] border-[var(--color-nova-green)]'
                    : 'bg-[var(--color-nova-surface)] text-[var(--color-nova-text-secondary)] border-[var(--color-nova-border)] hover:text-white'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Edit Profile & Goals Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <section className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-6 space-y-4">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-nova-text-secondary)]">
            Personal Details
          </h2>

          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-1.5">
              Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-2.5 text-sm text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-1.5">
                Age
              </label>
              <input
                type="number"
                min={10}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-1.5">
                Gender
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as UserProfile['gender'])}
                className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-3 py-2.5 text-sm text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>
        </section>

        <section className="bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-6 space-y-4">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-nova-text-secondary)]">
            Daily Nutrition Goals
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-1.5">
                Calories (kcal)
              </label>
              <input
                type="number"
                min={500}
                required
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-1.5">
                Protein (g)
              </label>
              <input
                type="number"
                min={20}
                required
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-1.5">
                Carbs (g)
              </label>
              <input
                type="number"
                min={20}
                required
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-muted)] mb-1.5">
                Fat (g)
              </label>
              <input
                type="number"
                min={10}
                required
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-2.5 text-sm tabular-nums text-[var(--color-nova-text)] focus:outline-none focus:border-[var(--color-nova-green)]"
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          className="w-full py-3.5 bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] rounded-full font-medium text-xs uppercase tracking-widest hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
        >
          {saved ? (
            <>
              <Check className="w-4 h-4 text-[var(--color-nova-green-dark)]" /> Saved
            </>
          ) : (
            'Save Profile'
          )}
        </button>
      </form>
    </motion.div>
  );
}

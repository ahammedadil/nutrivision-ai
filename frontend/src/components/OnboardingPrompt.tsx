import { useState } from 'react';
import { motion } from 'framer-motion';
import { type UserProfile, useStore } from '../store/useStore';

interface OnboardingPromptProps {
  onComplete?: () => void;
}

export default function OnboardingPrompt({ onComplete }: OnboardingPromptProps) {
  const { createOrUpdateProfile } = useStore();
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<UserProfile['gender']>('Male');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = parseInt(age, 10);
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (isNaN(parsedAge) || parsedAge < 10 || parsedAge > 120) {
      setError('Please enter a valid age.');
      return;
    }

    createOrUpdateProfile({
      name: name.trim(),
      age: parsedAge,
      gender,
    });
    onComplete?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto bg-[var(--color-nova-surface)] border border-[var(--color-nova-border)] rounded-2xl p-8"
    >
      <p className="text-[11px] font-medium tracking-[0.2em] text-[var(--color-nova-green)] uppercase mb-3">
        Personalize NOVA
      </p>
      <h2 className="text-2xl font-medium tracking-tight mb-2">
        Create your profile
      </h2>
      <p className="text-sm text-[var(--color-nova-text-secondary)] mb-8">
        Set up your details once to track your daily nutrition and continue to the food scanner.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-2">
            Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="e.g. Ahammed"
            className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-3 text-sm text-[var(--color-nova-text)] placeholder-[var(--color-nova-text-muted)] focus:outline-none focus:border-[var(--color-nova-green)] transition-colors"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-2">
            Age
          </label>
          <input
            type="number"
            min={10}
            max={120}
            value={age}
            onChange={(e) => {
              setAge(e.target.value);
              setError('');
            }}
            placeholder="e.g. 24"
            className="w-full bg-[var(--color-nova-bg)] border border-[var(--color-nova-border)] rounded-xl px-4 py-3 text-sm tabular-nums text-[var(--color-nova-text)] placeholder-[var(--color-nova-text-muted)] focus:outline-none focus:border-[var(--color-nova-green)] transition-colors"
            required
          />
        </div>

        <div>
          <label className="block text-[11px] uppercase tracking-widest text-[var(--color-nova-text-secondary)] mb-2">
            Gender
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['Male', 'Female', 'Other', 'Prefer not to say'] as UserProfile['gender'][]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors ${
                  gender === g
                    ? 'bg-[var(--color-nova-text)] text-[var(--color-nova-bg)] border-[var(--color-nova-text)]'
                    : 'bg-[var(--color-nova-bg)] text-[var(--color-nova-text-secondary)] border-[var(--color-nova-border)] hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-xs text-[var(--color-nova-red)]">{error}</p>
        )}

        <button
          type="submit"
          className="w-full mt-2 py-3.5 bg-[var(--color-nova-green)] text-[#080A0A] rounded-full font-semibold text-xs uppercase tracking-widest hover:opacity-90 transition-opacity"
        >
          Continue to Scanner
        </button>
      </form>
    </motion.div>
  );
}

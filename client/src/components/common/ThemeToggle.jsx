import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle = ({ className = '' }) => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.08] bg-[#F2F2F7] dark:bg-[#1B1C21] text-zinc-700 dark:text-zinc-300 hover:bg-[#E5E5EA] dark:hover:bg-[#25272E] hover:text-zinc-900 dark:hover:text-white transition ${className}`}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-zinc-700" />}
    </button>
  );
};

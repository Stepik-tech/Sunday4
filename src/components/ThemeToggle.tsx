import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme, type Theme } from '@/hooks/useTheme';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const themeIcons = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

const themeLabels = {
  light: 'Светлая',
  dark: 'Темная',
  system: 'Системная',
};

export default function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const Icon = themeIcons[theme];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="relative w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300"
          style={{
            background: resolvedTheme === 'dark' 
              ? 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4c1d95 100%)'
              : 'linear-gradient(135deg, #fef3c7 0%, #fde68a 50%, #fcd34d 100%)',
            boxShadow: resolvedTheme === 'dark'
              ? '0 4px 20px rgba(124, 58, 237, 0.4), inset 0 1px 0 rgba(255,255,255,0.1)'
              : '0 4px 20px rgba(251, 191, 36, 0.4), inset 0 1px 0 rgba(255,255,255,0.5)',
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={theme}
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Icon 
                className={`w-5 h-5 ${resolvedTheme === 'dark' ? 'text-amber-300' : 'text-amber-700'}`} 
              />
            </motion.div>
          </AnimatePresence>
          
          {/* Glow effect */}
          <div 
            className="absolute inset-0 rounded-xl opacity-0 hover:opacity-100 transition-opacity duration-300"
            style={{
              background: resolvedTheme === 'dark'
                ? 'radial-gradient(circle at center, rgba(124, 58, 237, 0.3) 0%, transparent 70%)'
                : 'radial-gradient(circle at center, rgba(251, 191, 36, 0.3) 0%, transparent 70%)',
            }}
          />
        </motion.button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent 
        align="end" 
        className="w-40 p-1.5 rounded-xl border-0 shadow-2xl"
        style={{
          background: resolvedTheme === 'dark'
            ? 'linear-gradient(145deg, #1e293b 0%, #0f172a 100%)'
            : 'linear-gradient(145deg, #ffffff 0%, #f8fafc 100%)',
          boxShadow: resolvedTheme === 'dark'
            ? '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255,255,255,0.05)'
            : '0 25px 50px -12px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0,0,0,0.05)',
        }}
      >
        {(['light', 'dark', 'system'] as Theme[]).map((t) => {
          const ThemeIcon = themeIcons[t];
          const isActive = theme === t;
          
          return (
            <DropdownMenuItem
              key={t}
              onClick={() => setTheme(t)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200 ${
                isActive 
                  ? resolvedTheme === 'dark'
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'bg-violet-100 text-violet-700'
                  : resolvedTheme === 'dark'
                    ? 'text-slate-300 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ThemeIcon className={`w-4 h-4 ${isActive ? 'text-violet-500' : ''}`} />
              <span className="text-sm font-medium">{themeLabels[t]}</span>
              {isActive && (
                <motion.div
                  layoutId="activeTheme"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-500"
                />
              )}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

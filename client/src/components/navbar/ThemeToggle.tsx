/**
 * Light and dark mode switch: a sun while light is active, a moon while dark is.
 */
import IconButton from '@mui/material/IconButton';
import { applyTheme, useTheme } from '../../utils/theme';
import { navFocusRingSx } from '../../utils/focusRing';
import { MoonIcon, SunIcon } from '../shared/icons';

const ThemeToggle = () => {
  const theme = useTheme();
  const isDark = theme === 'dark';
  const label = `Switch to ${isDark ? 'light' : 'dark'} mode`;

  return (
    <IconButton
      aria-label={label}
      aria-pressed={isDark}
      title={label}
      onClick={() => applyTheme(isDark ? 'light' : 'dark')}
      disableRipple
      sx={{
        width: 44,
        height: 44,
        borderRadius: 'var(--yr-radius-control)',
        color: 'var(--yr-muted)',
        transition: 'color var(--yr-motion-fast) ease, background-color var(--yr-motion-fast) ease',
        '&:hover': { color: 'var(--yr-blue)', backgroundColor: 'var(--yr-blue-soft)' },
        ...navFocusRingSx,
      }}
    >
      {isDark ? <MoonIcon size={18} /> : <SunIcon size={18} />}
    </IconButton>
  );
};

export default ThemeToggle;

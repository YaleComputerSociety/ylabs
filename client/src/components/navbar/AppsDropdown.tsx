/**
 * The y/cs application launcher: a nine-dot button that opens a three-column grid of
 * y/cs products. Mirrors the reference launcher in YaleComputerSociety/Yalies
 * (`AppsDropdown.tsx`); the Yalemoji tile goes through `YalemojiLink` so it carries the
 * active theme and refreshes the avatar on return.
 */
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import useMediaQuery from '@mui/material/useMediaQuery';
import { navFocusRingSx } from '../../utils/focusRing';
import { YALEMOJI_HOME_URL } from '../../utils/yalemojiLinks';
import { AppsGridIcon } from '../shared/icons';
import YalemojiLink from './YalemojiLink';

const MENU_ANIMATION_MS = 180;

export interface YcsApp {
  name: string;
  href: string;
  image: string;
  imageSize?: 'large' | 'xlarge';
  imageShift?: 'up' | 'upMore';
  roundedImage?: boolean;
}

export const YCS_APPS: readonly YcsApp[] = [
  { name: 'CourseTable', href: 'https://coursetable.com', image: '/apps-panel/coursetable.svg' },
  { name: 'Yalies', href: 'https://yalies.io', image: '/apps-panel/yalies.png' },
  {
    name: 'YaleMeals',
    href: 'https://apps.apple.com/us/app/yalemeals/id6755962674',
    image: '/apps-panel/yale-menus.png',
    imageShift: 'upMore',
    imageSize: 'xlarge',
  },
  {
    name: 'ymeets',
    href: 'https://ymeets.com',
    image: '/apps-panel/ymeetslogo.png',
    roundedImage: true,
  },
  {
    name: 'Yalemoji',
    href: YALEMOJI_HOME_URL,
    image: '/apps-panel/yalemoji-waffle.png',
    imageSize: 'large',
    roundedImage: true,
  },
  { name: 'y/labs', href: 'https://yalelabs.io', image: '/apps-panel/ylabs.png', imageShift: 'up' },
  {
    name: 'YaleIMs',
    href: 'https://yaleims.com',
    image: '/apps-panel/yaleims.png',
    imageShift: 'up',
  },
  { name: 'YaleClubs', href: 'https://yaleclubs.io', image: '/apps-panel/yclubs.svg' },
];

const bareHostname = (hostname: string) => hostname.replace(/^www\./, '');

const imageSx = (app: YcsApp) => {
  const size = app.imageSize === 'xlarge' ? 52 : app.imageSize === 'large' ? 40 : 34;
  const shift = app.imageShift === 'upMore' ? -5 : app.imageShift === 'up' ? -2 : 0;
  return {
    width: `${size}px`,
    height: `${size}px`,
    maxWidth: 'none',
    objectFit: 'contain' as const,
    transform: shift ? `translateY(${shift}px)` : undefined,
    borderRadius: app.roundedImage ? '8px' : undefined,
  };
};

const tileSx = {
  minWidth: 0,
  minHeight: '44px',
  padding: '9px 2px',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '9px',
  borderRadius: 'var(--yr-radius-card)',
  color: 'var(--yr-ink)',
  fontSize: '12px',
  textAlign: 'center',
  textDecoration: 'none',
  transition: 'background-color var(--yr-motion-fast) ease',
  '&:hover': { backgroundColor: 'var(--yr-blue-soft)' },
  ...navFocusRingSx,
} as const;

const AppsDropdown = () => {
  const location = useLocation();
  // The launcher belongs to the page it was opened on, so navigating closes it.
  const [opened, setOpened] = useState<{ anchor: HTMLElement; pathname: string } | null>(null);
  const anchorEl = opened?.pathname === location.pathname ? opened.anchor : null;
  const open = Boolean(anchorEl);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isMobile = useMediaQuery('(max-width:640px)');

  const close = () => setOpened(null);

  return (
    <>
      <IconButton
        aria-label="Yale apps"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? 'ycs-apps-menu' : undefined}
        onClick={(event) =>
          setOpened(open ? null : { anchor: event.currentTarget, pathname: location.pathname })
        }
        disableRipple
        sx={{
          width: 44,
          height: 44,
          borderRadius: 'var(--yr-radius-control)',
          color: 'var(--yr-muted)',
          transition:
            'color var(--yr-motion-fast) ease, background-color var(--yr-motion-fast) ease',
          '&:hover, &[aria-expanded="true"]': {
            color: 'var(--yr-ink)',
            backgroundColor: 'var(--yr-blue-soft)',
          },
          ...navFocusRingSx,
        }}
      >
        <AppsGridIcon size={20} />
      </IconButton>
      <Popover
        id="ycs-apps-menu"
        open={open}
        anchorEl={anchorEl}
        onClose={close}
        disableScrollLock
        transitionDuration={prefersReducedMotion ? 0 : MENU_ANIMATION_MS}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
        marginThreshold={8}
        slotProps={{
          paper: {
            'aria-label': 'Yale apps',
            sx: {
              mt: 1,
              width: isMobile ? 'calc(100vw - 16px)' : '270px',
              maxWidth: 'calc(100vw - 16px)',
              overflow: 'hidden',
              border: '1px solid var(--yr-line)',
              borderRadius: '16px',
              boxShadow: 'var(--yr-shadow-overlay)',
            },
          },
        }}
      >
        <Box
          component="nav"
          aria-label="y/cs apps"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '2px',
            padding: '14px 9px 10px',
          }}
        >
          {YCS_APPS.map((app) => {
            const icon = (
              <>
                <Box
                  component="span"
                  aria-hidden="true"
                  sx={{ width: 46, height: 46, display: 'grid', placeItems: 'center' }}
                >
                  <Box component="img" src={app.image} alt="" sx={imageSx(app)} />
                </Box>
                <span>{app.name}</span>
              </>
            );
            if (app.name === 'Yalemoji') {
              return (
                <Box
                  key={app.name}
                  component={YalemojiLink}
                  href={app.href}
                  onClick={close}
                  sx={tileSx}
                >
                  {icon}
                </Box>
              );
            }
            return (
              <Box
                key={app.name}
                component="a"
                href={app.href}
                target="_blank"
                rel="noopener noreferrer"
                sx={tileSx}
                onClick={(event: React.MouseEvent<HTMLAnchorElement>) => {
                  close();
                  const target = new URL(app.href);
                  // The tile for the product you are already on goes home in this tab.
                  if (bareHostname(window.location.hostname) === bareHostname(target.hostname)) {
                    event.preventDefault();
                    window.location.assign(target.origin);
                  }
                }}
              >
                {icon}
              </Box>
            );
          })}
        </Box>
        <Box
          component="p"
          sx={{
            m: 0,
            padding: '11px 16px 13px',
            color: 'var(--yr-muted)',
            backgroundColor: 'var(--yr-panel-muted)',
            fontSize: '12px',
            fontWeight: 500,
            textAlign: 'center',
            '& a': {
              color: 'var(--yr-blue)',
              fontWeight: 700,
              textDecoration: 'underline',
              textUnderlineOffset: '2px',
            },
          }}
        >
          y/labs is a{' '}
          <a href="https://yalecomputersociety.org" target="_blank" rel="noopener noreferrer">
            y/cs
          </a>{' '}
          product
        </Box>
      </Popover>
    </>
  );
};

export default AppsDropdown;

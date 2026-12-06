/**
 * The signed-in student's profile button: their Yalemoji when they have one, initials
 * otherwise, and a menu that opens on a larger Yalemoji with its background.
 *
 * Follows the y/cs reference (YaleComputerSociety/Yalies, `ProfileButton.tsx`). The
 * avatar has two layers on purpose: the background image is painted on the tile and the
 * transparent foreground PNG sits on top of it, so the student's chosen background shows.
 */
import { useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import useMediaQuery from '@mui/material/useMediaQuery';
import UserContext from '../contexts/UserContext';
import { buildApiUrl } from '../utils/apiBaseUrl';
import { menuItemFocusRingSx, navFocusRingSx } from '../utils/focusRing';
import {
  clearYalemojiCache,
  isYalemojiConfirmed,
  subscribeYalemoji,
  type YalemojiAvatar,
} from '../utils/yalemojiCache';
import { YALEMOJI_CREATE_URL, YALEMOJI_EDITOR_URL } from '../utils/yalemojiLinks';
import YalemojiLink from './navbar/YalemojiLink';
import { UserIcon } from './shared/icons';

const MAX_LOGOUT_RETURN_PATH_LENGTH = 2048;
const MENU_ANIMATION_MS = 180;
const MENU_WIDTH = 220;

const storeLogoutReturnPath = () => {
  if (window.location.pathname === '/login') return;

  const returnPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  localStorage.removeItem('logoutReturnPath');
  if (returnPath.length <= MAX_LOGOUT_RETURN_PATH_LENGTH) {
    sessionStorage.setItem('logoutReturnPath', returnPath);
  }
};

export const netIdInitials = (netId: string | undefined): string => {
  if (!netId) return '';
  const first = netId.charAt(0).toUpperCase();
  const lettersOnly = netId.replace(/[0-9]/g, '');
  const last =
    lettersOnly.length > 0 ? lettersOnly.charAt(lettersOnly.length - 1).toUpperCase() : first;
  return `${first}${last}`;
};

interface YalemojiState {
  avatar: YalemojiAvatar | null;
  /** True only when the y/labs API has answered that the student has no Yalemoji. */
  confirmedNone: boolean;
}

const UNKNOWN_YALEMOJI: YalemojiState = { avatar: null, confirmedNone: false };

/** Subscribes to the shared avatar cache for the signed-in netid. */
const useYalemojiAvatar = (netId: string | undefined): YalemojiState => {
  // Keyed by netid, so a previous account's avatar can never render for the next one.
  const [state, setState] = useState<({ netId: string } & YalemojiState) | null>(null);
  useEffect(() => {
    if (!netId) return undefined;
    return subscribeYalemoji(netId, (avatar) =>
      setState({ netId, avatar, confirmedNone: !avatar && isYalemojiConfirmed(netId) }),
    );
  }, [netId]);
  return netId && state?.netId === netId ? state : UNKNOWN_YALEMOJI;
};

const UserButton = () => {
  const location = useLocation();
  // The menu belongs to the page it was opened on, so navigating closes it.
  const [opened, setOpened] = useState<{ anchor: HTMLElement; pathname: string } | null>(null);
  const [brokenImage, setBrokenImage] = useState<string | null>(null);
  const anchorEl = opened?.pathname === location.pathname ? opened.anchor : null;
  const open = Boolean(anchorEl);
  const { user } = useContext(UserContext);
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isMobile = useMediaQuery('(max-width:640px)');

  const { avatar, confirmedNone } = useYalemojiAvatar(user?.netId);
  // Offer to make a Yalemoji only once the API has said there is none. While the answer
  // is pending, or the lookup is unavailable, the header shows initials and links nowhere.
  const linksToYalemoji = Boolean(avatar) || confirmedNone;
  // A foreground that fails to load falls back to initials, but the student still has a
  // Yalemoji, so the header keeps offering to edit it rather than to make one.
  const showsAvatar = Boolean(avatar && brokenImage !== avatar.png_url);
  const initials = netIdInitials(user?.netId);
  const tileBackground = avatar && showsAvatar ? `url("${avatar.background_url}")` : undefined;

  const handleClose = () => {
    setOpened(null);
  };

  const handleLogout = () => {
    handleClose();
    clearYalemojiCache();
    storeLogoutReturnPath();
    window.location.href = buildApiUrl('/logout');
  };

  const handleAboutClick = (event: React.MouseEvent) => {
    if (location.pathname === '/about') {
      event.preventDefault();
    }
    handleClose();
  };

  const isAboutActive = location.pathname === '/about';

  const menuItemStyle = {
    fontFamily: 'Inter',
    fontSize: '14px',
    fontWeight: 450,
    color: 'var(--yr-ink)',
    minHeight: '44px',
    px: 2.5,
    '&:hover': {
      backgroundColor: 'transparent',
      color: 'var(--yr-blue)',
    },
    ...menuItemFocusRingSx,
  };

  const fallback = initials ? <span aria-hidden="true">{initials}</span> : <UserIcon size={18} />;

  const headerTileSx = {
    position: 'relative',
    boxSizing: 'border-box',
    minHeight: isMobile ? '168px' : '108px',
    padding: showsAvatar ? '2px 16px' : '11px 16px 13px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'white',
    backgroundColor: 'var(--yr-blue)',
    backgroundImage: tileBackground,
    // Yalemoji backgrounds use preserveAspectRatio="none", so the tile stays square.
    backgroundSize: isMobile
      ? 'calc(100vw - 16px) calc(100vw - 16px)'
      : `${MENU_WIDTH}px ${MENU_WIDTH}px`,
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
  } as const;

  const headerContent = (
    <>
      {avatar && showsAvatar ? (
        <Box
          component="img"
          src={avatar.png_url}
          alt="Your Yalemoji"
          onError={() => setBrokenImage(avatar.png_url)}
          sx={{
            width: isMobile ? '104px' : '80px',
            height: isMobile ? '104px' : '80px',
            objectFit: 'contain',
          }}
        />
      ) : (
        <Box
          aria-hidden="true"
          sx={{
            minHeight: '42px',
            display: 'grid',
            placeItems: 'center',
            fontSize: '2.2rem',
            lineHeight: 1,
            fontWeight: 700,
          }}
        >
          {initials || <UserIcon size={30} />}
        </Box>
      )}
      {avatar ? (
        <Box
          component="img"
          src="/apps-panel/yalemoji-edit.svg"
          alt=""
          width={20}
          height={16}
          sx={{
            position: 'absolute',
            right: '14px',
            bottom: '12px',
            width: '20px',
            height: 'auto',
            filter: 'drop-shadow(0 1px 2px color-mix(in srgb, black 40%, transparent))',
          }}
        />
      ) : confirmedNone ? (
        <Box
          component="span"
          className="yr-yalemoji-create"
          sx={{
            mt: '10px',
            px: '14px',
            py: '6px',
            border: '1px solid white',
            borderRadius: '999px',
            backgroundColor: 'white',
            color: 'var(--yr-blue)',
            fontSize: '12.5px',
            fontWeight: 600,
            lineHeight: 1.2,
            transition:
              'background-color var(--yr-motion-base) ease, color var(--yr-motion-base) ease',
          }}
        >
          Make your Yalemoji
        </Box>
      ) : null}
    </>
  );

  return (
    <Box>
      <Button
        aria-label="Open user menu"
        aria-haspopup="menu"
        aria-expanded={open ? 'true' : undefined}
        onClick={(event) => setOpened({ anchor: event.currentTarget, pathname: location.pathname })}
        disableRipple
        sx={{
          minWidth: '44px',
          width: '44px',
          height: '44px',
          padding: 0,
          borderRadius: 'var(--yr-radius-control)',
          '&:hover': { backgroundColor: 'transparent' },
          '&:hover .yr-avatar-tile, &[aria-expanded="true"] .yr-avatar-tile': {
            backgroundColor: 'var(--yr-navy)',
          },
          ...navFocusRingSx,
        }}
      >
        <Box
          className="yr-avatar-tile"
          sx={{
            width: '38px',
            height: '38px',
            borderRadius: '9px',
            overflow: 'hidden',
            display: 'grid',
            placeItems: 'center',
            backgroundColor: 'var(--yr-blue)',
            backgroundImage: tileBackground,
            backgroundSize: '38px 38px',
            backgroundPosition: 'center',
            color: 'white',
            fontFamily: 'Inter',
            fontWeight: 600,
            fontSize: '14px',
            transition: 'background-color var(--yr-motion-fast) ease',
          }}
        >
          {avatar && showsAvatar ? (
            <Box
              component="img"
              src={avatar.png_url}
              alt=""
              onError={() => setBrokenImage(avatar.png_url)}
              sx={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          ) : (
            fallback
          )}
        </Box>
      </Button>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        disableScrollLock={true}
        transitionDuration={prefersReducedMotion ? 0 : MENU_ANIMATION_MS}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        marginThreshold={8}
        slotProps={{ list: { sx: { py: 0 } } }}
        sx={{
          '& .MuiPaper-root': {
            mt: 1,
            width: isMobile ? 'calc(100vw - 16px)' : `${MENU_WIDTH}px`,
            maxWidth: 'calc(100vw - 16px)',
            boxShadow: 'var(--yr-shadow-overlay)',
            border: '1px solid var(--yr-line)',
            borderRadius: '18px',
            overflow: 'hidden',
          },
        }}
      >
        {linksToYalemoji ? (
          <MenuItem
            component={YalemojiLink}
            href={avatar ? YALEMOJI_EDITOR_URL : YALEMOJI_CREATE_URL}
            onClick={handleClose}
            aria-label={avatar ? 'Edit your Yalemoji' : 'Make your Yalemoji'}
            disableRipple
            sx={{
              ...headerTileSx,
              '&:hover, &.Mui-focusVisible': {
                backgroundColor: 'var(--yr-blue)',
              },
              '&:hover .yr-yalemoji-create, &:focus-visible .yr-yalemoji-create': {
                backgroundColor: 'transparent',
                color: 'white',
              },
              ...menuItemFocusRingSx,
            }}
          >
            {headerContent}
          </MenuItem>
        ) : (
          // The lookup has not answered, or is unavailable: show initials, offer nothing.
          <Box sx={headerTileSx}>{headerContent}</Box>
        )}
        <MenuItem
          component={Link}
          to="/about"
          onClick={handleAboutClick}
          sx={{
            ...menuItemStyle,
            mt: 0.5,
            color: isAboutActive ? 'var(--yr-blue)' : 'var(--yr-ink)',
          }}
          disableRipple
        >
          About
        </MenuItem>
        <MenuItem
          component="a"
          href="https://docs.google.com/forms/d/e/1FAIpQLSf2BE6MBulJHWXhDDp3y4Nixwe6EH0Oo9X1pTo976-KrJKv5g/viewform"
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleClose}
          sx={menuItemStyle}
          disableRipple
        >
          Feedback
        </MenuItem>
        <MenuItem onClick={handleLogout} sx={{ ...menuItemStyle, mb: 0.5 }} disableRipple>
          Logout
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default UserButton;

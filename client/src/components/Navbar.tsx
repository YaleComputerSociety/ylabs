/**
 * Main navigation bar with search, filters, and user controls.
 */
import { useState, useContext } from 'react';
import { useLocation, Link } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import useMediaQuery from '@mui/material/useMediaQuery';
import Button from '@mui/material/Button';
import UserButton from './UserButton';
import SignOutButton from './SignOutButton';
import AboutButton from './AboutButton';
import HomeButton from './HomeButton';
import YURAButton from './YURAButton';
import AnalyticsButton from './AnalyticsButton';
import UserContext from '../contexts/UserContext';
import FeedbackButton from './FeedbackButton';
import { isPrimaryNavLinkActive, primaryNavLinks } from './navigationLinks';
import { wasSignedInLastVisit } from '../utils/lastKnownSession';
import { navFocusRingSx } from '../utils/focusRing';
import { CloseIcon, MenuIcon } from './shared/icons';
import AppsDropdown from './navbar/AppsDropdown';
import ThemeToggle from './navbar/ThemeToggle';

import { ThemeProvider } from '@mui/material/styles';
import theme from '../utils/muiTheme';

const MOBILE_BREAKPOINT = '768px';

const HamburgerIcon = () => <MenuIcon size={24} />;

export default function Navbar() {
  const { isAuthenticated, isLoading: isAuthLoading, user } = useContext(UserContext);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isMobile = useMediaQuery(`(max-width:${MOBILE_BREAKPOINT})`);
  const location = useLocation();

  const isAdmin = user?.isAdmin ?? false;
  const [signedInLastVisit] = useState(wasSignedInLastVisit);
  const showsSignedInNav = isAuthenticated || (isAuthLoading && signedInLastVisit);

  const guestNavLinks = [
    {
      label: 'Research',
      to: '/research',
      active: (pathname: string) => pathname === '/research' || pathname.startsWith('/research/'),
    },
    { label: 'About', to: '/about', active: (pathname: string) => pathname === '/about' },
  ];

  const toggleDrawer = (open: boolean) => (event: React.KeyboardEvent | React.MouseEvent) => {
    if (
      event.type === 'keydown' &&
      ((event as React.KeyboardEvent).key === 'Tab' ||
        (event as React.KeyboardEvent).key === 'Shift')
    ) {
      return;
    }
    setDrawerOpen(open);
  };

  const mobileMenu = () => {
    const listItemStyle = {
      '& .MuiButton-root': {
        paddingLeft: 1,
        justifyContent: 'flex-start',
        minHeight: 44,
        width: '100%',
      },
    };

    return (
      <Box
        sx={{ width: 250 }}
        role="presentation"
        onClick={toggleDrawer(false)}
        onKeyDown={toggleDrawer(false)}
      >
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1 }}>
          <IconButton
            size="large"
            aria-label="Close menu"
            onClick={(event) => {
              event.stopPropagation();
              setDrawerOpen(false);
            }}
            sx={{
              borderRadius: '4px',
              height: 44,
              width: 44,
              padding: '8px',
              '&:hover': { backgroundColor: 'transparent' },
              ...navFocusRingSx,
            }}
          >
            <CloseIcon size={24} />
          </IconButton>
        </Box>
        <List>
          {showsSignedInNav ? (
            <>
              {primaryNavLinks.map((link) => {
                const active = isPrimaryNavLinkActive(location.pathname, link);
                return (
                  <ListItem key={link.key} sx={listItemStyle}>
                    <Button
                      component={Link}
                      to={link.to}
                      sx={{
                        textTransform: 'none',
                        color: active ? 'var(--yr-blue)' : 'var(--yr-text)',
                        fontWeight: active ? 600 : 400,
                        justifyContent: 'flex-start',
                        minHeight: 44,
                        width: '100%',
                        pl: 1,
                        ...navFocusRingSx,
                      }}
                    >
                      {link.label}
                    </Button>
                  </ListItem>
                );
              })}
              <ListItem sx={listItemStyle}>
                <AboutButton />
              </ListItem>
              {isAdmin && (
                <ListItem sx={listItemStyle}>
                  <AnalyticsButton />
                </ListItem>
              )}
              <ListItem sx={listItemStyle}>
                <FeedbackButton />
              </ListItem>
              {!isAuthLoading && (
                <ListItem sx={listItemStyle}>
                  <SignOutButton />
                </ListItem>
              )}
            </>
          ) : (
            <>
              {guestNavLinks.map((link) => {
                const active = link.active(location.pathname);
                return (
                  <ListItem key={link.to} sx={listItemStyle}>
                    <Button
                      component={Link}
                      to={link.to}
                      onClick={toggleDrawer(false)}
                      sx={{
                        textTransform: 'none',
                        color: active ? 'var(--yr-blue)' : 'var(--yr-text)',
                        fontWeight: active ? 600 : 400,
                        justifyContent: 'flex-start',
                        minHeight: 44,
                        width: '100%',
                        pl: 1,
                        ...navFocusRingSx,
                      }}
                    >
                      {link.label}
                    </Button>
                  </ListItem>
                );
              })}
              <ListItem sx={listItemStyle}>
                <Button
                  component={Link}
                  to="/login"
                  state={{ from: `${location.pathname}${location.search}` }}
                  onClick={toggleDrawer(false)}
                  sx={{
                    textTransform: 'none',
                    color: 'var(--yr-blue)',
                    fontWeight: 600,
                    justifyContent: 'flex-start',
                    minHeight: 44,
                    width: '100%',
                    pl: 1,
                    ...navFocusRingSx,
                  }}
                >
                  Sign in
                </Button>
              </ListItem>
            </>
          )}
        </List>
      </Box>
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <Box sx={{ flexGrow: 1 }}>
        <AppBar
          position="static"
          sx={{
            position: 'relative',
            background: 'color-mix(in srgb, var(--yr-panel) 96%, var(--yr-page))',
            color: 'var(--yr-ink)',
            height: { xs: '68px', sm: '68px' },
            '& .MuiToolbar-root': {
              minHeight: '68px !important',
              height: '68px !important',
              paddingLeft: { xs: '20px !important', sm: '32px !important' },
              paddingRight: { xs: '16px', lg: '24px' },
            },
            borderBottom: '1px solid var(--yr-line)',
          }}
        >
          <Toolbar sx={{ height: '68px', width: '100%', justifyContent: 'flex-start' }}>
            <Box sx={{ flexShrink: 0 }}>{showsSignedInNav ? <HomeButton /> : <YURAButton />}</Box>

            {showsSignedInNav && (
              <Box
                sx={{
                  display: 'flex',
                  gap: { xs: '8px', lg: '14px' },
                  alignItems: 'center',
                  ml: 'auto',
                  flexShrink: 0,
                }}
              >
                {!isMobile && (
                  <>
                    <Box
                      component="nav"
                      aria-label="Primary navigation"
                      sx={{ display: 'flex', gap: 0, alignItems: 'center', flexShrink: 0 }}
                    >
                      {primaryNavLinks.map((link) => {
                        const active = isPrimaryNavLinkActive(location.pathname, link);
                        return (
                          <Button
                            key={link.key}
                            component={Link}
                            to={link.to}
                            disableRipple
                            className={`!normal-case !text-sm !min-w-0 !min-h-[44px] !px-3 !py-0 !inline-flex !items-center !rounded-none hover:!bg-transparent ${active ? '!font-semibold !text-[var(--yr-blue)] hover:!text-[var(--yr-blue)]' : '!font-normal !text-[var(--yr-muted)] hover:!text-[var(--yr-blue)]'}`}
                            sx={{
                              borderRadius: '6px 6px 0 0',
                              transition:
                                'background-color var(--yr-motion-base) ease, color var(--yr-motion-base) ease, border-color var(--yr-motion-base) ease',
                              '&:hover': {
                                backgroundColor: 'var(--yr-blue-soft) !important',
                              },
                              ...navFocusRingSx,
                            }}
                          >
                            {link.label}
                          </Button>
                        );
                      })}
                    </Box>
                    {isAdmin && <AnalyticsButton />}
                  </>
                )}
                {/* The y/cs order, shared by every product: theme, launcher, avatar. */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  <ThemeToggle />
                  <AppsDropdown />
                  <Box
                    aria-hidden={isAuthLoading || undefined}
                    sx={{ visibility: isAuthLoading ? 'hidden' : 'visible' }}
                  >
                    <UserButton />
                  </Box>
                </Box>
                {isMobile && (
                  <IconButton
                    size="large"
                    edge="end"
                    color="inherit"
                    aria-label="Open menu"
                    aria-expanded={drawerOpen}
                    aria-controls="primary-mobile-menu"
                    onClick={toggleDrawer(true)}
                    sx={{
                      borderRadius: '4px',
                      height: 44,
                      width: 44,
                      padding: '8px',
                      '&:hover': { backgroundColor: 'transparent' },
                      ...navFocusRingSx,
                    }}
                  >
                    <HamburgerIcon />
                  </IconButton>
                )}
              </Box>
            )}

            {!showsSignedInNav && (
              <Box
                aria-hidden={isAuthLoading || undefined}
                sx={{
                  display: 'flex',
                  gap: { xs: '8px', lg: '14px' },
                  alignItems: 'center',
                  ml: 'auto',
                  flexShrink: 0,
                  visibility: isAuthLoading ? 'hidden' : 'visible',
                }}
              >
                {!isMobile && (
                  <>
                    <Box
                      component="nav"
                      aria-label="Primary navigation"
                      sx={{ display: 'flex', gap: 0, alignItems: 'center', flexShrink: 0 }}
                    >
                      {guestNavLinks.map((link) => {
                        const active = link.active(location.pathname);
                        return (
                          <Button
                            key={link.to}
                            component={Link}
                            to={link.to}
                            disableRipple
                            className={`!normal-case !text-sm !min-w-0 !min-h-[44px] !px-3 !py-0 !inline-flex !items-center !rounded-none hover:!bg-transparent ${active ? '!font-semibold !text-[var(--yr-blue)] hover:!text-[var(--yr-blue)]' : '!font-normal !text-[var(--yr-muted)] hover:!text-[var(--yr-blue)]'}`}
                            sx={{
                              borderRadius: '6px 6px 0 0',
                              transition:
                                'background-color var(--yr-motion-base) ease, color var(--yr-motion-base) ease, border-color var(--yr-motion-base) ease',
                              '&:hover': {
                                backgroundColor: 'var(--yr-blue-soft) !important',
                              },
                              ...navFocusRingSx,
                            }}
                          >
                            {link.label}
                          </Button>
                        );
                      })}
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <ThemeToggle />
                      <AppsDropdown />
                    </Box>
                    <Button
                      component={Link}
                      to="/login"
                      state={{ from: `${location.pathname}${location.search}` }}
                      disableRipple
                      className="!normal-case !text-sm !min-h-[44px] !px-4 !font-semibold !text-white"
                      sx={{
                        backgroundColor: 'var(--yr-blue)',
                        borderRadius: '6px',
                        '&:hover': { backgroundColor: 'var(--yr-blue)' },
                        ...navFocusRingSx,
                      }}
                    >
                      Sign in
                    </Button>
                  </>
                )}
                {isMobile && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                    <ThemeToggle />
                    <AppsDropdown />
                  </Box>
                )}
                {isMobile && (
                  <IconButton
                    size="large"
                    edge="end"
                    color="inherit"
                    aria-label="Open menu"
                    aria-expanded={drawerOpen}
                    aria-controls="primary-mobile-menu"
                    onClick={toggleDrawer(true)}
                    sx={{
                      borderRadius: '4px',
                      height: 44,
                      width: 44,
                      padding: '8px',
                      '&:hover': { backgroundColor: 'transparent' },
                      ...navFocusRingSx,
                    }}
                  >
                    <HamburgerIcon />
                  </IconButton>
                )}
              </Box>
            )}

            <Drawer
              anchor="right"
              open={drawerOpen}
              onClose={toggleDrawer(false)}
              slotProps={{
                paper: { id: 'primary-mobile-menu', 'aria-label': 'Main menu' },
                backdrop: { sx: { backgroundColor: 'var(--yr-scrim)' } },
              }}
            >
              {mobileMenu()}
            </Drawer>
          </Toolbar>
        </AppBar>
      </Box>
    </ThemeProvider>
  );
}

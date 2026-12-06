/**
 * Provider component managing user authentication and session state.
 */
import { PropsWithChildren, useCallback, useEffect, useReducer } from 'react';

import axios from '../utils/axios';
import UserContext from '../contexts/UserContext';
import { User } from '../types/types';
import { createInitialUserState, userReducer } from '../reducers/userReducer';
import { setResearchAnalyticsEnabled } from '../utils/researchAnalytics';
import { rememberSignedIn } from '../utils/lastKnownSession';
import { HTTP_AUTH_REQUIRED_EVENT } from '../utils/httpStatusEvents';
import { startProductAnalytics, stopProductAnalytics } from '../utils/productAnalytics';
import { clearYalemojiCache } from '../utils/yalemojiCache';

const UserContextProvider = ({ children }: PropsWithChildren) => {
  const [state, dispatch] = useReducer(userReducer, undefined, createInitialUserState);
  const { isLoading, isAuthenticated, user, authError } = state;

  const checkContext = useCallback(() => {
    dispatch({ type: 'FETCH_START' });
    axios
      .get<{
        auth: boolean;
        user?: User;
        productAnalytics?: boolean;
        productAnalyticsId?: string;
      }>('/check', {
        withCredentials: true,
      })
      .then(({ data }) => {
        setResearchAnalyticsEnabled(data.auth === true);
        rememberSignedIn(data.auth === true);
        startProductAnalytics({
          allowed:
            data.auth === true && data.productAnalytics === true && data.user?.isAdmin !== true,
          netId: data.user?.netId,
          distinctId: data.productAnalyticsId,
          userType: data.user?.userType,
        });
        if (data.auth) {
          dispatch({
            type: 'FETCH_SUCCESS',
            payload: { isAuthenticated: true, user: data.user },
          });
        } else {
          // Signed out, possibly by another tab: no earlier student's avatar may linger.
          clearYalemojiCache();
          dispatch({
            type: 'FETCH_SUCCESS',
            payload: { isAuthenticated: false },
          });
        }
      })
      .catch(() => {
        console.error('Auth check failed.');
        setResearchAnalyticsEnabled(false);
        stopProductAnalytics();
        dispatch({
          type: 'FETCH_FAILURE',
          error: 'Unable to reach y/labs right now. Please try again in a moment.',
        });
      });
  }, []);

  useEffect(() => {
    checkContext();
  }, [checkContext]);

  useEffect(() => {
    const onAuthRequired = () => {
      clearYalemojiCache();
      setResearchAnalyticsEnabled(false);
      rememberSignedIn(false);
      stopProductAnalytics();
      dispatch({ type: 'LOGOUT' });
    };
    window.addEventListener(HTTP_AUTH_REQUIRED_EVENT, onAuthRequired);
    return () => window.removeEventListener(HTTP_AUTH_REQUIRED_EVENT, onAuthRequired);
  }, []);

  return (
    <UserContext.Provider value={{ isLoading, isAuthenticated, user, authError, checkContext }}>
      {children}
    </UserContext.Provider>
  );
};

export default UserContextProvider;

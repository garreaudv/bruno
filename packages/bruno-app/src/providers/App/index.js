import React, { useEffect } from 'react';
import { get } from 'lodash';
import { useDispatch } from 'react-redux';
import { refreshScreenWidth } from 'providers/ReduxStore/slices/app';
import ConfirmAppClose from './ConfirmAppClose';
import useIpcEvents from './useIpcEvents';
import useTelemetry from './useTelemetry';
import useGrpcEventListeners from 'utils/network/grpc-event-listeners';
import StyledWrapper from './StyledWrapper';
import { version } from '../../../package.json';

export const AppContext = React.createContext();

export const AppProvider = (props) => {
  useTelemetry({ version });
  useIpcEvents();
  useGrpcEventListeners();
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(refreshScreenWidth());
  }, []);

  useEffect(() => {
    const platform = get(navigator, 'platform', '');
    if(platform && platform.toLowerCase().indexOf('mac') > -1) {
      document.body.classList.add('os-mac');
    }
  }, []);

  useEffect(() => {
    const handleResize = () => {
      dispatch(refreshScreenWidth());
    };

    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Initialize team collections service
  useEffect(() => {
    const initializeTeamCollections = async () => {
      try {
        const { teamCollectionService } = await import('../../services/teamCollections');
        await teamCollectionService.initializeTeamCollections();
      } catch (error) {
        console.error('❌ [AppProvider] Error initializing team collections:', error);
      }
    };

    // Initialize after a short delay to ensure app is fully loaded
    setTimeout(initializeTeamCollections, 2000);
  }, []);

  return (
    <AppContext.Provider {...props} value={{ version }}>
      <StyledWrapper>
        <ConfirmAppClose />
        {props.children}
      </StyledWrapper>
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = React.useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export default AppProvider;

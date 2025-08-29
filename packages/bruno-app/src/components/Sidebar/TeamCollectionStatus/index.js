import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { IconUsers, IconGitBranch, IconServer, IconRefresh, IconX, IconCheck, IconLoader } from '@tabler/icons';
import StyledWrapper from './StyledWrapper';
import teamCollectionService from '../../../services/teamCollections';
import toast from 'react-hot-toast';

const TeamCollectionStatus = () => {
  const [status, setStatus] = useState(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    updateStatus();
    
    // Update status periodically
    const interval = setInterval(updateStatus, 30000); // every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  const updateStatus = () => {
    const currentStatus = teamCollectionService.getStatus();
    setStatus(currentStatus);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await teamCollectionService.syncCollections();
      updateStatus();
      toast.success('Team collections synced successfully!');
    } catch (error) {
      toast.error(`Sync failed: ${error.message}`);
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = () => {
    teamCollectionService.disconnect();
    updateStatus();
  };

  if (!status?.connected) {
    return null;
  }

  const getTypeIcon = () => {
    switch (status.type) {
      case 'git':
        return <IconGitBranch size={16} className="text-blue-500" />;
      case 'server':
        return <IconServer size={16} className="text-green-500" />;
      default:
        return <IconUsers size={16} className="text-gray-500" />;
    }
  };

  const getStatusIndicator = () => {
    if (syncing) {
      return <IconLoader size={14} className="text-blue-500 animate-spin" />;
    }
    if (status.autoSyncEnabled) {
      return <IconCheck size={14} className="text-green-500" />;
    }
    return <IconX size={14} className="text-gray-400" />;
  };

  return (
    <StyledWrapper className="team-collection-status">
      <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {getTypeIcon()}
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Team Collections
            </span>
            {getStatusIndicator()}
          </div>
          
          <div className="flex items-center space-x-1">
            <button
              onClick={handleSync}
              disabled={syncing}
              className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Sync team collections"
            >
              <IconRefresh 
                size={14} 
                className={`text-gray-500 ${syncing ? 'animate-spin' : ''}`} 
              />
            </button>
            
            <button
              onClick={handleDisconnect}
              className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              title="Disconnect from team"
            >
              <IconX size={14} className="text-gray-500" />
            </button>
          </div>
        </div>
        
        {status.lastSync && (
          <div className="text-xs text-gray-500 mt-1">
            Last sync: {new Date(status.lastSync).toLocaleTimeString()}
          </div>
        )}
        
        <div className="flex items-center mt-1 space-x-2">
          <div className={`w-2 h-2 rounded-full ${
            status.autoSyncEnabled ? 'bg-green-400' : 'bg-gray-400'
          }`} />
          <span className="text-xs text-gray-500">
            {status.autoSyncEnabled ? 'Auto-sync enabled' : 'Manual sync only'}
          </span>
        </div>
      </div>
    </StyledWrapper>
  );
};

export default TeamCollectionStatus;

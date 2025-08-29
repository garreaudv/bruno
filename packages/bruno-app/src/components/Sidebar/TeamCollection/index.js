import React, { useState } from 'react';
import Modal from 'components/Modal/index';
import { IconGitBranch, IconDownload, IconUsers, IconServer } from '@tabler/icons';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';

const TeamCollection = ({ onClose, handleSubmit }) => {
  const [teamConfig, setTeamConfig] = useState({
    type: 'git', // 'git', 'server', 'url'
    gitUrl: '',
    serverUrl: '',
    teamName: '',
    accessToken: ''
  });
  const { t } = useTranslation();

  const handleTypeChange = (type) => {
    setTeamConfig(prev => ({ ...prev, type }));
  };

  const handleInputChange = (field, value) => {
    setTeamConfig(prev => ({ ...prev, [field]: value }));
  };

  const handleConnect = () => {
    if (teamConfig.type === 'git' && !teamConfig.gitUrl) {
      toast.error('Please enter a Git repository URL');
      return;
    }
    if (teamConfig.type === 'server') {
      if (!teamConfig.serverUrl) {
        toast.error('Please enter a team server URL');
        return;
      }
      if (!teamConfig.teamName) {
        toast.error('Please enter a team name');
        return;
      }
    }
    
    handleSubmit(teamConfig);
    onClose();
  };

  return (
    <Modal size="md" title="🤝 Connect to Team Collections" hideCancel={true} hideSubmit={true} onClose={onClose}>
      <div className="px-6 py-4">
        {/* Connection Type Selection */}
        <div className="mb-6">
          <h3 className="text-lg font-medium mb-4">Choose Connection Type</h3>
          <div className="grid grid-cols-1 gap-3">
            {/* Git Repository Option */}
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                teamConfig.type === 'git' 
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handleTypeChange('git')}
            >
              <div className="flex items-center">
                <IconGitBranch size={20} className="mr-3 text-blue-600" />
                <div>
                  <div className="font-medium">Git Repository</div>
                  <div className="text-sm text-gray-600">Sync from a shared Git repository</div>
                </div>
              </div>
            </div>

            {/* Team Server Option */}
            <div 
              className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                teamConfig.type === 'server' 
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handleTypeChange('server')}
            >
              <div className="flex items-center">
                <IconServer size={20} className="mr-3 text-green-600" />
                <div>
                  <div className="font-medium">Team Server</div>
                  <div className="text-sm text-gray-600">Connect to a Bruno team server</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Configuration Fields */}
        <div className="space-y-4">
          {teamConfig.type === 'git' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Git Repository URL *
                </label>
                <input
                  type="url"
                  placeholder="https://github.com/your-team/bruno-collections.git"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={teamConfig.gitUrl}
                  onChange={(e) => handleInputChange('gitUrl', e.target.value)}
                />
                <p className="text-xs text-gray-500 mt-1">
                  The Git repository containing your team's Bruno collections
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">
                  Access Token (if private repo)
                </label>
                <input
                  type="password"
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={teamConfig.accessToken}
                  onChange={(e) => handleInputChange('accessToken', e.target.value)}
                />
              </div>
            </>
          )}

          {teamConfig.type === 'server' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Team Server URL *
                </label>
                <input
                  type="url"
                  placeholder="http://localhost:4000"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={teamConfig.serverUrl}
                  onChange={(e) => handleInputChange('serverUrl', e.target.value)}
                />
                <p className="text-xs text-gray-500 mt-1">
                  URL of your Bruno team server
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">
                  Team Name *
                </label>
                <input
                  type="text"
                  placeholder="backend-team"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={teamConfig.teamName}
                  onChange={(e) => handleInputChange('teamName', e.target.value)}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Name of your team (will be created if it doesn't exist)
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">
                  Password (Demo)
                </label>
                <input
                  type="password"
                  placeholder="password123"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={teamConfig.accessToken}
                  onChange={(e) => handleInputChange('accessToken', e.target.value)}
                />
                <p className="text-xs text-gray-500 mt-1">
                  For demo server, any password works (default: password123)
                </p>
              </div>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConnect}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
          >
            <IconDownload size={16} className="mr-2" />
            Connect & Sync
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default TeamCollection;

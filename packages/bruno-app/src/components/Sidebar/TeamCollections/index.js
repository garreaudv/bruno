import React, { useState, useEffect } from 'react';
import { IconFolder, IconUsers, IconCloud, IconRefresh } from '@tabler/icons';
import StyledWrapper from './StyledWrapper';

const TeamCollections = () => {
  const [teamCollections, setTeamCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load team collections from localStorage on mount
  useEffect(() => {
    loadTeamCollections();
    
    // Listen for custom events when team collections are updated
    const handleTeamCollectionsUpdate = (event) => {
      console.log('🎉 [TeamCollections] Received team collections update:', event.detail);
      if (event.detail?.collections) {
        setTeamCollections(event.detail.collections);
      }
    };

    const handleTeamCollectionsLoaded = (event) => {
      console.log('📂 [TeamCollections] Received team collections loaded:', event.detail);
      if (event.detail?.collections) {
        setTeamCollections(event.detail.collections);
      }
    };

    window.addEventListener('bruno-team-collections-updated', handleTeamCollectionsUpdate);
    window.addEventListener('bruno-team-collections-loaded', handleTeamCollectionsLoaded);
    
    return () => {
      window.removeEventListener('bruno-team-collections-updated', handleTeamCollectionsUpdate);
      window.removeEventListener('bruno-team-collections-loaded', handleTeamCollectionsLoaded);
    };
  }, []);

  const loadTeamCollections = () => {
    try {
      // First try to load from window.brunoTeamCollections
      if (window.brunoTeamCollections && Array.isArray(window.brunoTeamCollections)) {
        console.log('📁 [TeamCollections] Loaded from window.brunoTeamCollections:', window.brunoTeamCollections);
        setTeamCollections(window.brunoTeamCollections);
        return;
      }

      // Fallback to localStorage
      const stored = localStorage.getItem('bruno-team-collections');
      if (stored) {
        const data = JSON.parse(stored);
        console.log('📁 [TeamCollections] Loaded from localStorage:', data);
        const collections = data.collections || data;
        if (Array.isArray(collections)) {
          setTeamCollections(collections);
          
          // Also set window.brunoTeamCollections for consistency
          window.brunoTeamCollections = collections;
        }
      }
    } catch (error) {
      console.error('❌ [TeamCollections] Error loading collections:', error);
    }
  };

  const handleRefresh = async () => {
    console.log('🔄 [TeamCollections] Manual refresh requested');
    setIsLoading(true);
    
    try {
      // Import and call sync
      const { teamCollectionService } = await import('../../../services/teamCollections');
      await teamCollectionService.syncFromServer();
    } catch (error) {
      console.error('❌ [TeamCollections] Error during refresh:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCollectionClick = (collection) => {
    console.log('📂 [TeamCollections] Collection clicked:', collection.name);
    // TODO: Import collection to local workspace
  };

  if (teamCollections.length === 0) {
    return null; // Don't show the section if no team collections
  }

  return (
    <StyledWrapper className="team-collections">
      <div className="team-collections-header">
        <div className="flex items-center gap-1">
          <IconCloud size={14} />
          <span className="text-xs font-medium">Team Collections</span>
          <span className="text-xs text-gray-500">({teamCollections.length})</span>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isLoading}
          className="refresh-btn"
          title="Refresh team collections"
        >
          <IconRefresh size={12} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>
      
      <div className="team-collections-list">
        {teamCollections.map((collection) => (
          <div 
            key={collection.id} 
            className="team-collection-item"
            onClick={() => handleCollectionClick(collection)}
          >
            <div className="flex items-center gap-2">
              <IconFolder size={14} />
              <span className="collection-name">{collection.name}</span>
            </div>
            <div className="collection-meta">
              <span className="text-xs text-gray-500">
                {collection.requests?.length || 0} requests
              </span>
              {collection.lastModifiedBy && (
                <span className="text-xs text-gray-400">
                  by {collection.lastModifiedBy}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </StyledWrapper>
  );
};

export default TeamCollections;

const { ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

const { openCollection } = require('../app/collections');

let teamCollectionConfig = null;
let teamCollectionPath = null;

/**
 * Sanitize filename for cross-platform compatibility
 */
function sanitizeFilename(filename) {
  return filename.replace(/[^a-z0-9]/gi, '_').toLowerCase();
}

/**
 * Create .bru files from collection data
 */
async function createBruFilesFromCollection(collection, collectionDir) {
  const { stringifyRequest } = require('../utils/filesystem');
  
  if (!collection.items || !Array.isArray(collection.items)) {
    return;
  }
  
  for (const item of collection.items) {
    if (item.type === 'folder') {
      // Create folder
      const folderDir = path.join(collectionDir, sanitizeFilename(item.name));
      await fs.ensureDir(folderDir);
      
      // Recursively process folder items
      if (item.items) {
        await createBruFilesFromItems(item.items, folderDir);
      }
    } else if (['http-request', 'graphql-request'].includes(item.type)) {
      // Create .bru file
      const filename = `${sanitizeFilename(item.name)}.bru`;
      const filePath = path.join(collectionDir, filename);
      
      try {
        const bruContent = await stringifyRequest(item);
        await fs.writeFile(filePath, bruContent);
      } catch (error) {
        console.warn(`Failed to create .bru file for ${item.name}:`, error.message);
      }
    }
  }
}

/**
 * Recursively create .bru files from items
 */
async function createBruFilesFromItems(items, parentDir) {
  for (const item of items) {
    if (item.type === 'folder') {
      const folderDir = path.join(parentDir, sanitizeFilename(item.name));
      await fs.ensureDir(folderDir);
      
      if (item.items) {
        await createBruFilesFromItems(item.items, folderDir);
      }
    } else if (['http-request', 'graphql-request'].includes(item.type)) {
      const filename = `${sanitizeFilename(item.name)}.bru`;
      const filePath = path.join(parentDir, filename);
      
      try {
        const { stringifyRequest } = require('../utils/filesystem');
        const bruContent = await stringifyRequest(item);
        await fs.writeFile(filePath, bruContent);
      } catch (error) {
        console.warn(`Failed to create .bru file for ${item.name}:`, error.message);
      }
    }
  }
}

const registerTeamCollectionIpc = (mainWindow, watcher, lastOpenedCollections) => {
  
  /**
   * Connect to team Git repository
   */
  ipcMain.handle('renderer:connect-team-git', async (event, config) => {
    try {
      const { gitUrl, accessToken } = config;
      
      // Create team collections directory
      const homeDir = require('os').homedir();
      const teamDir = path.join(homeDir, '.bruno', 'team-collections');
      
      if (!fs.existsSync(teamDir)) {
        fs.mkdirSync(teamDir, { recursive: true });
      }
      
      // Extract repo name from URL
      const repoName = gitUrl.split('/').pop().replace('.git', '');
      const localPath = path.join(teamDir, repoName);
      
      // Clone or update repository
      let result;
      if (fs.existsSync(localPath)) {
        // Pull latest changes
        result = await updateGitRepository(localPath, accessToken);
      } else {
        // Clone repository
        result = await cloneGitRepository(gitUrl, localPath, accessToken);
      }
      
      if (result.success) {
        // Store config
        teamCollectionConfig = config;
        teamCollectionPath = localPath;
        
        // Open all collections in the team repository
        await openTeamCollections(localPath, mainWindow, watcher);
        
        return {
          success: true,
          path: localPath,
          message: 'Successfully connected to team repository'
        };
      } else {
        return {
          success: false,
          error: result.error
        };
      }
      
    } catch (error) {
      console.error('Git connection error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  });

  /**
   * Sync team Git repository
   */
  ipcMain.handle('renderer:sync-team-git', async (event) => {
    if (!teamCollectionPath || !fs.existsSync(teamCollectionPath)) {
      return {
        success: false,
        error: 'No team repository connected'
      };
    }

    try {
      const result = await updateGitRepository(teamCollectionPath, teamCollectionConfig?.accessToken);
      
      if (result.hasChanges) {
        // Reload collections after sync
        await openTeamCollections(teamCollectionPath, mainWindow, watcher);
      }
      
      return result;
    } catch (error) {
      console.error('Git sync error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  });

  /**
   * Update team collections from server
   */
  ipcMain.handle('renderer:update-team-collections', async (event, collections) => {
    try {
      console.log(`Updating ${collections.length} team collections from server`);
      
      for (const collection of collections) {
        if (collection.name && collection.items) {
          // Create a temporary directory for this collection
          const homeDir = require('os').homedir();
          const teamDir = path.join(homeDir, '.bruno', 'team-collections', 'server');
          const collectionDir = path.join(teamDir, sanitizeFilename(collection.name));
          
          await fs.ensureDir(collectionDir);
          
          // Create bruno.json
          const brunoConfig = {
            version: '1',
            name: collection.name,
            type: 'collection',
            ignore: ['node_modules', '.git'],
            team: {
              serverId: collection.id,
              teamId: collection.teamId,
              updatedAt: collection.updatedAt
            }
          };
          
          await fs.writeJson(path.join(collectionDir, 'bruno.json'), brunoConfig, { spaces: 2 });
          
          // Create .bru files for each request
          await createBruFilesFromCollection(collection, collectionDir);
          
          // Open collection in Bruno
          await openCollection(mainWindow, watcher, collectionDir, {
            dontSendDisplayErrors: true
          });
        }
      }
      
      return {
        success: true,
        message: `Updated ${collections.length} team collections`
      };
      
    } catch (error) {
      console.error('Update team collections error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  });

  /**
   * Get team collection status
   */
  ipcMain.handle('renderer:get-team-status', async (event) => {
    return {
      connected: !!teamCollectionConfig,
      path: teamCollectionPath,
      config: teamCollectionConfig
    };
  });

  /**
   * Disconnect from team
   */
  ipcMain.handle('renderer:disconnect-team', async (event) => {
    teamCollectionConfig = null;
    teamCollectionPath = null;
    
    return {
      success: true,
      message: 'Disconnected from team collections'
    };
  });
};

/**
 * Clone Git repository
 */
async function cloneGitRepository(gitUrl, localPath, accessToken) {
  try {
    let cloneUrl = gitUrl;
    
    // Add token to URL if provided
    if (accessToken && gitUrl.includes('github.com')) {
      cloneUrl = gitUrl.replace('https://', `https://${accessToken}@`);
    }
    
    const { stdout, stderr } = await execAsync(`git clone ${cloneUrl} "${localPath}"`);
    
    console.log('Git clone stdout:', stdout);
    if (stderr) console.log('Git clone stderr:', stderr);
    
    return {
      success: true,
      message: 'Repository cloned successfully',
      hasChanges: true,
      changedFiles: []
    };
    
  } catch (error) {
    console.error('Git clone error:', error);
    return {
      success: false,
      error: `Failed to clone repository: ${error.message}`
    };
  }
}

/**
 * Update Git repository
 */
async function updateGitRepository(localPath, accessToken) {
  try {
    // Check if there are changes
    const { stdout: statusOut } = await execAsync('git status --porcelain', { cwd: localPath });
    
    if (statusOut.trim()) {
      console.log('Local changes detected, stashing...');
      await execAsync('git stash', { cwd: localPath });
    }
    
    // Fetch and pull
    await execAsync('git fetch origin', { cwd: localPath });
    const { stdout: pullOut } = await execAsync('git pull origin main', { cwd: localPath });
    
    const hasChanges = !pullOut.includes('Already up to date');
    
    // Get list of changed files if there were changes
    let changedFiles = [];
    if (hasChanges) {
      const { stdout: diffOut } = await execAsync('git diff --name-only HEAD~1', { cwd: localPath });
      changedFiles = diffOut.trim().split('\n').filter(Boolean);
    }
    
    return {
      success: true,
      hasChanges,
      changedFiles,
      message: hasChanges ? 'Repository updated' : 'Already up to date'
    };
    
  } catch (error) {
    console.error('Git update error:', error);
    return {
      success: false,
      error: `Failed to update repository: ${error.message}`
    };
  }
}

/**
 * Open all Bruno collections in the team directory
 */
async function openTeamCollections(teamPath, mainWindow, watcher) {
  try {
    // Find all bruno.json files (collection roots)
    const collections = findBrunoCollections(teamPath);
    
    console.log(`Found ${collections.length} team collections:`, collections);
    
    for (const collectionPath of collections) {
      try {
        await openCollection(mainWindow, watcher, collectionPath, {
          dontSendDisplayErrors: true
        });
        console.log(`Opened team collection: ${collectionPath}`);
      } catch (error) {
        console.warn(`Failed to open team collection ${collectionPath}:`, error.message);
      }
    }
    
  } catch (error) {
    console.error('Error opening team collections:', error);
  }
}

/**
 * Find all Bruno collections in a directory
 */
function findBrunoCollections(dirPath) {
  const collections = [];
  
  function searchDirectory(currentPath) {
    try {
      const items = fs.readdirSync(currentPath);
      
      for (const item of items) {
        const itemPath = path.join(currentPath, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
          // Check if this directory is a Bruno collection
          const brunoJsonPath = path.join(itemPath, 'bruno.json');
          if (fs.existsSync(brunoJsonPath)) {
            collections.push(itemPath);
          } else {
            // Recursively search subdirectories
            searchDirectory(itemPath);
          }
        }
      }
    } catch (error) {
      console.warn(`Error reading directory ${currentPath}:`, error.message);
    }
  }
  
  searchDirectory(dirPath);
  return collections;
}

module.exports = registerTeamCollectionIpc;

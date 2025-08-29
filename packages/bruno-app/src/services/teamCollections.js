/**
 * Team Collections Service
 * Handles synchronization of collections for teams
 */

import toast from 'react-hot-toast';
import { isElectron } from 'utils/common/platform';

class TeamCollectionService {
  constructor() {
    this.syncInterval = null;
    this.config = null;
    this.authToken = null;
    this.serverUrl = null;
    this.teamId = null;
    this.lastSyncTime = null;
  }

  /**
   * Debug logging helper
   */
  log(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const prefix = `[BRUNO-TEAM ${level.toUpperCase()}] ${timestamp}`;
    
    if (data) {
      console.log(`${prefix} ${message}`, data);
    } else {
      console.log(`${prefix} ${message}`);
    }
  }

  /**
   * Connect to a team collection source
   * @param {Object} config - Team configuration
   * @returns {Promise}
   */
  async connect(config) {
    this.log('info', 'Iniciando conexión a team collection', config);
    this.config = config;
    
    try {
      switch (config.type) {
        case 'git':
          this.log('info', 'Conectando via Git...');
          return await this.connectToGitRepository(config);
        case 'server':
          this.log('info', 'Conectando via Server...');
          return await this.connectToTeamServer(config);
        default:
          this.log('error', 'Tipo de team collection inválido:', config.type);
          throw new Error('Invalid team collection type');
      }
    } catch (error) {
      this.log('error', 'Error en conexión:', error);
      throw error;
    }
  }

  /**
   * Connect to Git repository
   */
  async connectToGitRepository(config) {
    if (!isElectron()) {
      throw new Error('Team collections are only available in the desktop app');
    }

    // Call Electron main process to handle git operations
    const { ipcRenderer } = window;
    const result = await ipcRenderer.invoke('renderer:connect-team-git', {
      gitUrl: config.gitUrl,
      accessToken: config.accessToken
    });

    if (result.success) {
      toast.success('Successfully connected to team repository!');
      this.startAutoSync();
      return result;
    } else {
      throw new Error(result.error || 'Failed to connect to Git repository');
    }
  }

  /**
   * Connect to team server
   */
  async connectToTeamServer(config) {
    this.log('info', 'Iniciando connectToTeamServer', { 
      serverUrl: config.serverUrl, 
      teamName: config.teamName 
    });
    
    try {
      // First, get auth token
      this.log('info', 'Paso 1: Enviando request de login...');
      const loginResponse = await fetch(`${config.serverUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: config.teamName || 'developer',
          password: config.accessToken || 'password123'
        })
      });

      this.log('info', 'Respuesta de login:', {
        status: loginResponse.status,
        statusText: loginResponse.statusText,
        ok: loginResponse.ok
      });

      if (!loginResponse.ok) {
        const errorText = await loginResponse.text();
        this.log('error', 'Error en login:', { status: loginResponse.status, error: errorText });
        throw new Error(`Authentication failed: ${loginResponse.statusText}`);
      }

      const authData = await loginResponse.json();
      this.log('info', 'Login exitoso:', { 
        user: authData.user, 
        tokenLength: authData.token?.length 
      });
      
      this.authToken = authData.token;
      this.serverUrl = config.serverUrl;

      // Then connect to team
      this.log('info', 'Paso 2: Conectando al team...');
      const response = await fetch(`${config.serverUrl}/api/team/connect`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.authToken}`
        },
        body: JSON.stringify({
          teamName: config.teamName
        })
      });

      this.log('info', 'Respuesta de team connect:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.log('error', 'Error en team connect:', { status: response.status, error: errorText });
        throw new Error(`Server connection failed: ${response.statusText}`);
      }

      const result = await response.json();
      this.log('info', '✅ Team connect exitoso:', result);
      
      // Store team info
      this.teamInfo = result;
      
      // Dispatch custom event for UI updates
      window.dispatchEvent(new CustomEvent('bruno-team-connected', {
        detail: { teamInfo: result }
      }));

      // Start auto-sync
      this.log('info', 'Iniciando auto-sync...');
      this.startAutoSync();

      return { success: true, teamInfo: result };
    } catch (error) {
      this.log('error', 'Error completo en connectToTeamServer:', error);
      throw new Error(`Failed to connect to team server: ${error.message}`);
    }
  }

  /**
   * Start automatic synchronization
   */
  startAutoSync(intervalMinutes = 5) {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    this.syncInterval = setInterval(() => {
      this.syncCollections();
    }, intervalMinutes * 60 * 1000);

    // Initial sync
    setTimeout(() => this.syncCollections(), 1000);
  }

  /**
   * Stop automatic synchronization
   */
  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Manually sync collections
   */
  async syncCollections() {
    if (!this.config) {
      console.warn('No team configuration found');
      return;
    }

    try {
      this.log('info', '🔄 Iniciando sincronización completa...');
      
      if (this.config.type === 'git') {
        await this.syncFromGit();
      } else if (this.config.type === 'server') {
        // Bidirectional sync: upload local collections and download team collections
        await this.uploadLocalCollections();
        await this.syncFromServer();
      }
      
      this.lastSyncTime = new Date().toISOString();
      this.log('info', '✅ Sincronización completada exitosamente');
      toast.success('🔄 Team collections synced!');
    } catch (error) {
      this.log('error', '❌ Error en sincronización:', error);
      toast.error('Failed to sync team collections');
    }
  }

  /**
   * Upload local collections to team server
   */
  async uploadLocalCollections() {
    this.log('info', '📤 Subiendo collections locales al team...');
    
    // Check if we have team server connection info
    this.log('info', '🔍 Verificando conexión al team server...');
    this.log('info', '📊 Auth token disponible:', this.authToken ? 'SÍ' : 'NO');
    this.log('info', '📊 Server URL disponible:', this.serverUrl ? 'SÍ' : 'NO');
    this.log('info', '📊 Team info disponible:', this.teamInfo ? 'SÍ' : 'NO');
    
    if (this.teamInfo) {
      this.log('info', '📋 Team info details:', {
        teamId: this.teamInfo.teamId,
        teamName: this.teamInfo.teamName,
        memberCount: this.teamInfo.memberCount
      });
    }

    if (!this.authToken || !this.serverUrl || !this.teamInfo?.teamId) {
      this.log('error', '❌ No team server connection found');
      this.log('error', '❌ Missing:', {
        authToken: !this.authToken,
        serverUrl: !this.serverUrl,
        teamId: !this.teamInfo?.teamId
      });
      throw new Error('No team server connection found');
    }

    // Get local collections from Redux store
    const collections = await this.getLocalCollections();
    this.log('info', `📊 Collections locales encontradas: ${collections.length}`);

    for (const collection of collections) {
      try {
        this.log('info', `📤 Subiendo collection: ${collection.name}`);
        
        const response = await fetch(`${this.serverUrl}/api/team/collections`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.authToken}`
          },
          body: JSON.stringify({
            teamId: this.teamInfo.teamId,
            collection: collection
          })
        });

        if (response.ok) {
          const result = await response.json();
          this.log('info', `✅ Collection subida: ${collection.name} (${result.collectionId})`);
        } else {
          this.log('warn', `⚠️ Error subiendo ${collection.name}: ${response.status}`);
        }
      } catch (error) {
        this.log('error', `❌ Error subiendo ${collection.name}:`, error);
      }
    }
  }

  /**
   * Get local collections from current workspace
   */
  async getLocalCollections() {
    try {
      this.log('info', '🔍 Intentando obtener collections locales...');
      
      // Method 1: Try window.__REDUX_STORE__
      this.log('info', '📝 Método 1: Verificando window.__REDUX_STORE__');
      let store = window.__REDUX_STORE__;
      this.log('info', '📊 Store disponible?', store ? 'SÍ' : 'NO');
      
      if (!store) {
        // Method 2: Try window.store
        this.log('info', '📝 Método 2: Verificando window.store');
        store = window.store;
        this.log('info', '📊 window.store disponible?', store ? 'SÍ' : 'NO');
      }
      
      if (!store) {
        // Method 3: Try to get from document
        this.log('info', '📝 Método 3: Buscando store en document');
        const storeScript = document.querySelector('#redux-store');
        this.log('info', '📊 Script element found?', storeScript ? 'SÍ' : 'NO');
      }
      
      // Log all window properties that might be the store
      this.log('info', '🔍 Propiedades de window que contienen "store" o "redux":');
      Object.keys(window).filter(key => 
        key.toLowerCase().includes('store') || 
        key.toLowerCase().includes('redux')
      ).forEach(key => {
        this.log('info', `   - ${key}:`, typeof window[key]);
      });

      if (!store) {
        this.log('warn', '❌ No se encontró Redux store en ningún método');
        return [];
      }

      const state = store.getState();
      this.log('info', '📋 Estado completo del store:', Object.keys(state));
      
      if (!state.collections) {
        this.log('warn', '❌ No hay sección "collections" en el estado');
        this.log('info', '📋 Secciones disponibles:', Object.keys(state));
        return [];
      }
      
      this.log('info', '📋 Estado de collections:', Object.keys(state.collections));
      
      if (!state.collections.collections) {
        this.log('warn', '❌ No hay "collections.collections" en el estado');
        this.log('info', '📋 Propiedades de collections:', Object.keys(state.collections));
        return [];
      }

      const collections = Object.values(state.collections.collections);
      this.log('info', `📊 Collections encontradas en Redux: ${collections.length}`);
      
      collections.forEach((collection, index) => {
        this.log('info', `   ${index + 1}. ${collection.name} (${collection.uid})`);
      });
      
      return collections.map(collection => ({
        id: collection.uid,
        name: collection.name,
        pathname: collection.pathname,
        requests: this.extractRequests(collection),
        environments: collection.environments || [],
        brunoConfig: collection.brunoConfig || {},
        lastModifiedAt: new Date().toISOString()
      }));
    } catch (error) {
      this.log('error', '❌ Error obteniendo collections locales:', error);
      return [];
    }
  }

  /**
   * Extract requests from collection structure
   */
  extractRequests(collection) {
    const requests = [];
    
    const traverse = (items) => {
      if (!items) return;
      
      Object.values(items).forEach(item => {
        if (item.type === 'http-request') {
          requests.push({
            uid: item.uid,
            name: item.name,
            type: item.type,
            request: item.request
          });
        } else if (item.items) {
          traverse(item.items);
        }
      });
    };

    traverse(collection.items);
    return requests;
  }

  /**
   * Sync from Git repository
   */
  async syncFromGit() {
    if (!isElectron()) {
      throw new Error('Team collections are only available in the desktop app');
    }

    const { ipcRenderer } = window;
    const result = await ipcRenderer.invoke('renderer:sync-team-git');
    
    if (result.hasChanges) {
      toast.success(`🔄 Team collections updated: ${result.changedFiles.length} files changed`);
    }
    
    return result;
  }

  /**
   * Sync from team server
   */
  async syncFromServer() {
    this.log('info', '📥 Descargando collections del team server...');
    
    // Check if we have team server connection info
    this.log('info', '🔍 Verificando conexión al team server para descarga...');
    this.log('info', '📊 Auth token disponible:', this.authToken ? 'SÍ' : 'NO');
    this.log('info', '📊 Server URL disponible:', this.serverUrl ? 'SÍ' : 'NO');
    this.log('info', '📊 Team info disponible:', this.teamInfo ? 'SÍ' : 'NO');
    
    if (!this.authToken || !this.serverUrl || !this.teamInfo?.teamId) {
      this.log('error', '❌ No team server connection found for sync');
      this.log('error', '❌ Missing:', {
        authToken: !this.authToken,
        serverUrl: !this.serverUrl,
        teamId: !this.teamInfo?.teamId
      });
      throw new Error('No team server connection found');
    }

    const response = await fetch(`${this.serverUrl}/api/team/collections?teamId=${this.teamInfo.teamId}`, {
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      }
    });

    if (!response.ok) {
      throw new Error(`Server sync failed: ${response.statusText}`);
    }

    const serverData = await response.json();
    this.log('info', `📊 Collections del team recibidas: ${serverData.collections.length}`);
    
    // Update Redux store with team collections
    await this.updateLocalStoreWithTeamCollections(serverData.collections);
    
    return serverData;
  }

  /**
   * Update local Redux store with team collections
   */
  async updateLocalStoreWithTeamCollections(teamCollections) {
    try {
      this.log('info', '🔄 Actualizando estado local con team collections...');
      this.log('info', `📊 Team collections a procesar: ${teamCollections.length}`);
      
      // Method 1: Try window.__REDUX_STORE__
      this.log('info', '📝 Método 1: Verificando window.__REDUX_STORE__');
      let store = window.__REDUX_STORE__;
      this.log('info', '📊 Store disponible?', store ? 'SÍ' : 'NO');
      
      if (!store) {
        // Method 2: Try window.store
        this.log('info', '📝 Método 2: Verificando window.store');
        store = window.store;
        this.log('info', '📊 window.store disponible?', store ? 'SÍ' : 'NO');
      }
      
      if (!store) {
        this.log('warn', '❌ Redux store no disponible');
        this.log('info', '🔄 Intentando alternativa: guardar en localStorage');
        
        // Fallback: save to localStorage for now
        const teamCollectionsData = {
          collections: teamCollections,
          lastSync: new Date().toISOString(),
          source: 'team-server'
        };
        
        localStorage.setItem('bruno-team-collections', JSON.stringify(teamCollectionsData));
        this.log('info', '💾 Team collections guardadas en localStorage');
        
        // Try to trigger a custom event for components to listen
        window.dispatchEvent(new CustomEvent('bruno-team-collections-updated', {
          detail: { collections: teamCollections }
        }));
        
        this.log('info', '📡 Evento personalizado disparado: bruno-team-collections-updated');
        return;
      }

      this.log('info', '✅ Redux store encontrado, procesando collections...');
      
      // Import actions dynamically
      const { default: { createCollection, addFolder, addRequest } } = await import('../providers/ReduxStore/slices/collections/actions');
      
      this.log('info', '📦 Acciones de Redux importadas correctamente');

      for (const teamCollection of teamCollections) {
        this.log('info', `🔄 Procesando collection: ${teamCollection.name}`);
        
        try {
          const brunoCollection = this.transformTeamCollectionToBruno(teamCollection);
          
          this.log('info', `📁 Collection transformada: ${brunoCollection.name}`);
          this.log('info', `📊 Requests: ${brunoCollection.items?.length || 0}`);
          
          // Dispatch action to create collection
          store.dispatch(createCollection({
            collectionName: brunoCollection.name,
            collectionFolderName: brunoCollection.name.toLowerCase().replace(/\s+/g, '-'),
            brunoConfig: brunoCollection.brunoConfig || {}
          }));
          
          this.log('info', `✅ Collection '${brunoCollection.name}' añadida a Redux`);
          
        } catch (error) {
          this.log('error', `❌ Error procesando collection '${teamCollection.name}':`, error);
        }
      }
      
      this.log('info', '🎉 Todas las collections procesadas exitosamente');
      
    } catch (error) {
      this.log('error', '❌ Error actualizando estado local:', error);
    }
  }  /**
   * Transform team collection to Bruno collection format
   */
  transformTeamCollectionToBruno(teamCollection) {
    this.log('info', `🔄 Transformando collection: ${teamCollection.name}`);
    this.log('info', `📊 Requests originales: ${teamCollection.requests?.length || 0}`);
    
    const brunoCollection = {
      uid: `team-${teamCollection.id}`,
      name: `[Team] ${teamCollection.name}`,
      pathname: teamCollection.pathname || `/tmp/team-collections/${teamCollection.name.toLowerCase().replace(/\s+/g, '-')}`,
      isTeamCollection: true,
      teamId: this.teamId,
      lastModifiedBy: teamCollection.lastModifiedBy,
      lastModifiedAt: teamCollection.lastModifiedAt,
      version: "1",
      type: "collection",
      items: this.transformRequestsToItems(teamCollection.requests || []),
      environments: teamCollection.environments || [],
      brunoConfig: {
        version: "1",
        name: teamCollection.name,
        type: "collection",
        ignore: ["node_modules", ".git"],
        presets: {
          requestTimeout: 0,
          responseTimeout: 0,
          requestDelayMs: 0
        }
      }
    };
    
    this.log('info', `✅ Collection transformada: ${brunoCollection.name}`);
    this.log('info', `📊 Items Bruno: ${brunoCollection.items?.length || 0}`);
    
    return brunoCollection;
  }

  /**
   * Transform team requests to Bruno items format
   */
  transformRequestsToItems(requests) {
    const items = {};
    
    requests.forEach(request => {
      items[request.uid] = {
        uid: request.uid,
        name: request.name,
        type: request.type || 'http-request',
        request: request.request,
        filename: `${request.name}.bru`
      };
    });

    return items;
  }

  /**
   * Get team collection status
   */
  getStatus() {
    return {
      connected: !!this.config,
      type: this.config?.type,
      autoSyncEnabled: !!this.syncInterval,
      lastSync: this.lastSyncTime
    };
  }

  /**
   * Get current connection status
   */
  getStatus() {
    if (!this.config) {
      return null;
    }

    return {
      connected: Boolean(this.config),
      type: this.config.type,
      teamName: this.config.teamName || this.config.gitUrl,
      lastSync: this.lastSyncTime,
      autoSync: Boolean(this.syncInterval)
    };
  }

  /**
   * Initialize team collections on app start
   */
  async initializeTeamCollections() {
    this.log('info', '🚀 Inicializando team collections...');
    
    try {
      // Check if we have team connection info
      const connectionInfo = this.getConnectionInfo();
      if (!connectionInfo.authToken || !connectionInfo.serverUrl || !connectionInfo.teamInfo) {
        this.log('info', '❌ No hay información de team connection, saltando inicialización');
        return;
      }
      
      // Try to load from localStorage first
      const storedCollections = this.loadTeamCollectionsFromLocalStorage();
      if (storedCollections.length > 0) {
        this.log('info', `📂 Cargadas ${storedCollections.length} team collections desde localStorage`);
        this.addCollectionsToSidebar(storedCollections);
      }
      
      // Start auto-sync if connected
      this.startAutoSync();
      
    } catch (error) {
      this.log('error', '❌ Error inicializando team collections:', error);
    }
  }

  /**
   * Load team collections from localStorage
   */
  loadTeamCollectionsFromLocalStorage() {
    try {
      const stored = localStorage.getItem('bruno-team-collections');
      if (stored) {
        const data = JSON.parse(stored);
        const collections = data.collections || data; // Handle both old and new formats
        this.log('info', `📂 Team collections cargadas desde localStorage: ${collections.length}`);
        return Array.isArray(collections) ? collections : [];
      }
    } catch (error) {
      this.log('error', '❌ Error cargando desde localStorage:', error);
    }
    return [];
  }

  /**
   * Add collections to sidebar (without Redux for now)
   */
  addCollectionsToSidebar(teamCollections) {
    try {
      this.log('info', '📋 Añadiendo collections al sidebar...');
      
      // Store current team collections for sidebar display
      window.brunoTeamCollections = teamCollections.map(collection => ({
        id: collection.id,
        name: collection.name,
        type: 'team-collection',
        isTeamCollection: true,
        requests: collection.requests || [],
        lastModifiedBy: collection.lastModifiedBy,
        lastModifiedAt: collection.lastModifiedAt
      }));
      
      // Dispatch event for UI components
      window.dispatchEvent(new CustomEvent('bruno-team-collections-loaded', {
        detail: { collections: window.brunoTeamCollections }
      }));
      
      this.log('info', `✅ ${teamCollections.length} team collections añadidas al sidebar`);
      
    } catch (error) {
      this.log('error', '❌ Error añadiendo collections al sidebar:', error);
    }
  }

  /**
   * Disconnect from team
   */
  disconnect() {
    this.stopAutoSync();
    this.config = null;
    this.authToken = null;
    this.serverUrl = null;
    this.teamId = null;
    this.lastSyncTime = null;
    toast.success('Disconnected from team collections');
  }
}

// Singleton instance
export const teamCollectionService = new TeamCollectionService();

export default teamCollectionService;

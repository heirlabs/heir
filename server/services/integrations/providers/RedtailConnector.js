/**
 * Redtail CRM Connector
 * 
 * Implements API access for Redtail CRM.
 * Supports contacts, notes, and tasks.
 * 
 * Note: Redtail uses API key authentication, not OAuth.
 */
import BaseConnector from '../BaseConnector.js';
import crypto from 'crypto';

class RedtailConnector extends BaseConnector {
  constructor() {
    super('redtail');
    this.baseUrl = 'https://api2.redtailtechnology.com/crm/v1/rest';
  }
  
  getClientId() {
    return process.env.REDTAIL_API_KEY;
  }
  
  getClientSecret() {
    return process.env.REDTAIL_USER_KEY;
  }
  
  isAvailable() {
    return !!this.getClientId();
  }
  
  getSupportedFeatures() {
    return ['contacts', 'notes', 'tasks', 'activities'];
  }
  
  /**
   * Redtail uses Basic Auth with API key
   * Override API request to use proper auth
   */
  async apiRequest({ method, url, credential, body, headers = {}, query = {} }) {
    // For Redtail, we use the API key stored in the credential
    const apiKey = credential.getAccessToken();
    const userKey = credential.providerData?.userKey || this.getClientSecret();
    
    // Redtail uses Basic Auth: base64(apiKey:userKey)
    const authString = Buffer.from(`${apiKey}:${userKey}`).toString('base64');
    
    const requestUrl = new URL(url.startsWith('http') ? url : `${this.baseUrl}${url}`);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) {
        requestUrl.searchParams.set(key, value);
      }
    }
    
    const requestHeaders = {
      'Authorization': `Basic ${authString}`,
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...headers
    };
    
    const response = await fetch(requestUrl.toString(), {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      this.logger.error('Redtail API request failed', { 
        method, 
        url: requestUrl.toString(), 
        status: response.status,
        error: errorText 
      });
      throw new Error(`API request failed: ${response.status}`);
    }
    
    const text = await response.text();
    if (!text) return null;
    
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  
  /**
   * For API key auth, we generate a "token" from the user's API key
   */
  async exchangeCodeForTokens({ code, redirectUri, oauthConfig }) {
    // For Redtail, the "code" is actually the user's API key
    // This is a simplified flow for API key authentication
    return {
      access_token: code,
      refresh_token: null,
      expires_in: null, // API keys don't expire
      token_type: 'ApiKey',
      scope: 'all'
    };
  }
  
  /**
   * Fetch entity data from Redtail
   */
  async fetchEntity({ entity, connection, credential, page, limit, query }) {
    const entityMap = {
      contacts: this.fetchContacts.bind(this),
      notes: this.fetchNotes.bind(this),
      tasks: this.fetchTasks.bind(this),
      activities: this.fetchActivities.bind(this)
    };
    
    const handler = entityMap[entity];
    if (!handler) {
      throw new Error(`Entity '${entity}' not supported for Redtail`);
    }
    
    return handler({ credential, page, limit, query });
  }
  
  async fetchContacts({ credential, page, limit, query }) {
    const result = await this.apiRequest({
      method: 'GET',
      url: '/contacts',
      credential,
      query: {
        page,
        page_size: limit,
        search: query || undefined
      }
    });
    
    const contacts = result?.contacts || [];
    
    return {
      records: contacts.map(c => this.mapContactToHeir(c)),
      total: result?.meta?.total_records || contacts.length,
      hasMore: contacts.length === limit
    };
  }
  
  async fetchNotes({ credential, page, limit }) {
    const result = await this.apiRequest({
      method: 'GET',
      url: '/notes',
      credential,
      query: {
        page,
        page_size: limit
      }
    });
    
    const notes = result?.notes || [];
    
    return {
      records: notes.map(n => this.mapNoteToHeir(n)),
      total: result?.meta?.total_records || notes.length,
      hasMore: notes.length === limit
    };
  }
  
  async fetchTasks({ credential, page, limit }) {
    const result = await this.apiRequest({
      method: 'GET',
      url: '/activities',
      credential,
      query: {
        page,
        page_size: limit,
        type: 'task'
      }
    });
    
    const tasks = result?.activities || [];
    
    return {
      records: tasks.map(t => this.mapTaskToHeir(t)),
      total: result?.meta?.total_records || tasks.length,
      hasMore: tasks.length === limit
    };
  }
  
  async fetchActivities({ credential, page, limit }) {
    const result = await this.apiRequest({
      method: 'GET',
      url: '/activities',
      credential,
      query: {
        page,
        page_size: limit
      }
    });
    
    const activities = result?.activities || [];
    
    return {
      records: activities.map(a => this.mapActivityToHeir(a)),
      total: result?.meta?.total_records || activities.length,
      hasMore: activities.length === limit
    };
  }
  
  /**
   * Perform sync operation
   */
  async performSync({ connection, credential, syncRun, entities, syncType }) {
    try {
      for (const entity of entities) {
        await syncRun.updateProgress({ currentEntity: entity, percentComplete: 0 });
        
        let page = 1;
        const limit = 100;
        let hasMore = true;
        let results = { fetched: 0, created: 0, updated: 0, skipped: 0, errors: 0 };
        
        while (hasMore) {
          const data = await this.fetchEntity({
            entity,
            connection,
            credential,
            page,
            limit
          });
          
          results.fetched += data.records.length;
          results.created += data.records.length;
          
          hasMore = data.hasMore;
          page++;
          
          await syncRun.recordApiCall();
        }
        
        await syncRun.addEntityResults(entity, results);
      }
      
      await syncRun.complete('success');
      await connection.recordSyncResult(true, syncRun.summary);
      
    } catch (error) {
      this.logger.error('Sync failed', { error: error.message });
      await syncRun.complete('failed', { error });
      await connection.recordSyncResult(false, {}, error.message);
      throw error;
    }
  }
  
  // Mapping functions
  mapContactToHeir(contact) {
    return {
      id: contact.id,
      source: 'redtail',
      sourceId: contact.id?.toString(),
      firstName: contact.first_name,
      lastName: contact.last_name,
      email: contact.email,
      phone: contact.phone,
      company: contact.company_name,
      address: contact.address ? {
        street: contact.address.street,
        city: contact.address.city,
        state: contact.address.state,
        postalCode: contact.address.zip,
        country: contact.address.country
      } : null,
      metadata: {
        type: contact.type,
        status: contact.status,
        category: contact.category
      },
      createdAt: contact.created_at,
      updatedAt: contact.updated_at
    };
  }
  
  mapNoteToHeir(note) {
    return {
      id: note.id,
      source: 'redtail',
      sourceId: note.id?.toString(),
      content: note.body || note.note,
      contactId: note.contact_id,
      category: note.category,
      createdAt: note.created_at,
      updatedAt: note.updated_at
    };
  }
  
  mapTaskToHeir(task) {
    return {
      id: task.id,
      source: 'redtail',
      sourceId: task.id?.toString(),
      subject: task.subject || task.description,
      description: task.notes,
      status: task.completed ? 'completed' : 'pending',
      dueDate: task.due_date,
      contactId: task.contact_id,
      priority: task.priority,
      createdAt: task.created_at,
      updatedAt: task.updated_at
    };
  }
  
  mapActivityToHeir(activity) {
    return {
      id: activity.id,
      source: 'redtail',
      sourceId: activity.id?.toString(),
      type: activity.type,
      subject: activity.subject,
      description: activity.description,
      contactId: activity.contact_id,
      date: activity.activity_date,
      completed: activity.completed,
      createdAt: activity.created_at,
      updatedAt: activity.updated_at
    };
  }
}

export default RedtailConnector;

/**
 * Wealthbox CRM Connector
 * 
 * Implements OAuth and data sync for Wealthbox CRM.
 * Supports contacts, households, notes, and tasks.
 */
import BaseConnector from '../BaseConnector.js';

class WealthboxConnector extends BaseConnector {
  constructor() {
    super('wealthbox');
    this.baseUrl = 'https://api.crmworkspace.com/v1';
  }
  
  getClientId() {
    return process.env.WEALTHBOX_CLIENT_ID;
  }
  
  getClientSecret() {
    return process.env.WEALTHBOX_CLIENT_SECRET;
  }
  
  isAvailable() {
    return !!this.getClientId() && !!this.getClientSecret();
  }
  
  getSupportedFeatures() {
    return ['contacts', 'households', 'notes', 'tasks'];
  }
  
  /**
   * Build authorization URL for Wealthbox
   */
  buildAuthorizationUrl({ oauthConfig, redirectUri, state, scopes }) {
    const url = new URL('https://app.crmworkspace.com/oauth/authorize');
    
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', this.getClientId());
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('state', state);
    
    return url.toString();
  }
  
  /**
   * Fetch entity data from Wealthbox
   */
  async fetchEntity({ entity, connection, credential, page, limit, query }) {
    const entityMap = {
      contacts: this.fetchContacts.bind(this),
      households: this.fetchHouseholds.bind(this),
      notes: this.fetchNotes.bind(this),
      tasks: this.fetchTasks.bind(this)
    };
    
    const handler = entityMap[entity];
    if (!handler) {
      throw new Error(`Entity '${entity}' not supported for Wealthbox`);
    }
    
    return handler({ credential, page, limit, query });
  }
  
  async fetchContacts({ credential, page, limit, query }) {
    const params = {
      page,
      per_page: limit
    };
    
    if (query) {
      params.q = query;
    }
    
    const url = `${this.baseUrl}/contacts`;
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential,
      query: params
    });
    
    return {
      records: (result.contacts || []).map(c => this.mapContactToHeir(c)),
      total: result.meta?.total_count || result.contacts?.length || 0,
      hasMore: result.meta?.total_pages > page
    };
  }
  
  async fetchHouseholds({ credential, page, limit }) {
    const url = `${this.baseUrl}/households`;
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential,
      query: { page, per_page: limit }
    });
    
    return {
      records: (result.households || []).map(h => this.mapHouseholdToHeir(h)),
      total: result.meta?.total_count || result.households?.length || 0,
      hasMore: result.meta?.total_pages > page
    };
  }
  
  async fetchNotes({ credential, page, limit }) {
    const url = `${this.baseUrl}/notes`;
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential,
      query: { page, per_page: limit }
    });
    
    return {
      records: (result.notes || []).map(n => this.mapNoteToHeir(n)),
      total: result.meta?.total_count || result.notes?.length || 0,
      hasMore: result.meta?.total_pages > page
    };
  }
  
  async fetchTasks({ credential, page, limit }) {
    const url = `${this.baseUrl}/tasks`;
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential,
      query: { page, per_page: limit }
    });
    
    return {
      records: (result.tasks || []).map(t => this.mapTaskToHeir(t)),
      total: result.meta?.total_count || result.tasks?.length || 0,
      hasMore: result.meta?.total_pages > page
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
      source: 'wealthbox',
      sourceId: contact.id?.toString(),
      firstName: contact.first_name,
      lastName: contact.last_name,
      email: contact.email_addresses?.[0]?.address,
      phone: contact.phone_numbers?.[0]?.address,
      title: contact.job_title,
      company: contact.company,
      householdId: contact.household_id,
      address: contact.street_addresses?.[0] ? {
        street: contact.street_addresses[0].street_line_1,
        city: contact.street_addresses[0].city,
        state: contact.street_addresses[0].state,
        postalCode: contact.street_addresses[0].zip,
        country: contact.street_addresses[0].country
      } : null,
      metadata: {
        type: contact.type,
        status: contact.status,
        tags: contact.tags
      },
      createdAt: contact.created_at,
      updatedAt: contact.updated_at
    };
  }
  
  mapHouseholdToHeir(household) {
    return {
      id: household.id,
      source: 'wealthbox',
      sourceId: household.id?.toString(),
      name: household.name,
      memberCount: household.members?.length || 0,
      members: household.members?.map(m => ({
        contactId: m.id,
        role: m.role
      })) || [],
      metadata: {
        tags: household.tags
      },
      createdAt: household.created_at,
      updatedAt: household.updated_at
    };
  }
  
  mapNoteToHeir(note) {
    return {
      id: note.id,
      source: 'wealthbox',
      sourceId: note.id?.toString(),
      content: note.content,
      linkedContacts: note.linked_contacts?.map(c => c.id) || [],
      ownerId: note.owner_id,
      createdAt: note.created_at,
      updatedAt: note.updated_at
    };
  }
  
  mapTaskToHeir(task) {
    return {
      id: task.id,
      source: 'wealthbox',
      sourceId: task.id?.toString(),
      subject: task.name,
      description: task.description,
      status: task.complete ? 'completed' : 'pending',
      dueDate: task.due_date,
      linkedContacts: task.linked_contacts?.map(c => c.id) || [],
      assigneeId: task.assigned_to_id,
      createdAt: task.created_at,
      updatedAt: task.updated_at
    };
  }
}

export default WealthboxConnector;

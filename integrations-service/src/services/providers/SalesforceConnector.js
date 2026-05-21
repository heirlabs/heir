/**
 * Salesforce CRM Connector
 * 
 * Implements OAuth and data sync for Salesforce CRM.
 * Supports contacts, accounts, opportunities, and notes.
 */
import BaseConnector from '../BaseConnector.js';
import SyncedContact from '../../models/SyncedContact.js';

class SalesforceConnector extends BaseConnector {
  constructor() {
    super('salesforce');
    this.apiVersion = 'v59.0';
  }
  
  getClientId() {
    return process.env.SALESFORCE_CLIENT_ID;
  }
  
  getClientSecret() {
    return process.env.SALESFORCE_CLIENT_SECRET;
  }
  
  isAvailable() {
    return !!this.getClientId() && !!this.getClientSecret();
  }
  
  getSupportedFeatures() {
    return ['contacts', 'accounts', 'notes', 'tasks', 'opportunities'];
  }
  
  /**
   * Override to handle Salesforce-specific token response
   */
  normalizeTokenResponse(tokens) {
    return {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_in: tokens.expires_in || 7200, // Salesforce default is 2 hours
      token_type: tokens.token_type || 'Bearer',
      scope: tokens.scope,
      instance_url: tokens.instance_url, // Salesforce-specific
      id: tokens.id, // Salesforce user ID URL
      metadata: {
        issued_at: tokens.issued_at,
        signature: tokens.signature
      }
    };
  }
  
  /**
   * Build API URL for Salesforce instance
   */
  buildApiUrl(instanceUrl, path) {
    return `${instanceUrl}/services/data/${this.apiVersion}${path}`;
  }
  
  /**
   * Fetch entity data from Salesforce
   */
  async fetchEntity({ entity, connection, credential, page, limit, query }) {
    const instanceUrl = connection.config.instanceUrl || credential.providerData.instanceUrl;
    
    if (!instanceUrl) {
      throw new Error('Salesforce instance URL not found');
    }
    
    const entityMap = {
      contacts: this.fetchContacts.bind(this),
      accounts: this.fetchAccounts.bind(this),
      notes: this.fetchNotes.bind(this),
      tasks: this.fetchTasks.bind(this),
      opportunities: this.fetchOpportunities.bind(this)
    };
    
    const handler = entityMap[entity];
    if (!handler) {
      throw new Error(`Entity '${entity}' not supported for Salesforce`);
    }
    
    return handler({ instanceUrl, credential, page, limit, query });
  }
  
  async fetchContacts({ instanceUrl, credential, page, limit, query }) {
    const offset = (page - 1) * limit;
    
    // Build SOQL query
    let soql = `SELECT Id, FirstName, LastName, Email, Phone, MailingAddress, 
                       AccountId, Account.Name, Title, Department, 
                       CreatedDate, LastModifiedDate
                FROM Contact`;
    
    if (query) {
      soql += ` WHERE Name LIKE '%${query}%' OR Email LIKE '%${query}%'`;
    }
    
    soql += ` ORDER BY LastModifiedDate DESC LIMIT ${limit} OFFSET ${offset}`;
    
    const url = this.buildApiUrl(instanceUrl, `/query?q=${encodeURIComponent(soql)}`);
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential
    });
    
    return {
      records: result.records.map(r => this.mapContactToHeir(r)),
      total: result.totalSize,
      hasMore: !result.done
    };
  }
  
  async fetchAccounts({ instanceUrl, credential, page, limit, query }) {
    const offset = (page - 1) * limit;
    
    let soql = `SELECT Id, Name, Type, Industry, Phone, Website, 
                       BillingAddress, Description,
                       CreatedDate, LastModifiedDate
                FROM Account`;
    
    if (query) {
      soql += ` WHERE Name LIKE '%${query}%'`;
    }
    
    soql += ` ORDER BY LastModifiedDate DESC LIMIT ${limit} OFFSET ${offset}`;
    
    const url = this.buildApiUrl(instanceUrl, `/query?q=${encodeURIComponent(soql)}`);
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential
    });
    
    return {
      records: result.records.map(r => this.mapAccountToHeir(r)),
      total: result.totalSize,
      hasMore: !result.done
    };
  }
  
  async fetchNotes({ instanceUrl, credential, page, limit }) {
    const offset = (page - 1) * limit;
    
    const soql = `SELECT Id, Title, Body, ParentId, OwnerId, 
                         CreatedDate, LastModifiedDate
                  FROM Note
                  ORDER BY LastModifiedDate DESC LIMIT ${limit} OFFSET ${offset}`;
    
    const url = this.buildApiUrl(instanceUrl, `/query?q=${encodeURIComponent(soql)}`);
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential
    });
    
    return {
      records: result.records.map(r => this.mapNoteToHeir(r)),
      total: result.totalSize,
      hasMore: !result.done
    };
  }
  
  async fetchTasks({ instanceUrl, credential, page, limit }) {
    const offset = (page - 1) * limit;
    
    const soql = `SELECT Id, Subject, Description, Status, Priority,
                         ActivityDate, WhoId, WhatId, OwnerId,
                         CreatedDate, LastModifiedDate
                  FROM Task
                  ORDER BY LastModifiedDate DESC LIMIT ${limit} OFFSET ${offset}`;
    
    const url = this.buildApiUrl(instanceUrl, `/query?q=${encodeURIComponent(soql)}`);
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential
    });
    
    return {
      records: result.records.map(r => this.mapTaskToHeir(r)),
      total: result.totalSize,
      hasMore: !result.done
    };
  }
  
  async fetchOpportunities({ instanceUrl, credential, page, limit }) {
    const offset = (page - 1) * limit;
    
    const soql = `SELECT Id, Name, Amount, StageName, CloseDate,
                         AccountId, Account.Name, Description,
                         CreatedDate, LastModifiedDate
                  FROM Opportunity
                  ORDER BY LastModifiedDate DESC LIMIT ${limit} OFFSET ${offset}`;
    
    const url = this.buildApiUrl(instanceUrl, `/query?q=${encodeURIComponent(soql)}`);
    
    const result = await this.apiRequest({
      method: 'GET',
      url,
      credential
    });
    
    return {
      records: result.records.map(r => this.mapOpportunityToHeir(r)),
      total: result.totalSize,
      hasMore: !result.done
    };
  }
  
  /**
   * Perform sync operation
   */
  async performSync({ connection, credential, syncRun, entities, syncType }) {
    const instanceUrl = connection.config.instanceUrl || credential.providerData.instanceUrl;
    
    try {
      for (const entity of entities) {
        await syncRun.updateProgress({ currentEntity: entity, percentComplete: 0 });
        
        let page = 1;
        const limit = 200; // Salesforce batch size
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
          
          // Process and sync each batch of records
          if (entity === 'Contact') {
            const mappedContacts = data.records.map(record => this.mapContactToHeir(record));
            const syncResults = await SyncedContact.bulkSync(
              mappedContacts, 
              connection.userId, 
              'salesforce'
            );
            
            results.created += syncResults.created;
            results.updated += syncResults.updated;
            results.conflicts += syncResults.conflicts || 0;
            results.errors += syncResults.errors || 0;
            
          } else if (entity === 'Account') {
            // For accounts, we'll store as metadata on contacts or as separate entities
            const mappedAccounts = data.records.map(record => this.mapAccountToHeir(record));
            
            // Store accounts as enriched data on existing contacts
            for (const account of mappedAccounts) {
              await SyncedContact.updateMany(
                {
                  userId: connection.userId,
                  companyId: account.sourceId,
                  source: 'salesforce'
                },
                {
                  $set: {
                    company: account.name,
                    'metadata.accountType': account.type,
                    'metadata.accountIndustry': account.industry,
                    'metadata.accountWebsite': account.website
                  }
                }
              );
            }
            results.updated += mappedAccounts.length;
            
          } else if (entity === 'Lead') {
            // Convert leads to contacts with 'prospect' category
            const mappedLeads = data.records.map(record => ({
              ...this.mapLeadToHeir(record),
              category: 'prospect'
            }));
            
            const syncResults = await SyncedContact.bulkSync(
              mappedLeads,
              connection.userId,
              'salesforce'
            );
            
            results.created += syncResults.created;
            results.updated += syncResults.updated;
            results.conflicts += syncResults.conflicts || 0;
            
          } else if (entity === 'Note' || entity === 'Task') {
            // Add notes and tasks to existing contacts
            for (const record of data.records) {
              const mapped = entity === 'Note' 
                ? this.mapNoteToHeir(record)
                : this.mapTaskToHeir(record);
                
              if (mapped.parentId) {
                await SyncedContact.findOneAndUpdate(
                  {
                    userId: connection.userId,
                    sourceId: mapped.parentId,
                    source: 'salesforce'
                  },
                  {
                    $push: {
                      notes: {
                        content: mapped.content || mapped.subject,
                        createdAt: mapped.createdAt,
                        author: 'Salesforce Sync'
                      }
                    }
                  }
                );
                results.updated++;
              }
            }
          }
          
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
      sourceId: contact.Id,
      firstName: contact.FirstName || '',
      lastName: contact.LastName || '',
      email: contact.Email,
      phone: contact.Phone,
      title: contact.Title,
      company: contact.Account?.Name,
      companyId: contact.AccountId,
      address: contact.MailingAddress ? {
        street: contact.MailingAddress.street,
        city: contact.MailingAddress.city,
        state: contact.MailingAddress.state,
        postalCode: contact.MailingAddress.postalCode,
        country: contact.MailingAddress.country
      } : null,
      metadata: {
        department: contact.Department,
        leadSource: contact.LeadSource,
        birthdate: contact.Birthdate,
        description: contact.Description,
        doNotCall: contact.DoNotCall,
        hasOptedOutOfEmail: contact.HasOptedOutOfEmail,
        ownerId: contact.OwnerId,
        reportsToId: contact.ReportsToId
      },
      sourceCreatedAt: contact.CreatedDate,
      sourceUpdatedAt: contact.LastModifiedDate
    };
  }
  
  mapAccountToHeir(account) {
    return {
      id: account.Id,
      source: 'salesforce',
      sourceId: account.Id,
      name: account.Name,
      type: account.Type,
      industry: account.Industry,
      phone: account.Phone,
      website: account.Website,
      description: account.Description,
      address: account.BillingAddress ? {
        street: account.BillingAddress.street,
        city: account.BillingAddress.city,
        state: account.BillingAddress.state,
        postalCode: account.BillingAddress.postalCode,
        country: account.BillingAddress.country
      } : null,
      createdAt: account.CreatedDate,
      updatedAt: account.LastModifiedDate
    };
  }
  
  mapLeadToHeir(lead) {
    return {
      id: lead.Id,
      source: 'salesforce',
      sourceId: lead.Id,
      firstName: lead.FirstName,
      lastName: lead.LastName,
      email: lead.Email,
      phone: lead.Phone,
      title: lead.Title,
      company: lead.Company,
      address: {
        street: lead.Street,
        city: lead.City,
        state: lead.State,
        postalCode: lead.PostalCode,
        country: lead.Country
      },
      metadata: {
        leadSource: lead.LeadSource,
        status: lead.Status,
        rating: lead.Rating,
        industry: lead.Industry,
        annualRevenue: lead.AnnualRevenue,
        numberOfEmployees: lead.NumberOfEmployees,
        website: lead.Website,
        description: lead.Description
      },
      sourceCreatedAt: lead.CreatedDate,
      sourceUpdatedAt: lead.LastModifiedDate
    };
  }
  
  mapNoteToHeir(note) {
    return {
      id: note.Id,
      source: 'salesforce',
      sourceId: note.Id,
      title: note.Title,
      content: note.Body,
      parentId: note.ParentId,
      ownerId: note.OwnerId,
      createdAt: note.CreatedDate,
      updatedAt: note.LastModifiedDate
    };
  }
  
  mapTaskToHeir(task) {
    return {
      id: task.Id,
      source: 'salesforce',
      sourceId: task.Id,
      subject: task.Subject,
      description: task.Description,
      status: task.Status,
      priority: task.Priority,
      dueDate: task.ActivityDate,
      relatedContactId: task.WhoId,
      relatedAccountId: task.WhatId,
      ownerId: task.OwnerId,
      createdAt: task.CreatedDate,
      updatedAt: task.LastModifiedDate
    };
  }
  
  mapOpportunityToHeir(opp) {
    return {
      id: opp.Id,
      source: 'salesforce',
      sourceId: opp.Id,
      name: opp.Name,
      amount: opp.Amount,
      stage: opp.StageName,
      closeDate: opp.CloseDate,
      accountId: opp.AccountId,
      accountName: opp.Account?.Name,
      description: opp.Description,
      createdAt: opp.CreatedDate,
      updatedAt: opp.LastModifiedDate
    };
  }
}

export default SalesforceConnector;

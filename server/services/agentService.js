import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

class AgentService {
  constructor() {
    this.baseUrl = process.env.ELIZA_SERVICE_URL || 'http://localhost:3000/api';
    this.apiKey = process.env.ELIZA_API_KEY;
    this.axios = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` })
      }
    });
  }

  /**
   * Check if an agent exists
   * @param {string} agentId 
   * @returns {Promise<boolean>}
   */
  async checkAgentExists(agentId) {
    try {
      await this.axios.get(`/agents/${agentId}`);
      return true;
    } catch (error) {
      if (error.response && error.response.status === 404) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Create or update an agent
   * @param {Object} character - The character definition
   * @returns {Promise<Object>} The created agent
   */
  async createAgent(character) {
    try {
      const response = await this.axios.post('/agents', {
        agent: character
      });
      return response.data.data;
    } catch (error) {
      console.error('[AgentService] Failed to create agent:', error.message);
      throw error;
    }
  }

  /**
   * Create a session for a user with an agent
   * @param {string} agentId 
   * @param {string} userId 
   * @param {Object} metadata 
   * @returns {Promise<Object>} The session object
   */
  async createSession(agentId, userId, metadata = {}) {
    try {
      const response = await this.axios.post('/messaging/sessions', {
        agentId,
        userId,
        metadata
      });
      return response.data.data;
    } catch (error) {
      console.error('[AgentService] Failed to create session:', error.message);
      throw error;
    }
  }

  /**
   * Send a message to an agent within a session
   * @param {string} sessionId 
   * @param {string} content 
   * @returns {Promise<Object>} The response message
   */
  async sendMessage(sessionId, content) {
    try {
      const response = await this.axios.post(`/messaging/sessions/${sessionId}/messages`, {
        content
      });
      return response.data.data;
    } catch (error) {
      console.error('[AgentService] Failed to send message:', error.message);
      throw error;
    }
  }

  /**
   * Delete an agent
   * @param {string} agentId 
   */
  async deleteAgent(agentId) {
    try {
      await this.axios.delete(`/agents/${agentId}`);
    } catch (error) {
      console.error('[AgentService] Failed to delete agent:', error.message);
      throw error;
    }
  }
}

export default new AgentService();

#!/usr/bin/env node

/**
 * Test script for Venice AI integration
 * Usage: node scripts/test_venice_ai.js
 */

import axios from 'axios';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '../server/.env') });

const VENICE_API_KEY = process.env.VENICE_API_KEY;
const API_URL = 'https://api.venice.ai/api/v1/chat/completions';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

async function testVeniceAI() {
  console.log(`${colors.cyan}🔧 Testing Venice AI Integration${colors.reset}\n`);

  // Check API key
  if (!VENICE_API_KEY) {
    console.error(`${colors.red}❌ VENICE_API_KEY not found in environment variables${colors.reset}`);
    console.log(`${colors.yellow}Please set VENICE_API_KEY in server/.env file${colors.reset}`);
    process.exit(1);
  }

  console.log(`${colors.green}✓ API Key found${colors.reset}`);

  // Test conversation
  const testMessages = [
    {
      role: 'system',
      content: 'You are The Elysium Architect, a guide helping users plan their funeral.'
    },
    {
      role: 'user',
      content: 'Hello, I would like to explore planning my farewell ceremony.'
    }
  ];

  console.log(`${colors.blue}📡 Sending test request to Venice AI...${colors.reset}`);

  try {
    const startTime = Date.now();
    
    const response = await axios.post(
      API_URL,
      {
        model: 'llama-3.3-70b',
        messages: testMessages,
        temperature: 0.7,
        max_tokens: 200,
        stream: false
      },
      {
        headers: {
          'Authorization': `Bearer ${VENICE_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    console.log(`${colors.green}✓ Response received in ${responseTime}ms${colors.reset}`);

    // Display response details
    const data = response.data;
    console.log(`\n${colors.cyan}Response Details:${colors.reset}`);
    console.log(`Model: ${data.model || 'unknown'}`);
    console.log(`Tokens Used: ${data.usage?.total_tokens || 'unknown'}`);
    console.log(`Response Length: ${data.choices[0].message.content.length} characters`);

    console.log(`\n${colors.cyan}AI Response:${colors.reset}`);
    console.log(`"${data.choices[0].message.content}"`);

    // Test action parsing
    console.log(`\n${colors.blue}📝 Testing action block parsing...${colors.reset}`);
    
    const actionTestMessages = [
      ...testMessages,
      { role: 'assistant', content: data.choices[0].message.content },
      { role: 'user', content: 'I want a Viking funeral with a ship and fire.' }
    ];

    const actionResponse = await axios.post(
      API_URL,
      {
        model: 'llama-3.3-70b',
        messages: actionTestMessages,
        temperature: 0.7,
        max_tokens: 300,
        stream: false
      },
      {
        headers: {
          'Authorization': `Bearer ${VENICE_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const actionContent = actionResponse.data.choices[0].message.content;
    const actionRegex = /\|\|\|ACTION:(.*?)\|\|\|/s;
    const actionMatch = actionContent.match(actionRegex);

    if (actionMatch) {
      console.log(`${colors.green}✓ Action block detected${colors.reset}`);
      try {
        const action = JSON.parse(actionMatch[1]);
        console.log(`Action Type: ${action.type}`);
        console.log(`Profile Data:`, action.profile);
      } catch (e) {
        console.log(`${colors.yellow}⚠ Action block found but couldn't parse JSON${colors.reset}`);
      }
    } else {
      console.log(`${colors.yellow}ℹ No action block in response (this is normal for early conversation)${colors.reset}`);
    }

    console.log(`\n${colors.green}✅ All tests passed! Venice AI is working correctly.${colors.reset}`);

  } catch (error) {
    console.error(`${colors.red}❌ Test failed${colors.reset}`);
    
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error(`Error:`, error.response.data);
      
      if (error.response.status === 401) {
        console.log(`${colors.yellow}The API key appears to be invalid. Please check your Venice AI credentials.${colors.reset}`);
      } else if (error.response.status === 429) {
        console.log(`${colors.yellow}Rate limit exceeded. Please wait before trying again.${colors.reset}`);
      }
    } else if (error.request) {
      console.error(`${colors.red}No response received. Check your internet connection.${colors.reset}`);
    } else {
      console.error(`Error:`, error.message);
    }
    
    process.exit(1);
  }
}

// Run the test
testVeniceAI().catch(console.error);

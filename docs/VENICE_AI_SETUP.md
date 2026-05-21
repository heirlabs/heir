# Venice AI Integration for Elysium Experience

## Overview
The Elysium Experience uses Venice AI to power "The Elysium Architect" - an empathetic AI guide that helps users plan their own funeral through conversational interaction.

## Setup Instructions

### 1. Obtain Venice AI API Key

1. Visit [Venice AI](https://venice.ai) and create an account
2. Navigate to the API section in your dashboard
3. Generate a new API key
4. Copy the API key for use in configuration

### 2. Configure Environment Variables

Create a `.env` file in the `server/` directory:

```bash
# Venice AI Configuration
VENICE_API_KEY=your_venice_api_key_here

# Server Port
PORT=3001

# MongoDB (optional, for storing conversations)
MONGODB_URI=mongodb://localhost:27017/heir
```

### 3. Install Dependencies

Ensure all required packages are installed:

```bash
# In the root directory
npm install

# In the server directory
cd server
npm install
```

### 4. Start the Services

```bash
# Start the backend server (from server directory)
npm start

# Start the frontend (from root directory)
npm run dev
```

## Venice AI Configuration

### Current Model Settings

The Elysium Experience is configured to use:
- **Model**: `llama-3.3-70b` - A powerful language model for nuanced conversation
- **Temperature**: `0.7` - Balanced between creativity and consistency
- **Max Tokens**: `1000` - Sufficient for detailed responses
- **Stream**: `false` - Complete responses for better action parsing

### System Prompt

The AI is configured with a detailed system prompt that establishes:
- **Persona**: "The Elysium Architect" - calm, supportive, empathetic
- **Objective**: Gather user preferences about beliefs, body handling, atmosphere, and cultural elements
- **Behavior**: Ask one thoughtful question at a time, cross-reference cultural traditions
- **Actions**: Trigger visual sandbox when profile is complete

## API Endpoints

### POST `/api/elysium`

Handles conversation with the AI guide.

**Request Body:**
```json
{
  "messages": [
    { "role": "user", "content": "User message" },
    { "role": "assistant", "content": "AI response" }
  ],
  "userContext": {
    "timestamp": "2024-01-01T00:00:00Z",
    "sessionId": "elysium-xxx-xxx"
  }
}
```

**Response:**
```json
{
  "message": {
    "role": "assistant",
    "content": "AI response with optional |||ACTION:{...}||| block"
  }
}
```

## Features

### 1. Conversational Flow
- Gradual information gathering
- Cultural tradition recognition
- Empathetic responses
- Profile building

### 2. Action System
When the AI has gathered sufficient information, it appends an action block:
```
|||ACTION:{"type": "COMPLETE_PROFILE", "profile": {...}}|||
```

### 3. Session Management
- Sessions tracked via `sessionStorage`
- Conversation history maintained
- Profile data persisted

### 4. Error Handling
- Graceful fallbacks for API failures
- User-friendly error messages
- Connection status indicators

## Customization Options

### 1. Adjust AI Behavior
Modify the system prompt in `server/routes/elysium.js`:
```javascript
const SYSTEM_PROMPT_BASE = `Your custom prompt here...`;
```

### 2. Change Model
Update the model in the API call:
```javascript
model: "llama-3.3-70b" // or other Venice AI models
```

### 3. Modify Temperature
Adjust creativity level (0 = deterministic, 1 = creative):
```javascript
temperature: 0.7
```

## Troubleshooting

### Common Issues

1. **"VENICE_API_KEY missing" error**
   - Ensure `.env` file exists in `server/` directory
   - Verify API key is correctly set
   - Restart the server after adding environment variables

2. **Connection timeouts**
   - Check Venice AI service status
   - Verify network connectivity
   - Increase timeout in configuration

3. **Unexpected AI responses**
   - Review conversation history for context issues
   - Check if action blocks are properly formatted
   - Verify system prompt is complete

### Debug Mode

Enable debug logging in the server:
```javascript
// In server/routes/elysium.js
console.log('Venice AI Request:', { model, messages, temperature });
console.log('Venice AI Response:', response.data);
```

## Best Practices

1. **Rate Limiting**: Implement rate limiting to prevent API abuse
2. **Caching**: Consider caching common responses
3. **Monitoring**: Log API usage and response times
4. **Fallbacks**: Have fallback responses for API failures
5. **Security**: Never expose API keys in frontend code

## Future Enhancements

- [ ] Streaming responses for real-time feel
- [ ] Multi-language support
- [ ] Voice input/output integration
- [ ] Conversation history persistence
- [ ] Advanced profile analytics
- [ ] Integration with GPT-4 or Claude as alternatives

## Support

For Venice AI specific issues:
- Documentation: https://docs.venice.ai
- Support: support@venice.ai

For Elysium Experience issues:
- Create an issue in the repository
- Contact the development team

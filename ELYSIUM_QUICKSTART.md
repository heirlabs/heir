# 🚀 Elysium Experience Quick Start

## The Issue
You're seeing "I apologize, I seem to be having trouble connecting to the archives" because the backend server isn't running.

## Quick Fix

### Step 1: Set up Venice AI API Key
Create a file `server/.env` with your Venice AI key:

```bash
VENICE_API_KEY=your_venice_api_key_here
PORT=3001
```

To get a Venice AI API key:
1. Go to https://venice.ai
2. Sign up/Login
3. Navigate to API section
4. Generate an API key

### Step 2: Start the Backend Server

Open a new terminal and run:

```bash
cd server
npm install  # If you haven't already
npm start
```

You should see:
```
Server running on port 3001
```

### Step 3: Verify the Frontend

Your frontend is already running on http://localhost:5173

### Step 4: Test the Connection

1. Go to http://localhost:5173/elysium
2. You should see the Elysium Architect welcome message
3. Type a message and it should respond properly

## Troubleshooting

### If you get "VENICE_API_KEY missing":
- Make sure `server/.env` file exists
- Check that the API key is set correctly
- Restart the server after adding the .env file

### If you get connection errors:
- Verify the server is running on port 3001
- Check if another process is using port 3001: `lsof -i :3001`
- Try a different port by changing PORT in .env

### Test Venice AI directly:
```bash
# From the root directory
node scripts/test_venice_ai.js
```

## Alternative: Use a Mock Response (for testing without Venice AI)

If you want to test the UI without Venice AI, update `server/routes/elysium.js`:

```javascript
// Add this at the top of the route handler
if (process.env.USE_MOCK === 'true') {
  return res.json({
    message: {
      role: 'assistant',
      content: 'Welcome, dear soul. I sense you seek to craft a meaningful farewell. Tell me, what draws you to this sacred planning? What feelings arise when you contemplate your final celebration?'
    }
  });
}
```

Then in `server/.env`:
```
USE_MOCK=true
```

## Current Status

✅ Frontend is running (port 5173)
❌ Backend server needs to be started (port 3001)
❌ Venice AI API key needs to be configured

Once you start the backend server with the API key configured, the Elysium Architect will work properly!

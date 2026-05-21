import crypto from 'crypto';
import jwt from 'jsonwebtoken';

export const verifyTelegramWebAppData = (initData) => {
  try {
    const urlParams = new URLSearchParams(initData);
    const hash = urlParams.get('hash');
    
    if (!hash) {
      throw new Error('Hash not found in initData');
    }
    
    urlParams.delete('hash');
    
    const dataCheckString = Array.from(urlParams.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('\n');
    
    const secretKey = crypto
      .createHmac('sha256', 'WebAppData')
      .update(process.env.TELEGRAM_BOT_TOKEN)
      .digest();
    
    const calculatedHash = crypto
      .createHmac('sha256', secretKey)
      .update(dataCheckString)
      .digest('hex');
    
    if (calculatedHash !== hash) {
      throw new Error('Data integrity check failed');
    }
    
    const authDate = parseInt(urlParams.get('auth_date'));
    const currentTime = Math.floor(Date.now() / 1000);
    
    // Check if data is not older than 24 hours
    if (currentTime - authDate > 86400) {
      throw new Error('Data is too old');
    }
    
    return {
      valid: true,
      user: urlParams.get('user') ? JSON.parse(urlParams.get('user')) : null,
      authDate,
      queryId: urlParams.get('query_id'),
      startParam: urlParams.get('start_param')
    };
  } catch (error) {
    return {
      valid: false,
      error: error.message
    };
  }
};

export const telegramAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No authorization token provided' });
    }
    
    const token = authHeader.substring(7);
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Check if it's a Telegram user
      if (decoded.telegramId) {
        req.telegramUser = {
          id: decoded.userId,
          telegramId: decoded.telegramId,
          username: decoded.username
        };
      }
      
      req.user = decoded;
      next();
    } catch {
      return res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    console.error('Telegram auth middleware error:', error);
    return res.status(500).json({ error: 'Authentication failed' });
  }
};

export const requireTelegramAuth = async (req, res, next) => {
  if (!req.telegramUser) {
    return res.status(401).json({ error: 'Telegram authentication required' });
  }
  next();
};

export const generateTelegramToken = (userData) => {
  return jwt.sign(
    {
      userId: userData._id,
      telegramId: userData.telegramId,
      username: userData.username,
      type: 'telegram'
    },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
};
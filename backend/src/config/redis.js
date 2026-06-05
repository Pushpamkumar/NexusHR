const { createClient } = require('redis');
const dotenv = require('dotenv');

dotenv.config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

const redisClient = createClient({
  url: redisUrl,
  socket: {
    reconnectStrategy: (retries) => {
      // Exponential backoff reconnect strategy
      const delay = Math.min(retries * 50, 2000);
      console.log(`Redis reconnect attempt #${retries} after ${delay}ms`);
      return delay;
    }
  }
});

redisClient.on('connect', () => {
  console.log('Redis client initiating connection...');
});

redisClient.on('ready', () => {
  console.log('Redis client connected and ready.');
});

redisClient.on('error', (err) => {
  console.error('Redis client error:', err.message);
});

redisClient.on('end', () => {
  console.log('Redis client connection closed.');
});

// Self-executing connection
(async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    console.error('Could not connect to Redis:', error.message);
  }
})();

module.exports = redisClient;

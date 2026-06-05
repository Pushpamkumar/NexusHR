const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const redisClient = require('../config/redis');

// Helper to create Redis store instances
const createRedisStore = (prefix) => {
  try {
    return new RedisStore({
      sendCommand: (...args) => redisClient.sendCommand(args),
      prefix: prefix
    });
  } catch (error) {
    console.warn(`Redis rate-limit store unavailable for prefix ${prefix}, falling back to memory store.`);
    return undefined;
  }
};

/**
 * IP-based Rate Limiter (100 requests per minute)
 * Primarily protects auth routes and public APIs
 */
const ipRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore('rl:ip:'),
  message: {
    message: 'Too many requests from this IP. Please try again after a minute.'
  }
});

/**
 * User-based Rate Limiter (1000 requests per minute)
 * Applied to internal authenticated dashboard routes
 */
const userRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore('rl:user:'),
  keyGenerator: (req) => {
    // If user is authenticated, limit by user ID. Otherwise fall back to IP.
    return req.user ? `limit_user:${req.user.id}` : `limit_ip:${req.ip}`;
  },
  message: {
    message: 'API rate limit exceeded. Please slow down your requests.'
  }
});

module.exports = {
  ipRateLimiter,
  userRateLimiter
};

const { verifyToken } = require('../utils/auth');
const redisClient = require('../config/redis');
const { prisma } = require('../config/db');

/**
 * Helper to fetch and cache user status to avoid hammering PostgreSQL
 */
const getCachedUserStatus = async (userId) => {
  const cacheKey = `user_status:${userId}`;
  
  try {
    // Attempt to get from Redis
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }
  } catch (error) {
    console.error('Redis cache fetch error in auth middleware:', error.message);
  }

  // Fallback to PostgreSQL
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isActive: true, role: true, tokenVersion: true }
  });

  if (user) {
    // Cache for 5 minutes (300 seconds)
    try {
      await redisClient.setEx(cacheKey, 300, JSON.stringify(user));
    } catch (error) {
      console.error('Redis cache write error in auth middleware:', error.message);
    }
  }

  return user;
};

/**
 * Authentication Middleware: Protects endpoints and sets req.user
 */
const authenticateJWT = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authentication token missing or invalid format.' });
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);
  
  if (!decoded) {
    return res.status(401).json({ message: 'Session expired or invalid token.' });
  }

  try {
    // Edge Case: Check if user is in "deleted_users" Redis set (instant termination)
    const isDeleted = await redisClient.sIsMember('deleted_users', decoded.userId);
    if (isDeleted) {
      return res.status(401).json({ message: 'Your account has been deleted. Force logout triggered.' });
    }

    // Get cached status (includes isActive, role, tokenVersion)
    const dbUser = await getCachedUserStatus(decoded.userId);
    if (!dbUser || !dbUser.isActive) {
      return res.status(401).json({ message: 'User account is deactivated.' });
    }

    // Edge Case: Check if token version is obsolete (e.g. password changed or role escalated)
    if (decoded.tokenVersion !== dbUser.tokenVersion) {
      return res.status(401).json({ message: 'Session invalidated due to password or privilege change. Please sign in again.' });
    }

    // Pass user payload with actual role from DB (mitigate JWT tampering)
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: dbUser.role, // Use DB role to prevent role escalation attacks
      tokenVersion: dbUser.tokenVersion
    };

    next();
  } catch (error) {
    console.error('Auth verification error:', error.message);
    return res.status(500).json({ message: 'Internal server error during auth verification.' });
  }
};

/**
 * Role-Based Access Control (RBAC) middleware generator
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'User authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Role '${req.user.role}' is not authorized for this resource.`
      });
    }

    next();
  };
};

module.exports = {
  authenticateJWT,
  authorizeRoles,
  getCachedUserStatus
};

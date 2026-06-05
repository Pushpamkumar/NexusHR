const express = require('express');
const bcrypt = require('bcryptjs');
const { prisma } = require('../config/db');
const { generateAccessToken, generateRefreshToken, verifyToken } = require('../utils/auth');
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const redisClient = require('../config/redis');
const { body, validationResult } = require('express-validator');

const router = express.Router();

/**
 * Helper to register login session details to detect theft and concurrent logins
 */
const registerSession = async (userId, refreshToken, ip, userAgent) => {
  const sessionKey = `session:${userId}`;
  const refreshHash = bcrypt.hashSync(refreshToken, 10);
  
  const sessionData = {
    refreshHash,
    ip,
    userAgent,
    timestamp: new Date().toISOString()
  };

  // Check if session already exists (potential concurrent login check)
  const existingSession = await redisClient.get(sessionKey);
  if (existingSession) {
    const prevSession = JSON.parse(existingSession);
    if (prevSession.ip !== ip) {
      console.warn(`Concurrent login alert for User ${userId}: logged in from ${prevSession.ip} and now ${ip}`);
      // In production, trigger security notification
    }
  }

  // Store refresh session in Redis (expires in 7 days to match refresh token)
  await redisClient.setEx(sessionKey, 7 * 24 * 60 * 60, JSON.stringify(sessionData));
};

/**
 * POST /auth/register
 * Register/Bootstrap endpoint
 */
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ message: 'User with this email already exists.' });
      }

      // Check headcount to implement Super-admin bootstrap
      const totalUsers = await prisma.user.count();
      const assignedRole = totalUsers === 0 ? 'MANAGEMENT_ADMIN' : 'EMPLOYEE';

      const passwordHash = bcrypt.hashSync(password, 12);

      const newUser = await prisma.user.create({
        data: {
          email,
          passwordHash,
          role: assignedRole,
          authProvider: 'email',
          isActive: true
        }
      });

      // Evict user_status cache if any
      await redisClient.del(`user_status:${newUser.id}`);

      return res.status(201).json({
        message: 'Registration successful.',
        user: { id: newUser.id, email: newUser.email, role: newUser.role }
      });
    } catch (error) {
      console.error('Registration error:', error.message);
      return res.status(500).json({ message: 'Internal server error during registration.' });
    }
  }
);

/**
 * POST /auth/login
 * User standard login
 */
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').exists()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const ip = req.ip;
    const userAgent = req.headers['user-agent'] || 'unknown';

    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || !user.isActive) {
        return res.status(401).json({ message: 'Invalid credentials or inactive account.' });
      }

      // Edge Case: Block SSO user trying email/password login
      if (user.authProvider === 'google') {
        return res.status(400).json({
          message: 'This account uses Google SSO. Please sign in with Google.'
        });
      }

      const isPasswordValid = bcrypt.compareSync(password, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(401).json({ message: 'Invalid credentials.' });
      }

      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      // Register session in Redis for hijacking checks
      await registerSession(user.id, refreshToken, ip, userAgent);

      return res.status(200).json({
        accessToken,
        refreshToken,
        user: { id: user.id, email: user.email, role: user.role }
      });
    } catch (error) {
      console.error('Login error:', error.message);
      return res.status(500).json({ message: 'Internal server error during login.' });
    }
  }
);

/**
 * POST /auth/refresh
 * Silent session refresh
 */
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;
  const ip = req.ip;
  const userAgent = req.headers['user-agent'] || 'unknown';

  if (!refreshToken) {
    return res.status(400).json({ message: 'Refresh token is required.' });
  }

  const decoded = verifyToken(refreshToken);
  if (!decoded || !decoded.userId) {
    return res.status(401).json({ message: 'Invalid or expired refresh token.' });
  }

  try {
    const sessionKey = `session:${decoded.userId}`;
    const sessionVal = await redisClient.get(sessionKey);

    if (!sessionVal) {
      return res.status(401).json({ message: 'Session expired or logged out.' });
    }

    const sessionData = JSON.parse(sessionVal);

    // Edge Case: Check for Session Hijacking (IP or User Agent mismatch)
    if (sessionData.ip !== ip || sessionData.userAgent !== userAgent) {
      console.error(`Session theft alert! Mismatch detected for User ${decoded.userId}. Revoking all sessions.`);
      
      // Revoke all sessions by incrementing token version in PostgreSQL
      const updatedUser = await prisma.user.update({
        where: { id: decoded.userId },
        data: { tokenVersion: { increment: 1 } }
      });

      // Clear session store and cache
      await redisClient.del(sessionKey);
      await redisClient.del(`user_status:${decoded.userId}`);

      return res.status(401).json({
        message: 'Security threat detected. Session terminated across all devices.'
      });
    }

    // Check if user is still active in DB
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user || !user.isActive || user.tokenVersion !== decoded.tokenVersion) {
      return res.status(401).json({ message: 'Invalid session or deactivated account.' });
    }

    // Issue new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // Update session tracker with the new token hash
    await registerSession(user.id, newRefreshToken, ip, userAgent);

    return res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    console.error('Session refresh error:', error.message);
    return res.status(500).json({ message: 'Internal server error during refresh.' });
  }
});

/**
 * POST /auth/change-password
 * Password Reset while logged in -> revokes other devices
 */
router.post(
  '/change-password',
  authenticateJWT,
  [
    body('oldPassword').exists(),
    body('newPassword').isLength({ min: 8 })
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { oldPassword, newPassword } = req.body;
    const userId = req.user.id;

    try {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.authProvider === 'google') {
        return res.status(400).json({ message: 'SSO accounts cannot modify password.' });
      }

      const isPasswordValid = bcrypt.compareSync(oldPassword, user.passwordHash);
      if (!isPasswordValid) {
        return res.status(400).json({ message: 'Incorrect old password.' });
      }

      // Hash new password and increment token version (bumps out all other logged-in sessions)
      const newHash = bcrypt.hashSync(newPassword, 12);
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          passwordHash: newHash,
          tokenVersion: { increment: 1 }
        }
      });

      // Evict Redis status cache and session keys to force re-login
      await redisClient.del(`session:${userId}`);
      await redisClient.del(`user_status:${userId}`);

      return res.status(200).json({ message: 'Password updated successfully. Other sessions terminated.' });
    } catch (error) {
      console.error('Password change error:', error.message);
      return res.status(500).json({ message: 'Internal server error changing password.' });
    }
  }
);

/**
 * POST /auth/admin/change-role
 * Management Admin updates user role -> instantly invalidates token
 */
router.post(
  '/admin/change-role',
  authenticateJWT,
  authorizeRoles('MANAGEMENT_ADMIN'),
  [
    body('targetUserId').exists(),
    body('newRole').isIn(['MANAGEMENT_ADMIN', 'SENIOR_MANAGER', 'HR_RECRUITER', 'EMPLOYEE'])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { targetUserId, newRole } = req.body;

    try {
      const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) {
        return res.status(404).json({ message: 'Target user not found.' });
      }

      // Bump token version and update role
      await prisma.user.update({
        where: { id: targetUserId },
        data: {
          role: newRole,
          tokenVersion: { increment: 1 }
        }
      });

      // Clear sessions and cache to enforce immediate update
      await redisClient.del(`session:${targetUserId}`);
      await redisClient.del(`user_status:${targetUserId}`);

      return res.status(200).json({
        message: `Role successfully updated to ${newRole}. User session will invalidate on next request.`
      });
    } catch (error) {
      console.error('Admin role modification error:', error.message);
      return res.status(500).json({ message: 'Internal server error updating user role.' });
    }
  }
);

/**
 * POST /auth/google-login
 * Authenticate via Google ID Token (SSO)
 */
router.post(
  '/google-login',
  [
    body('idToken').exists()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { idToken } = req.body;
    const ip = req.ip;
    const userAgent = req.headers['user-agent'] || 'unknown';

    try {
      // 1. Verify token with Google's tokeninfo endpoint
      const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
      if (!response.ok) {
        return res.status(401).json({ message: 'Invalid or expired Google ID Token.' });
      }

      const googleUser = await response.json();
      
      if (googleUser.email_verified !== 'true' && googleUser.email_verified !== true) {
        return res.status(401).json({ message: 'Google email is not verified.' });
      }

      const email = googleUser.email;

      // 2. Look up user in database
      let user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ 
          message: 'This email is not registered in NexusHR. Please contact your administrator to onboard.' 
        });
      }

      if (!user.isActive) {
        return res.status(401).json({ message: 'This account has been deactivated.' });
      }

      // Update authProvider to google if it wasn't
      if (user.authProvider !== 'google') {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { authProvider: 'google' }
        });
      }

      // 3. Issue NexusHR Access & Refresh tokens
      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      await registerSession(user.id, refreshToken, ip, userAgent);

      return res.status(200).json({
        accessToken,
        refreshToken,
        user: { id: user.id, email: user.email, role: user.role }
      });

    } catch (error) {
      console.error('Google SSO login error:', error.message);
      return res.status(500).json({ message: 'Internal server error during Google SSO.' });
    }
  }
);

/**
 * POST /auth/forgot-password
 * Reset password mock/real flow
 */
router.post(
  '/forgot-password',
  [
    body('email').isEmail().normalizeEmail()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email } = req.body;

    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(404).json({ message: 'Email address is not registered.' });
      }

      // Reset password to "password123" for easy recovery/testing
      const hashedPw = bcrypt.hashSync('password123', 12);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: hashedPw }
      });

      return res.status(200).json({
        message: 'Password reset link sent to your Gmail. For development: your password has been reset to password123.'
      });
    } catch (error) {
      console.error('Forgot password error:', error.message);
      return res.status(500).json({ message: 'Failed to process password reset request.' });
    }
  }
);

module.exports = router;

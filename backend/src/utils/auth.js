const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const ALGORITHM = process.env.JWT_ALGORITHM || 'HS256';
const SECRET = process.env.JWT_SECRET || 'fallback-secret-key-at-least-32-bytes-long-for-security';
const ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '15m';
const REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';

let privateKey = null;
let publicKey = null;

// Try loading asymmetric keys if RS256 is selected
if (ALGORITHM === 'RS256') {
  try {
    const privPath = path.resolve(process.env.JWT_PRIVATE_KEY_PATH || 'keys/private.pem');
    const pubPath = path.resolve(process.env.JWT_PUBLIC_KEY_PATH || 'keys/public.pem');
    if (fs.existsSync(privPath) && fs.existsSync(pubPath)) {
      privateKey = fs.readFileSync(privPath, 'utf8');
      publicKey = fs.readFileSync(pubPath, 'utf8');
      console.log('Successfully loaded RS256 Private/Public keypair.');
    } else {
      console.warn('RS256 requested but keys/private.pem or keys/public.pem not found. Falling back to HS256 with JWT_SECRET.');
    }
  } catch (error) {
    console.error('Error loading asymmetric keys:', error.message);
  }
}

/**
 * Generate Access Token (short-lived, contains role and token version)
 */
const generateAccessToken = (user) => {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion
  };

  const options = {
    expiresIn: ACCESS_EXPIRY,
    algorithm: privateKey ? 'RS256' : 'HS256'
  };

  const key = privateKey || SECRET;
  return jwt.sign(payload, key, options);
};

/**
 * Generate Refresh Token (longer-lived)
 */
const generateRefreshToken = (user) => {
  const payload = {
    userId: user.id,
    tokenVersion: user.tokenVersion
  };

  const options = {
    expiresIn: REFRESH_EXPIRY,
    algorithm: privateKey ? 'RS256' : 'HS256'
  };

  const key = privateKey || SECRET;
  return jwt.sign(payload, key, options);
};

/**
 * Verify access or refresh token
 */
const verifyToken = (token) => {
  const key = publicKey || SECRET;
  const options = {
    algorithms: [privateKey ? 'RS256' : 'HS256']
  };

  try {
    return jwt.verify(token, key, options);
  } catch (error) {
    return null;
  }
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  ALGORITHM
};

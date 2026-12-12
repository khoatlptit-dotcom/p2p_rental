import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

// Fallback in-memory chỉ dùng khi môi trường dev chưa cấu hình biến môi trường
const fallbackAccessSecret = crypto.randomBytes(32).toString('hex');
const fallbackRefreshSecret = crypto.randomBytes(32).toString('hex');

const getAccessSecret = () => process.env.JWT_SECRET || fallbackAccessSecret;
const getRefreshSecret = () => process.env.JWT_REFRESH_SECRET || fallbackRefreshSecret;

/**
 * Tạo Access Token (mặc định hết hạn sau 15 phút).
 */
export const generateAccessToken = (payload) =>
  jwt.sign(payload, getAccessSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  });

/**
 * Tạo Refresh Token (mặc định hết hạn sau 7 ngày).
 */
export const generateRefreshToken = (payload) =>
  jwt.sign(payload, getRefreshSecret(), {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  });

export const verifyAccessToken = (token) => jwt.verify(token, getAccessSecret());

export const verifyRefreshToken = (token) => jwt.verify(token, getRefreshSecret());

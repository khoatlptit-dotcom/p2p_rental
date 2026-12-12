import express from 'express';
import {
  getMe,
  login,
  logout,
  refreshAccessToken,
  register,
  updateMe,
} from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { uploadAvatar } from '../middlewares/uploadMiddleware.js';
import {
  loginValidator,
  refreshTokenValidator,
  registerValidator,
  updateProfileValidator,
} from '../validators/authValidator.js';
import { validateRequest } from '../validators/validateRequest.js';

const router = express.Router();

router.post('/register', registerValidator, validateRequest, register);
router.post('/login', loginValidator, validateRequest, login);
router.post('/refresh', refreshTokenValidator, validateRequest, refreshAccessToken);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);
router.put('/me', protect, uploadAvatar, updateProfileValidator, validateRequest, updateMe);

export default router;

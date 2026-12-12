import express from 'express';
import { getPublicUserProfile } from '../controllers/authController.js';
import { userIdParamValidator } from '../validators/authValidator.js';
import { validateRequest } from '../validators/validateRequest.js';

const router = express.Router();

router.get('/:id', userIdParamValidator, validateRequest, getPublicUserProfile);

export default router;

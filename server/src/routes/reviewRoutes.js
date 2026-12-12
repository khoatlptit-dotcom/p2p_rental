import express from 'express';
import {
  createReview,
  getReviewsByItem,
  getReviewsByUser,
} from '../controllers/reviewController.js';
import { protect } from '../middlewares/authMiddleware.js';
import {
  createReviewValidator,
  reviewItemParamValidator,
  reviewUserParamValidator,
} from '../validators/reviewValidator.js';
import { validateRequest } from '../validators/validateRequest.js';

const router = express.Router();

router.get('/item/:itemId', reviewItemParamValidator, validateRequest, getReviewsByItem);
router.get('/user/:userId', reviewUserParamValidator, validateRequest, getReviewsByUser);
router.post('/', protect, createReviewValidator, validateRequest, createReview);

export default router;

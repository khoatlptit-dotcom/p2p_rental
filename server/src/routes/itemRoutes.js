import express from 'express';
import {
  createItem,
  deleteItem,
  getItemById,
  getItems,
  getMyItems,
  updateItem,
  updateItemStatus,
} from '../controllers/itemController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { checkOwnership } from '../middlewares/ownerMiddleware.js';
import { uploadImages } from '../middlewares/uploadMiddleware.js';
import { Item } from '../models/index.js';
import {
  createItemValidator,
  itemIdParamValidator,
  listItemsValidator,
  updateItemStatusValidator,
  updateItemValidator,
} from '../validators/itemValidator.js';
import { validateRequest } from '../validators/validateRequest.js';

const router = express.Router();

router.get('/', listItemsValidator, validateRequest, getItems);
router.get('/my-items', protect, getMyItems);
router.get('/:id', itemIdParamValidator, validateRequest, getItemById);

router.post('/', protect, uploadImages, createItemValidator, validateRequest, createItem);
router.put(
  '/:id',
  protect,
  checkOwnership(Item, 'ownerId'),
  uploadImages,
  updateItemValidator,
  validateRequest,
  updateItem
);
router.patch(
  '/:id/status',
  protect,
  checkOwnership(Item, 'ownerId'),
  updateItemStatusValidator,
  validateRequest,
  updateItemStatus
);
router.delete(
  '/:id',
  protect,
  itemIdParamValidator,
  validateRequest,
  checkOwnership(Item, 'ownerId'),
  deleteItem
);

export default router;

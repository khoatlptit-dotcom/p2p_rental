import express from 'express';
import {
  getAdminItems,
  getAdminReports,
  getAdminUsers,
  getDashboardStats,
  resolveReport,
  reviewItem,
  toggleUserLock,
} from '../controllers/adminController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { authorizeRoles } from '../middlewares/roleMiddleware.js';
import {
  resolveReportValidator,
  reviewAdminItemValidator,
  toggleUserLockValidator,
} from '../validators/adminValidator.js';
import { validateRequest } from '../validators/validateRequest.js';

const router = express.Router();

// Tất cả API trong /api/admin đều bắt buộc đăng nhập và có quyền admin
router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/items', getAdminItems);
router.patch('/items/:id/review', reviewAdminItemValidator, validateRequest, reviewItem);
router.get('/reports', getAdminReports);
router.patch('/reports/:id/resolve', resolveReportValidator, validateRequest, resolveReport);
router.get('/users', getAdminUsers);
router.patch('/users/:id/lock', toggleUserLockValidator, validateRequest, toggleUserLock);

export default router;

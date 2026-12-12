import express from 'express';
import { createReport, getMyReports } from '../controllers/reportController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { uploadEvidence } from '../middlewares/uploadMiddleware.js';
import { createReportValidator } from '../validators/reportValidator.js';
import { validateRequest } from '../validators/validateRequest.js';

const router = express.Router();

router.use(protect);

router.get('/my-reports', getMyReports);
router.post('/', uploadEvidence, createReportValidator, validateRequest, createReport);

export default router;

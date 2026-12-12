import express from 'express';
import {
  approveBooking,
  cancelBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  handoverBooking,
  payDeposit,
  rejectBooking,
  returnBooking,
} from '../controllers/bookingController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { uploadImages } from '../middlewares/uploadMiddleware.js';
import {
  bookingIdParamValidator,
  createBookingValidator,
  listBookingsValidator,
  rejectOrCancelValidator,
} from '../validators/bookingValidator.js';
import { validateRequest } from '../validators/validateRequest.js';

const router = express.Router();

router.use(protect);

router.get('/', listBookingsValidator, validateRequest, getMyBookings);
router.get('/:id', bookingIdParamValidator, validateRequest, getBookingById);
router.post('/', createBookingValidator, validateRequest, createBooking);

router.patch('/:id/pay-deposit', bookingIdParamValidator, validateRequest, payDeposit);
router.patch('/:id/approve', bookingIdParamValidator, validateRequest, approveBooking);
router.patch('/:id/reject', rejectOrCancelValidator, validateRequest, rejectBooking);
router.patch('/:id/cancel', rejectOrCancelValidator, validateRequest, cancelBooking);
router.patch(
  '/:id/handover',
  bookingIdParamValidator,
  validateRequest,
  uploadImages,
  handoverBooking
);
router.patch(
  '/:id/return',
  bookingIdParamValidator,
  validateRequest,
  uploadImages,
  returnBooking
);

export default router;

import { body, param } from 'express-validator';

export const reviewAdminItemValidator = [
  param('id').isMongoId().withMessage('ID món đồ không hợp lệ'),
  body('decision')
    .notEmpty()
    .withMessage('Vui lòng chọn quyết định duyệt')
    .isIn(['approved', 'rejected'])
    .withMessage('Quyết định chỉ chấp nhận approved hoặc rejected'),
  body('adminNote')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Ghi chú tối đa 500 ký tự'),
];

export const resolveReportValidator = [
  param('id').isMongoId().withMessage('ID báo cáo không hợp lệ'),
  body('resolutionAction')
    .notEmpty()
    .withMessage('Vui lòng chọn phương án xử lý')
    .isIn(['refund_deposit', 'forfeit_deposit', 'lock_user'])
    .withMessage('Phương án xử lý không hợp lệ'),
  body('adminNote')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập ghi chú kết luận của Admin')
    .isLength({ min: 5, max: 1000 })
    .withMessage('Ghi chú xử lý từ 5 đến 1000 ký tự'),
];

export const toggleUserLockValidator = [
  param('id').isMongoId().withMessage('ID người dùng không hợp lệ'),
  body('isLocked')
    .optional()
    .isBoolean()
    .withMessage('Giá trị isLocked phải là boolean'),
];

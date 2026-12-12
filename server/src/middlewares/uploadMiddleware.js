import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import AppError from '../utils/AppError.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

// Đảm bảo thư mục lưu ảnh luôn tồn tại khi khởi động server
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024; // 3MB mỗi ảnh
const MAX_FILES_COUNT = 6;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    // Tạo tên file ngẫu nhiên bằng UUID, không sử dụng tên gốc từ client để tránh path traversal
    const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const imageFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isValidMime = ALLOWED_MIME_TYPES.has(file.mimetype);
  const isValidExt = !ext || ALLOWED_EXTENSIONS.has(ext);

  if (!isValidMime || !isValidExt) {
    return cb(new AppError('Chỉ chấp nhận tệp ảnh định dạng JPEG, PNG hoặc WEBP', 400));
  }
  return cb(null, true);
};

const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_COUNT,
  },
});

export const uploadImages = upload.array('images', MAX_FILES_COUNT);
export const uploadEvidence = upload.array('evidence', MAX_FILES_COUNT);
export const uploadAvatar = upload.single('avatar');
export { UPLOAD_DIR };

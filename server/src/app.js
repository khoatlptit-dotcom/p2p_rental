import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { UPLOAD_DIR } from './middlewares/uploadMiddleware.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import itemRoutes from './routes/itemRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import userRoutes from './routes/userRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Danh sách origin được phép gọi API (tránh mở wildcard CORS khi có xác thực)
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:3000',
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin không được phép truy cập bởi CORS'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Phục vụ tĩnh các ảnh đã upload qua Multer
app.use('/uploads', express.static(UPLOAD_DIR));

// Endpoint kiểm tra trạng thái hoạt động của API
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'P2P Rental API đang hoạt động',
    data: {
      service: 'p2p-rental-server',
      baseDir: path.basename(path.resolve(__dirname, '..')),
      timestamp: new Date().toISOString(),
    },
  });
});

// Gắn các router tài nguyên REST API
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;

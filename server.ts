import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import {
  analyzeDisputeWithGemini,
  suggestListingWithGemini,
} from './server/services/aiAssistant.ts';
import {
  attachRealtimeHub,
  type RealtimeChatMessage,
} from './server/services/realtimeHub.ts';

const PORT = Number(process.env.PORT) || 3000;
const UPLOAD_DIR = path.resolve(process.cwd(), 'server', 'uploads');
const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

let firebaseWebApiKey = '';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    firebaseWebApiKey = String(cfg.apiKey || '');
  }
} catch {
  firebaseWebApiKey = '';
}

// Bí mật ký JWT động trong bộ nhớ nếu không có biến môi trường (tránh hardcode secret)
const ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || crypto.randomBytes(32).toString('hex');
const REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || crypto.randomBytes(32).toString('hex');

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['HANDED_OVER', 'DISPUTED'],
  HANDED_OVER: ['RETURNED', 'DISPUTED'],
  RETURNED: ['COMPLETED', 'DISPUTED'],
  DISPUTED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};
const BLOCKING_STATUSES = new Set(['APPROVED', 'HANDED_OVER']);
const ALLOWED_CATEGORIES = new Set([
  'camera',
  'camping',
  'music',
  'electronics',
  'luggage',
  'diy',
  'sports',
  'other',
]);

// ---------- Tiện ích bảo mật & JWT dùng Node crypto ----------

const createId = () => crypto.randomBytes(12).toString('hex');

const hashPassword = (password: string) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
};

const verifyPassword = (password: string, storedHash: string) => {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
};

const base64UrlEncode = (value: string | Buffer) =>
  Buffer.from(value).toString('base64url');

const signToken = (
  payload: Record<string, unknown>,
  secret: string,
  expiresInSeconds: number
) => {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const body = base64UrlEncode(JSON.stringify({ ...payload, exp }));
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
};

const verifyToken = (token: string, secret: string) => {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed as { id: string; role: string; exp: number };
  } catch {
    return null;
  }
};

// ---------- Bộ phân tích multipart/form-data thuần Node (tối đa 6 ảnh, <= 3MB/ảnh) ----------

interface ParsedMultipart {
  fields: Record<string, string>;
  files: string[];
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const parseMultipartBody = (req: Request): Promise<ParsedMultipart> =>
  new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!boundaryMatch) {
      reject(new Error('Thiếu boundary multipart/form-data'));
      return;
    }
    const boundary = `--${boundaryMatch[1] || boundaryMatch[2]}`;
    const chunks: Buffer[] = [];
    let totalSize = 0;

    req.on('data', (chunk: Buffer) => {
      totalSize += chunk.length;
      if (totalSize > 22 * 1024 * 1024) {
        reject(new Error('Tổng dung lượng tệp tải lên quá lớn'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks);
        const rawLatin = raw.toString('latin1');
        const parts = rawLatin.split(boundary).slice(1, -1);
        const fields: Record<string, string> = {};
        const files: string[] = [];

        for (const part of parts) {
          const cleanPart = part.startsWith('\r\n') ? part.slice(2) : part;
          const trimmedPart = cleanPart.endsWith('\r\n')
            ? cleanPart.slice(0, -2)
            : cleanPart;
          const headerEndIdx = trimmedPart.indexOf('\r\n\r\n');
          if (headerEndIdx === -1) continue;

          const headerBlock = trimmedPart.slice(0, headerEndIdx);
          const bodyLatin = trimmedPart.slice(headerEndIdx + 4);
          const nameMatch = headerBlock.match(/name="([^"]+)"/);
          if (!nameMatch) continue;
          const fieldName = nameMatch[1];
          const filenameMatch = headerBlock.match(/filename="([^"]*)"/);

          if (filenameMatch && filenameMatch[1]) {
            if (files.length >= 6) {
              reject(new Error('Chỉ được tải lên tối đa 6 ảnh mỗi lần'));
              return;
            }
            const typeMatch = headerBlock.match(/Content-Type:\s*([^\r\n;]+)/i);
            const mimeType = (typeMatch?.[1] || '').trim().toLowerCase();
            const ext = MIME_EXT[mimeType];
            if (!ext) {
              reject(new Error('Chỉ chấp nhận tệp ảnh JPEG, PNG hoặc WEBP'));
              return;
            }
            const fileBuffer = Buffer.from(bodyLatin, 'latin1');
            if (fileBuffer.length > 3 * 1024 * 1024) {
              reject(new Error('Mỗi ảnh tải lên không được vượt quá 3MB'));
              return;
            }
            const safeName = `upload_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
            fs.writeFileSync(path.join(UPLOAD_DIR, safeName), fileBuffer);
            files.push(`/uploads/${safeName}`);
          } else {
            fields[fieldName] = Buffer.from(bodyLatin, 'latin1').toString('utf8');
          }
        }

        resolve({ fields, files });
      } catch (err) {
        reject(err);
      }
    });

    req.on('error', reject);
  });

const normalizeDateUTC = (input: string | Date) => {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
};

const hasDateOverlap = (startA: Date, endA: Date, startB: Date, endB: Date) =>
  startA.getTime() <= endB.getTime() && endA.getTime() >= startB.getTime();

// ---------- Dữ liệu Seed trong bộ nhớ (đồng bộ hoàn toàn với server/scripts/seed.js) ----------

interface UserDoc {
  _id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'admin';
  phone: string;
  address: string;
  bio: string;
  avatar: string;
  ratingAvg: number;
  ratingCount: number;
  isLocked: boolean;
  refreshToken: string | null;
  createdAt: string;
}

interface ItemDoc {
  _id: string;
  ownerId: string;
  title: string;
  description: string;
  category: string;
  pricePerDay: number;
  depositAmount: number;
  location: string;
  images: string[];
  status: 'draft' | 'pending' | 'approved' | 'rejected' | 'hidden';
  adminNote: string;
  ratingAvg: number;
  ratingCount: number;
  rentCount: number;
  createdAt: string;
  updatedAt: string;
}

interface BookingDoc {
  _id: string;
  itemId: string;
  renterId: string;
  ownerId: string;
  startDate: string;
  endDate: string;
  rentalDays: number;
  pricePerDaySnapshot: number;
  rentalFee: number;
  depositAmount: number;
  platformFee: number;
  totalAmount: number;
  depositPaid: boolean;
  depositPaidAt: string | null;
  status: string;
  note: string;
  cancelReason: string;
  handoverImages: string[];
  returnImages: string[];
  ownerConfirmedHandover: boolean;
  renterConfirmedHandover: boolean;
  ownerConfirmedReturn: boolean;
  renterConfirmedReturn: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ReviewDoc {
  _id: string;
  bookingId: string;
  itemId: string;
  reviewerId: string;
  revieweeId: string;
  roleOfReviewer: 'renter' | 'owner';
  rating: number;
  comment: string;
  createdAt: string;
}

interface ReportDoc {
  _id: string;
  bookingId: string;
  reporterId: string;
  reportedUserId: string;
  reasonType: string;
  reason: string;
  evidence: string[];
  status: 'open' | 'resolved';
  resolutionAction: string | null;
  adminNote: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

const createPreviewDatabase = () => {
  const defaultPasswordHash = hashPassword('123456');
  const nowIso = new Date().toISOString();

  const users: UserDoc[] = [
    {
      _id: createId(),
      name: 'Quản trị viên P2P Rental',
      email: 'admin@demo.com',
      passwordHash: defaultPasswordHash,
      role: 'admin',
      phone: '0901000001',
      address: 'Quận 1, TP.HCM',
      bio: 'Điều phối kiểm duyệt sản phẩm và giải quyết tranh chấp trên nền tảng P2P Rental.',
      avatar: '',
      ratingAvg: 0,
      ratingCount: 0,
      isLocked: false,
      refreshToken: null,
      createdAt: nowIso,
    },
    {
      _id: createId(),
      name: 'Nguyễn Minh Khoa',
      email: 'user1@demo.com',
      passwordHash: defaultPasswordHash,
      role: 'user',
      phone: '0902111222',
      address: 'Quận 3, TP.HCM',
      bio: 'Đam mê nhiếp ảnh và du lịch bụi, cho thuê thiết bị giữ gìn kỹ.',
      avatar: '',
      ratingAvg: 0,
      ratingCount: 0,
      isLocked: false,
      refreshToken: null,
      createdAt: nowIso,
    },
    {
      _id: createId(),
      name: 'Trần Thảo Vy',
      email: 'user2@demo.com',
      passwordHash: defaultPasswordHash,
      role: 'user',
      phone: '0903222333',
      address: 'Cầu Giấy, Hà Nội',
      bio: 'Thích cắm trại cuối tuần và chơi nhạc acoustic.',
      avatar: '',
      ratingAvg: 0,
      ratingCount: 0,
      isLocked: false,
      refreshToken: null,
      createdAt: nowIso,
    },
    {
      _id: createId(),
      name: 'Lê Hoàng Nam',
      email: 'user3@demo.com',
      passwordHash: defaultPasswordHash,
      role: 'user',
      phone: '0904333444',
      address: 'Quận 7, TP.HCM',
      bio: 'Kỹ sư cơ khí, có nhiều dụng cụ DIY và thiết bị điện tử chính hãng.',
      avatar: '',
      ratingAvg: 0,
      ratingCount: 0,
      isLocked: false,
      refreshToken: null,
      createdAt: nowIso,
    },
    {
      _id: createId(),
      name: 'Phạm Ngọc Ánh',
      email: 'user4@demo.com',
      passwordHash: defaultPasswordHash,
      role: 'user',
      phone: '0905444555',
      address: 'Hải Châu, Đà Nẵng',
      bio: 'Thường xuyên công tác nên cho thuê vali và đồ thể thao ngoài trời.',
      avatar: '',
      ratingAvg: 0,
      ratingCount: 0,
      isLocked: false,
      refreshToken: null,
      createdAt: nowIso,
    },
    {
      _id: createId(),
      name: 'Võ Đức Thịnh',
      email: 'user5@demo.com',
      passwordHash: defaultPasswordHash,
      role: 'user',
      phone: '0906555666',
      address: 'Bình Thạnh, TP.HCM',
      bio: 'Chuyên thiết bị quay vlog, gimbal và loa di động cho sự kiện nhỏ.',
      avatar: '',
      ratingAvg: 0,
      ratingCount: 0,
      isLocked: false,
      refreshToken: null,
      createdAt: nowIso,
    },
  ];

  const templates = [
    { ownerIndex: 1, title: 'Máy ảnh Sony Alpha A7 III + Lens 28-70mm', description: 'Máy ảnh full-frame quay 4K sắc nét, kèm 2 pin zin, sạc đôi, thẻ nhớ 128GB và túi chống sốc. Phù hợp chụp kỷ yếu, sự kiện và du lịch.', category: 'camera', pricePerDay: 350000, depositAmount: 5000000, location: 'Quận 3, TP.HCM', status: 'approved', images: ['/uploads/seed/camera.jpg'] },
    { ownerIndex: 1, title: 'Gimbal chống rung DJI RS 3 Mini', description: 'Gimbal gọn nhẹ chịu tải 2kg, pin dùng liên tục 10 giờ, hỗ trợ quay dọc TikTok/Reels mượt mà.', category: 'camera', pricePerDay: 180000, depositAmount: 2000000, location: 'Quận 3, TP.HCM', status: 'approved', images: ['/uploads/seed/gimbal.jpg'] },
    { ownerIndex: 2, title: 'Lều cắm trại Naturehike 4 người chống mưa', description: 'Lều 2 lớp khung nhôm siêu nhẹ, chống thấm PU3000mm, dựng nhanh trong 5 phút. Kèm 1 tấm bạt lót và đèn lều.', category: 'camping', pricePerDay: 150000, depositAmount: 1000000, location: 'Cầu Giấy, Hà Nội', status: 'approved', images: ['/uploads/seed/camping.jpg'] },
    { ownerIndex: 2, title: 'Bộ bàn ghế gấp gọn dã ngoại + Bếp ga mini', description: 'Combo gồm 1 bàn nhôm cuộn, 4 ghế xếp tựa lưng cao và bếp ga mini kèm hộp đựng gọn nhẹ để cốp ô tô hoặc chở xe máy.', category: 'camping', pricePerDay: 120000, depositAmount: 700000, location: 'Cầu Giấy, Hà Nội', status: 'approved', images: ['/uploads/seed/camping-table.jpg'] },
    { ownerIndex: 2, title: 'Đàn Guitar Acoustic Yamaha FG800 kèm bao da', description: 'Âm thanh vang ấm, action thấp dễ bấm, tặng kèm capo, phím gảy và máy lên dây điện tử.', category: 'music', pricePerDay: 90000, depositAmount: 1200000, location: 'Cầu Giấy, Hà Nội', status: 'approved', images: ['/uploads/seed/guitar.jpg'] },
    { ownerIndex: 3, title: 'Máy khoan búa pin DeWalt 20V + Bộ 37 mũi khoan', description: 'Khoan tường bê tông, gỗ, sắt mạnh mẽ, đi kèm 2 pin 20V 5.0Ah, sạc nhanh và hộp 37 mũi khoan vít đa năng.', category: 'diy', pricePerDay: 110000, depositAmount: 1500000, location: 'Quận 7, TP.HCM', status: 'approved', images: ['/uploads/seed/diy.jpg'] },
    { ownerIndex: 3, title: 'Máy chiếu mini Wanbo T6 Max Full HD', description: 'Máy chiếu Android TV tích hợp loa kép, độ phân giải 1080p sắc nét, thích hợp xem phim tại nhà hoặc họp nhóm.', category: 'electronics', pricePerDay: 160000, depositAmount: 2000000, location: 'Quận 7, TP.HCM', status: 'approved', images: ['/uploads/seed/projector.jpg'] },
    { ownerIndex: 4, title: 'Vali kéo Samsonite size 28 inch khóa TSA', description: 'Vali nhựa dẻo PC siêu bền, bánh xe xoay 360 độ êm ái, phù hợp chuyến đi 7-14 ngày hoặc du học.', category: 'luggage', pricePerDay: 85000, depositAmount: 1200000, location: 'Hải Châu, Đà Nẵng', status: 'approved', images: ['/uploads/seed/luggage.jpg'] },
    { ownerIndex: 4, title: 'Ván chèo SUP bơm hơi kèm mái chèo & áo phao', description: 'Ván SUP 2 lớp chịu tải 150kg, kèm bơm tay 2 chiều có đồng hồ áp suất, túi chống nước điện thoại và 2 áo phao.', category: 'sports', pricePerDay: 220000, depositAmount: 2500000, location: 'Hải Châu, Đà Nẵng', status: 'approved', images: ['/uploads/seed/sup.jpg'] },
    { ownerIndex: 5, title: 'Loa kéo Bluetooth JBL PartyBox + 2 Micro không dây', description: 'Công suất 160W âm bass uy lực, pin 12 tiếng, kèm 2 micro không dây hát karaoke tiệc ngoài trời.', category: 'electronics', pricePerDay: 280000, depositAmount: 3000000, location: 'Bình Thạnh, TP.HCM', status: 'approved', images: ['/uploads/seed/speaker.jpg'] },
    { ownerIndex: 5, title: 'Action Cam GoPro Hero 12 Black + Gậy 3-way', description: 'Quay 5.3K chống nước 10m không cần vỏ, chống rung HyperSmooth 6.0, kèm 3 pin Enduro và bộ ngàm gắn mũ bảo hiểm.', category: 'camera', pricePerDay: 240000, depositAmount: 3500000, location: 'Bình Thạnh, TP.HCM', status: 'approved', images: ['/uploads/seed/gopro.jpg'] },
    { ownerIndex: 1, title: 'Đàn Piano điện Casio PX-S1100 mỏng nhẹ', description: '88 phím nặng chuẩn piano cơ, tích hợp Bluetooth Audio, kèm chân đàn chữ X, pedal sustain và ghế ngồi.', category: 'music', pricePerDay: 260000, depositAmount: 4000000, location: 'Quận 3, TP.HCM', status: 'approved', images: ['/uploads/seed/piano.jpg'] },
    { ownerIndex: 2, title: 'Vali cabin xách tay 20 inch chống trầy xước', description: 'Thiết kế gọn nhẹ chuẩn hành lý xách tay các hãng hàng không nội địa và quốc tế, có khóa số TSA an toàn.', category: 'luggage', pricePerDay: 75000, depositAmount: 900000, location: 'Cầu Giấy, Hà Nội', status: 'approved', images: ['/uploads/seed/carryon.jpg'] },
    { ownerIndex: 3, title: 'Bộ máy vặn vít & siết bulong pin không chổi than', description: 'Phù hợp lắp đặt nội thất, sửa chữa xe máy và đồ gia dụng tại nhà, kèm hộp mũi vít đầy đủ kích cỡ.', category: 'diy', pricePerDay: 130000, depositAmount: 1400000, location: 'Quận 7, TP.HCM', status: 'approved', images: ['/uploads/seed/impact-driver.jpg'] },
    { ownerIndex: 4, title: 'Bộ vợt Tennis Wilson Pro Staff + 1 hộp bóng mới', description: 'Trọng lượng 290g cân bằng tốt cho người chơi phong trào, lưới mới đan lực 24kg, tặng kèm quấn cán mới.', category: 'sports', pricePerDay: 95000, depositAmount: 1200000, location: 'Hải Châu, Đà Nẵng', status: 'approved', images: ['/uploads/seed/tennis.jpg'] },
    { ownerIndex: 5, title: 'Máy chơi game Nintendo Switch OLED + 4 tay Joy-Con', description: 'Kèm 5 game tiệc tùng: Mario Kart 8, Overcooked, Super Smash Bros, FIFA và túi đựng chống sốc.', category: 'electronics', pricePerDay: 190000, depositAmount: 3500000, location: 'Bình Thạnh, TP.HCM', status: 'approved', images: ['/uploads/seed/switch.jpg'] },
    { ownerIndex: 1, title: 'Bộ đèn Studio Godox SL60W + Softbox bát giác 80cm', description: 'Phù hợp quay review sản phẩm, chụp lookbook tại nhà, kèm chân đèn cao 2.2m chắc chắn.', category: 'camera', pricePerDay: 170000, depositAmount: 1800000, location: 'Quận 3, TP.HCM', status: 'approved', images: ['/uploads/seed/studio-light.jpg'] },
    { ownerIndex: 3, title: 'Thang nhôm rút chữ A cao 3.8m khóa tự động', description: 'Thang nhôm dày chịu tải 150kg, gấp gọn chỉ 85cm dễ mang lên thang máy chung cư để sửa điện, lắp rèm.', category: 'other', pricePerDay: 80000, depositAmount: 800000, location: 'Quận 7, TP.HCM', status: 'pending', images: ['/uploads/seed/ladder.jpg'] },
    { ownerIndex: 4, title: 'Túi ngủ mùa đông Naturehike -5 độ C siêu nhẹ', description: 'Ruột bông giữ nhiệt tốt cho chuyến săn mây Tà Xùa, Đà Lạt, có thể ghép đôi 2 túi thành túi đôi.', category: 'camping', pricePerDay: 70000, depositAmount: 500000, location: 'Hải Châu, Đà Nẵng', status: 'pending', images: ['/uploads/seed/camping.jpg'] },
    { ownerIndex: 5, title: 'Micro thu âm không dây DJI Mic 2 (2 phát 1 thu)', description: 'Lọc ồn thông minh, thu âm nội bộ 32-bit float chống rè, tương thích cả máy ảnh và điện thoại.', category: 'other', pricePerDay: 185000, depositAmount: 2500000, location: 'Bình Thạnh, TP.HCM', status: 'draft', images: ['/uploads/seed/speaker.jpg'] },
  ];

  const items: ItemDoc[] = templates.map((tpl, idx) => {
    const ts = new Date(Date.now() - (20 - idx) * 3600 * 1000).toISOString();
    return {
      _id: createId(),
      ownerId: users[tpl.ownerIndex]._id,
      title: tpl.title,
      description: tpl.description,
      category: tpl.category,
      pricePerDay: tpl.pricePerDay,
      depositAmount: tpl.depositAmount,
      location: tpl.location,
      images: tpl.images,
      status: tpl.status as ItemDoc['status'],
      adminNote: '',
      ratingAvg: 0,
      ratingCount: 0,
      rentCount: 0,
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const approvedItems = items.filter((item) => item.status === 'approved');
  const memberUsers = users.slice(1);
  const bookings: BookingDoc[] = [];

  for (let i = 0; i < 25; i += 1) {
    const item = approvedItems[i % approvedItems.length];
    const eligibleRenters = memberUsers.filter((u) => u._id !== item.ownerId);
    const renter = eligibleRenters[i % eligibleRenters.length];

    const monthOffset = i % 6;
    const month = 6 + monthOffset; // Tháng 7..12/2026
    const startDay = 2 + Math.floor(i / 6) * 5;
    const durationDays = 2 + (i % 3);

    const startDate = new Date(Date.UTC(2026, month, startDay));
    const endDate = new Date(Date.UTC(2026, month, startDay + durationDays));
    const rentalDays = Math.max(1, durationDays);
    const rentalFee = rentalDays * item.pricePerDay;
    const platformFee = Math.round(rentalFee * 0.1);
    const createdAt = new Date(Date.UTC(2026, month, Math.max(1, startDay - 1))).toISOString();

    bookings.push({
      _id: createId(),
      itemId: item._id,
      renterId: renter._id,
      ownerId: item.ownerId,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      rentalDays,
      pricePerDaySnapshot: item.pricePerDay,
      rentalFee,
      depositAmount: item.depositAmount,
      platformFee,
      totalAmount: rentalFee + item.depositAmount,
      depositPaid: true,
      depositPaidAt: createdAt,
      status: 'COMPLETED',
      note: 'Chuyến đi cuối tuần, sẽ bảo quản đồ cẩn thận.',
      cancelReason: '',
      handoverImages: item.images.slice(0, 1),
      returnImages: item.images.slice(0, 1),
      ownerConfirmedHandover: true,
      renterConfirmedHandover: true,
      ownerConfirmedReturn: true,
      renterConfirmedReturn: true,
      createdAt,
      updatedAt: endDate.toISOString(),
    });
  }

  const extraSpecs = [
    { itemIdx: 0, renterIdx: 2, status: 'PENDING', depositPaid: true, offsetStart: 12, days: 3 },
    { itemIdx: 2, renterIdx: 1, status: 'APPROVED', depositPaid: true, offsetStart: 15, days: 2 },
    { itemIdx: 5, renterIdx: 1, status: 'HANDED_OVER', depositPaid: true, offsetStart: 1, days: 3 },
    { itemIdx: 7, renterIdx: 1, status: 'RETURNED', depositPaid: true, offsetStart: -4, days: 2 },
    { itemIdx: 9, renterIdx: 2, status: 'DISPUTED', depositPaid: true, offsetStart: -6, days: 2 },
  ];

  const baseNow = new Date();
  for (const spec of extraSpecs) {
    const item = approvedItems[spec.itemIdx];
    const renter = users[spec.renterIdx];
    const startDate = new Date(
      Date.UTC(baseNow.getUTCFullYear(), baseNow.getUTCMonth(), baseNow.getUTCDate() + spec.offsetStart)
    );
    const endDate = new Date(
      Date.UTC(
        baseNow.getUTCFullYear(),
        baseNow.getUTCMonth(),
        baseNow.getUTCDate() + spec.offsetStart + spec.days
      )
    );
    const rentalDays = spec.days;
    const rentalFee = rentalDays * item.pricePerDay;
    const platformFee = Math.round(rentalFee * 0.1);

    bookings.push({
      _id: createId(),
      itemId: item._id,
      renterId: renter._id,
      ownerId: item.ownerId,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      rentalDays,
      pricePerDaySnapshot: item.pricePerDay,
      rentalFee,
      depositAmount: item.depositAmount,
      platformFee,
      totalAmount: rentalFee + item.depositAmount,
      depositPaid: spec.depositPaid,
      depositPaidAt: spec.depositPaid ? nowIso : null,
      status: spec.status,
      note: 'Đặt lịch trực tiếp qua P2P Rental.',
      cancelReason: '',
      handoverImages: ['HANDED_OVER', 'RETURNED', 'DISPUTED'].includes(spec.status)
        ? item.images.slice(0, 1)
        : [],
      returnImages: spec.status === 'RETURNED' ? item.images.slice(0, 1) : [],
      ownerConfirmedHandover: ['HANDED_OVER', 'RETURNED', 'DISPUTED'].includes(spec.status),
      renterConfirmedHandover: ['HANDED_OVER', 'RETURNED'].includes(spec.status),
      ownerConfirmedReturn: false,
      renterConfirmedReturn: spec.status === 'RETURNED',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  const RENTER_COMMENTS = [
    'Đồ dùng rất mới, chủ đồ nhiệt tình hướng dẫn chi tiết trước khi bàn giao.',
    'Giá thuê hợp lý, phụ kiện đầy đủ như mô tả. Sẽ thuê lại lần sau!',
    'Giao nhận đúng giờ, thiết bị hoạt động ổn định suốt chuyến đi.',
    'Chủ đồ thân thiện, trả cọc nhanh gọn ngay sau khi kiểm tra đồ.',
    'Chất lượng vượt mong đợi, đóng gói cẩn thận trong túi chống sốc.',
  ];
  const OWNER_COMMENTS = [
    'Người thuê giữ đồ rất cẩn thận, bàn giao lại sạch sẽ và đúng hẹn.',
    'Giao dịch uy tín, thanh toán cọc nhanh, trao đổi lịch sự.',
    'Khách thuê bảo quản thiết bị như đồ của mình, rất đáng tin cậy.',
    'Trả đồ đúng giờ, không trầy xước hay thiếu phụ kiện nào.',
    'Rất hài lòng khi cho bạn này thuê, sẵn sàng ưu tiên cho các lần sau.',
  ];

  const reviews: ReviewDoc[] = [];
  bookings
    .filter((b) => b.status === 'COMPLETED')
    .forEach((booking, idx) => {
      reviews.push({
        _id: createId(),
        bookingId: booking._id,
        itemId: booking.itemId,
        reviewerId: booking.renterId,
        revieweeId: booking.ownerId,
        roleOfReviewer: 'renter',
        rating: idx % 4 === 0 ? 4 : 5,
        comment: RENTER_COMMENTS[idx % RENTER_COMMENTS.length],
        createdAt: booking.updatedAt,
      });
      reviews.push({
        _id: createId(),
        bookingId: booking._id,
        itemId: booking.itemId,
        reviewerId: booking.ownerId,
        revieweeId: booking.renterId,
        roleOfReviewer: 'owner',
        rating: idx % 5 === 0 ? 4 : 5,
        comment: OWNER_COMMENTS[idx % OWNER_COMMENTS.length],
        createdAt: booking.updatedAt,
      });
    });

  const reports: ReportDoc[] = [];
  const disputedBooking = bookings.find((b) => b.status === 'DISPUTED');
  if (disputedBooking) {
    reports.push({
      _id: createId(),
      bookingId: disputedBooking._id,
      reporterId: disputedBooking.ownerId,
      reportedUserId: disputedBooking.renterId,
      reasonType: 'damage',
      reason:
        'Loa trả lại bị trầy xước mạnh ở mặt trước và thiếu dây nguồn sạc đi kèm. Đề nghị Admin hỗ trợ kiểm tra đối chiếu ảnh bàn giao.',
      evidence: ['/uploads/seed/speaker.jpg'],
      status: 'open',
      resolutionAction: null,
      adminNote: '',
      resolvedBy: null,
      resolvedAt: null,
      createdAt: nowIso,
    });
  }

  const syncStats = () => {
    for (const user of users) {
      const received = reviews.filter((r) => r.revieweeId === user._id);
      user.ratingCount = received.length;
      user.ratingAvg =
        received.length > 0
          ? Math.round((received.reduce((s, r) => s + r.rating, 0) / received.length) * 10) / 10
          : 0;
    }
    for (const item of items) {
      const itemReviews = reviews.filter(
        (r) => r.itemId === item._id && r.roleOfReviewer === 'renter'
      );
      item.ratingCount = itemReviews.length;
      item.ratingAvg =
        itemReviews.length > 0
          ? Math.round((itemReviews.reduce((s, r) => s + r.rating, 0) / itemReviews.length) * 10) / 10
          : 0;
      item.rentCount = bookings.filter(
        (b) => b.itemId === item._id && b.status === 'COMPLETED'
      ).length;
    }
  };

  syncStats();

  return { users, items, bookings, reviews, reports, messages: [] as RealtimeChatMessage[], syncStats };
};

const loadOrCreateDatabase = () => {
  const seeded = createPreviewDatabase();
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      if (Array.isArray(raw.users) && Array.isArray(raw.items) && Array.isArray(raw.bookings)) {
        const dbState = {
          users: raw.users as UserDoc[],
          items: raw.items as ItemDoc[],
          bookings: raw.bookings as BookingDoc[],
          reviews: (raw.reviews || []) as ReviewDoc[],
          reports: (raw.reports || []) as ReportDoc[],
          messages: (raw.messages || []) as RealtimeChatMessage[],
          syncStats: () => {},
        };
        dbState.syncStats = () => {
          for (const user of dbState.users) {
            const received = dbState.reviews.filter((r) => r.revieweeId === user._id);
            user.ratingCount = received.length;
            user.ratingAvg =
              received.length > 0
                ? Math.round((received.reduce((s, r) => s + r.rating, 0) / received.length) * 10) / 10
                : 0;
          }
          for (const item of dbState.items) {
            const itemReviews = dbState.reviews.filter(
              (r) => r.itemId === item._id && r.roleOfReviewer === 'renter'
            );
            item.ratingCount = itemReviews.length;
            item.ratingAvg =
              itemReviews.length > 0
                ? Math.round(
                    (itemReviews.reduce((s, r) => s + r.rating, 0) / itemReviews.length) * 10
                  ) / 10
                : 0;
            item.rentCount = dbState.bookings.filter(
              (b) => b.itemId === item._id && b.status === 'COMPLETED'
            ).length;
          }
        };
        const SEED_IMAGE_UPGRADES: Record<string, string> = {
          'Gimbal chống rung DJI RS 3 Mini': '/uploads/seed/gimbal.jpg',
          'Bộ bàn ghế gấp gọn dã ngoại + Bếp ga mini': '/uploads/seed/camping-table.jpg',
          'Máy chiếu mini Wanbo T6 Max Full HD': '/uploads/seed/projector.jpg',
          'Ván chèo SUP bơm hơi kèm mái chèo & áo phao': '/uploads/seed/sup.jpg',
          'Đàn Piano điện Casio PX-S1100 mỏng nhẹ': '/uploads/seed/piano.jpg',
          'Máy chơi game Nintendo Switch OLED + 4 tay Joy-Con': '/uploads/seed/switch.jpg',
          'Action Cam GoPro Hero 12 Black + Gậy 3-way': '/uploads/seed/gopro.jpg',
          'Vali cabin xách tay 20 inch chống trầy xước': '/uploads/seed/carryon.jpg',
          'Bộ máy vặn vít & siết bulong pin không chổi than': '/uploads/seed/impact-driver.jpg',
          'Bộ vợt Tennis Wilson Pro Staff + 1 hộp bóng mới': '/uploads/seed/tennis.jpg',
          'Bộ đèn Studio Godox SL60W + Softbox bát giác 80cm': '/uploads/seed/studio-light.jpg',
          'Thang nhôm rút chữ A cao 3.8m khóa tự động': '/uploads/seed/ladder.jpg',
        };
        const upgradedItemIds = new Map<string, string>();
        for (const item of dbState.items) {
          const targetImg = SEED_IMAGE_UPGRADES[item.title];
          if (
            targetImg &&
            item.images.length === 1 &&
            item.images[0].startsWith('/uploads/seed/') &&
            item.images[0] !== targetImg
          ) {
            item.images = [targetImg];
            upgradedItemIds.set(item._id, targetImg);
          }
        }
        if (upgradedItemIds.size > 0) {
          for (const booking of dbState.bookings) {
            const targetImg = upgradedItemIds.get(booking.itemId);
            if (!targetImg) continue;
            if (
              booking.handoverImages.length === 1 &&
              booking.handoverImages[0].startsWith('/uploads/seed/')
            ) {
              booking.handoverImages = [targetImg];
            }
            if (
              booking.returnImages.length === 1 &&
              booking.returnImages[0].startsWith('/uploads/seed/')
            ) {
              booking.returnImages = [targetImg];
            }
          }
        }
        dbState.syncStats();
        return dbState;
      }
    }
  } catch {
    // Fallback to clean seed if snapshot corrupted
  }
  return seeded;
};

const db = loadOrCreateDatabase();

let persistTimer: NodeJS.Timeout | null = null;
const schedulePersist = () => {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      fs.writeFileSync(
        STORE_FILE,
        JSON.stringify(
          {
            users: db.users,
            items: db.items,
            bookings: db.bookings,
            reviews: db.reviews,
            reports: db.reports,
            messages: db.messages,
          },
          null,
          2
        ),
        'utf8'
      );
    } catch {
      // Ignore write errors in read-only environments
    }
  }, 150);
};

let realtimeController: {
  broadcastToRoom: (roomId: string, event: Record<string, unknown>) => void;
  broadcastToUsers: (userIds: string[], event: Record<string, unknown>) => void;
} | null = null;

const sanitizeUser = (u: UserDoc) => ({
  _id: u._id,
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
  address: u.address,
  bio: u.bio,
  avatar: u.avatar,
  ratingAvg: u.ratingAvg,
  ratingCount: u.ratingCount,
  isLocked: u.isLocked,
  createdAt: u.createdAt,
});

const sanitizePublicOwner = (u: UserDoc | undefined) =>
  u
    ? {
        _id: u._id,
        name: u.name,
        avatar: u.avatar,
        address: u.address,
        bio: u.bio,
        phone: u.phone,
        ratingAvg: u.ratingAvg,
        ratingCount: u.ratingCount,
        createdAt: u.createdAt,
      }
    : null;

const populateItem = (item: ItemDoc) => {
  const owner = db.users.find((u) => u._id === item.ownerId);
  return {
    ...item,
    ownerId: sanitizePublicOwner(owner),
  };
};

const populateBooking = (b: BookingDoc) => {
  const item = db.items.find((i) => i._id === b.itemId);
  const renter = db.users.find((u) => u._id === b.renterId);
  const owner = db.users.find((u) => u._id === b.ownerId);
  return {
    ...b,
    itemId: item
      ? {
          _id: item._id,
          title: item.title,
          images: item.images,
          location: item.location,
          category: item.category,
          pricePerDay: item.pricePerDay,
          depositAmount: item.depositAmount,
        }
      : null,
    renterId: renter
      ? {
          _id: renter._id,
          name: renter.name,
          avatar: renter.avatar,
          phone: renter.phone,
          address: renter.address,
          ratingAvg: renter.ratingAvg,
        }
      : null,
    ownerId: owner
      ? {
          _id: owner._id,
          name: owner.name,
          avatar: owner.avatar,
          phone: owner.phone,
          address: owner.address,
          ratingAvg: owner.ratingAvg,
        }
      : null,
  };
};

// ---------- Middlewares Auth & Phân quyền ----------

interface AuthRequest extends Request {
  user?: { id: string; role: 'user' | 'admin' };
}

const requireAuth = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để tiếp tục' });
    return;
  }
  const token = authHeader.slice(7);
  const decoded = verifyToken(token, ACCESS_SECRET);
  if (!decoded) {
    res.status(401).json({ success: false, message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
    return;
  }
  const foundUser = db.users.find((u) => u._id === decoded.id);
  if (!foundUser) {
    res.status(401).json({ success: false, message: 'Tài khoản không tồn tại' });
    return;
  }
  if (foundUser.isLocked) {
    res.status(403).json({ success: false, message: 'Tài khoản của bạn đã bị khóa bởi quản trị viên' });
    return;
  }
  req.user = { id: foundUser._id, role: foundUser.role };
  next();
};

const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ success: false, message: 'Bạn không có quyền quản trị viên để thực hiện thao tác này' });
    return;
  }
  next();
};

const buildApiRouter = () => {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({
      success: true,
      message: 'P2P Rental API đang hoạt động',
      data: { service: 'p2p-rental-preview', timestamp: new Date().toISOString() },
    });
  });

  // ----- AUTH -----
  router.post('/auth/register', (req, res) => {
    const { name = '', email = '', password = '', phone = '', address = '' } = req.body || {};
    const cleanEmail = String(email).trim().toLowerCase();
    if (String(name).trim().length < 2) {
      res.status(400).json({ success: false, message: 'Họ tên phải có ít nhất 2 ký tự' });
      return;
    }
    if (!cleanEmail.includes('@')) {
      res.status(400).json({ success: false, message: 'Email không hợp lệ' });
      return;
    }
    if (String(password).length < 6) {
      res.status(400).json({ success: false, message: 'Mật khẩu tối thiểu 6 ký tự' });
      return;
    }
    if (db.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ success: false, message: 'Email này đã được đăng ký' });
      return;
    }

    const newUser: UserDoc = {
      _id: createId(),
      name: String(name).trim(),
      email: cleanEmail,
      passwordHash: hashPassword(String(password)),
      role: 'user',
      phone: String(phone).trim(),
      address: String(address).trim(),
      bio: '',
      avatar: '',
      ratingAvg: 0,
      ratingCount: 0,
      isLocked: false,
      refreshToken: null,
      createdAt: new Date().toISOString(),
    };

    const payload = { id: newUser._id, role: newUser.role };
    const accessToken = signToken(payload, ACCESS_SECRET, 15 * 60);
    const refreshToken = signToken(payload, REFRESH_SECRET, 7 * 24 * 3600);
    newUser.refreshToken = refreshToken;
    db.users.push(newUser);

    res.status(201).json({
      success: true,
      message: 'Đăng ký tài khoản thành công',
      data: { user: sanitizeUser(newUser), accessToken, refreshToken },
    });
  });

  router.post('/auth/login', (req, res) => {
    const { email = '', password = '' } = req.body || {};
    const cleanEmail = String(email).trim().toLowerCase();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác' });
      return;
    }
    if (user.isLocked) {
      res.status(403).json({ success: false, message: 'Tài khoản của bạn đã bị khóa bởi quản trị viên' });
      return;
    }
    const payload = { id: user._id, role: user.role };
    const accessToken = signToken(payload, ACCESS_SECRET, 15 * 60);
    const refreshToken = signToken(payload, REFRESH_SECRET, 7 * 24 * 3600);
    user.refreshToken = refreshToken;

    res.json({
      success: true,
      message: 'Đăng nhập thành công',
      data: { user: sanitizeUser(user), accessToken, refreshToken },
    });
  });

  router.post('/auth/refresh', (req, res) => {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      res.status(400).json({ success: false, message: 'Thiếu refreshToken' });
      return;
    }
    const decoded = verifyToken(String(refreshToken), REFRESH_SECRET);
    const user = decoded ? db.users.find((u) => u._id === decoded.id) : null;
    if (!user || user.refreshToken !== refreshToken) {
      res.status(401).json({ success: false, message: 'Phiên làm việc không hợp lệ, vui lòng đăng nhập lại' });
      return;
    }
    if (user.isLocked) {
      res.status(403).json({ success: false, message: 'Tài khoản đã bị khóa' });
      return;
    }
    const payload = { id: user._id, role: user.role };
    const nextAccess = signToken(payload, ACCESS_SECRET, 15 * 60);
    const nextRefresh = signToken(payload, REFRESH_SECRET, 7 * 24 * 3600);
    user.refreshToken = nextRefresh;

    res.json({
      success: true,
      message: 'Làm mới phiên đăng nhập thành công',
      data: { accessToken: nextAccess, refreshToken: nextRefresh },
    });
  });

  router.post('/auth/firebase', async (req, res) => {
    try {
      const { idToken } = req.body || {};
      if (!idToken || typeof idToken !== 'string') {
        res.status(400).json({ success: false, message: 'Thiếu Firebase ID token' });
        return;
      }
      if (!firebaseWebApiKey) {
        res.status(503).json({ success: false, message: 'Máy chủ chưa cấu hình Firebase Web API Key' });
        return;
      }

      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!verifyRes.ok) {
        res.status(401).json({ success: false, message: 'Xác thực Google Firebase không hợp lệ' });
        return;
      }
      const verifyJson = (await verifyRes.json()) as {
        users?: Array<{
          localId?: string;
          email?: string;
          emailVerified?: boolean;
          displayName?: string;
          photoUrl?: string;
        }>;
      };
      const fbUser = verifyJson.users?.[0];
      if (!fbUser?.email || !fbUser.localId) {
        res.status(401).json({ success: false, message: 'Không tìm thấy thông tin tài khoản Google' });
        return;
      }

      const cleanEmail = fbUser.email.trim().toLowerCase();
      const isPlatformAdmin =
        cleanEmail === 'khoatl.ptit@gmail.com' && fbUser.emailVerified === true;

      let user = db.users.find((u) => u.email === cleanEmail || u._id === fbUser.localId);
      if (!user) {
        user = {
          _id: fbUser.localId,
          name: (fbUser.displayName || cleanEmail.split('@')[0]).trim(),
          email: cleanEmail,
          passwordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
          role: isPlatformAdmin ? 'admin' : 'user',
          phone: '',
          address: '',
          bio: 'Thành viên xác thực qua Google Sign-In',
          avatar: fbUser.photoUrl || '',
          ratingAvg: 0,
          ratingCount: 0,
          isLocked: false,
          refreshToken: null,
          createdAt: new Date().toISOString(),
        };
        db.users.push(user);
      } else {
        if (isPlatformAdmin) user.role = 'admin';
        if (fbUser.photoUrl && !user.avatar) user.avatar = fbUser.photoUrl;
        if (fbUser.displayName && user.name.length < 2) user.name = fbUser.displayName;
      }

      if (user.isLocked) {
        res.status(403).json({ success: false, message: 'Tài khoản của bạn đã bị khóa bởi quản trị viên' });
        return;
      }

      const payload = { id: user._id, role: user.role };
      const accessToken = signToken(payload, ACCESS_SECRET, 15 * 60);
      const refreshToken = signToken(payload, REFRESH_SECRET, 7 * 24 * 3600);
      user.refreshToken = refreshToken;
      schedulePersist();

      res.json({
        success: true,
        message: 'Đăng nhập Google thành công',
        data: { user: sanitizeUser(user), accessToken, refreshToken },
      });
    } catch {
      res.status(500).json({ success: false, message: 'Không thể kết nối xác thực Firebase' });
    }
  });

  router.post('/auth/logout', requireAuth, (req: AuthRequest, res) => {
    const user = db.users.find((u) => u._id === req.user!.id);
    if (user) {
      user.refreshToken = null;
      schedulePersist();
    }
    res.json({ success: true, message: 'Đăng xuất thành công', data: null });
  });

  router.get('/auth/me', requireAuth, (req: AuthRequest, res) => {
    const user = db.users.find((u) => u._id === req.user!.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
      return;
    }
    res.json({ success: true, message: 'Lấy thông tin tài khoản thành công', data: { user: sanitizeUser(user) } });
  });

  router.put('/auth/me', requireAuth, async (req: AuthRequest, res) => {
    const user = db.users.find((u) => u._id === req.user!.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
      return;
    }
    try {
      let body: Record<string, string> = req.body || {};
      let files: string[] = [];
      if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
        const parsed = await parseMultipartBody(req);
        body = parsed.fields;
        files = parsed.files;
      }
      if (body.name !== undefined && String(body.name).trim().length >= 2) {
        user.name = String(body.name).trim();
      }
      if (body.phone !== undefined) user.phone = String(body.phone).trim();
      if (body.address !== undefined) user.address = String(body.address).trim();
      if (body.bio !== undefined) user.bio = String(body.bio).trim();
      if (files[0]) user.avatar = files[0];
      res.json({ success: true, message: 'Cập nhật hồ sơ thành công', data: { user: sanitizeUser(user) } });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Cập nhật hồ sơ thất bại',
      });
    }
  });

  // ----- USERS PUBLIC -----
  router.get('/users/:id', (req, res) => {
    const user = db.users.find((u) => u._id === req.params.id);
    if (!user) {
      res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
      return;
    }
    const items = db.items
      .filter((i) => i.ownerId === user._id && i.status === 'approved')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const userReviews = db.reviews
      .filter((r) => r.revieweeId === user._id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10)
      .map((r) => {
        const reviewer = db.users.find((u) => u._id === r.reviewerId);
        const item = db.items.find((i) => i._id === r.itemId);
        return {
          ...r,
          reviewerId: reviewer ? { _id: reviewer._id, name: reviewer.name, avatar: reviewer.avatar } : null,
          itemId: item ? { _id: item._id, title: item.title, images: item.images } : null,
        };
      });

    res.json({
      success: true,
      message: 'Lấy hồ sơ công khai thành công',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          avatar: user.avatar,
          address: user.address,
          bio: user.bio,
          ratingAvg: user.ratingAvg,
          ratingCount: user.ratingCount,
          createdAt: user.createdAt,
          isLocked: user.isLocked,
        },
        activeItemsCount: items.length,
        items,
        reviews: userReviews,
      },
    });
  });

  // ----- ITEMS -----
  router.get('/items', (req, res) => {
    const {
      q = '',
      category = '',
      location = '',
      minPrice,
      maxPrice,
      startDate,
      endDate,
      sort = 'newest',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    let filtered = db.items.filter((i) => i.status === 'approved');

    if (q.trim()) {
      const kw = q.trim().toLowerCase();
      filtered = filtered.filter(
        (i) => i.title.toLowerCase().includes(kw) || i.description.toLowerCase().includes(kw)
      );
    }
    if (category) {
      filtered = filtered.filter((i) => i.category === category);
    }
    if (location.trim()) {
      const loc = location.trim().toLowerCase();
      filtered = filtered.filter((i) => i.location.toLowerCase().includes(loc));
    }
    if (minPrice !== undefined && minPrice !== '') {
      filtered = filtered.filter((i) => i.pricePerDay >= Number(minPrice));
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filtered = filtered.filter((i) => i.pricePerDay <= Number(maxPrice));
    }
    if (startDate && endDate) {
      const start = normalizeDateUTC(startDate);
      const end = normalizeDateUTC(endDate);
      if (!start || !end || end < start) {
        res.status(400).json({ success: false, message: 'Khoảng ngày lọc không hợp lệ' });
        return;
      }
      const busyIds = new Set(
        db.bookings
          .filter(
            (b) =>
              BLOCKING_STATUSES.has(b.status) &&
              hasDateOverlap(new Date(b.startDate), new Date(b.endDate), start, end)
          )
          .map((b) => b.itemId)
      );
      filtered = filtered.filter((i) => !busyIds.has(i._id));
    }

    const sorted = [...filtered];
    if (sort === 'price_asc') sorted.sort((a, b) => a.pricePerDay - b.pricePerDay);
    else if (sort === 'price_desc') sorted.sort((a, b) => b.pricePerDay - a.pricePerDay);
    else if (sort === 'rating') sorted.sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount);
    else if (sort === 'popular') sorted.sort((a, b) => b.rentCount - a.rentCount);
    else sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
    const total = sorted.length;
    const paged = sorted.slice((pageNum - 1) * limitNum, pageNum * limitNum).map(populateItem);

    res.json({
      success: true,
      message: 'Lấy danh sách món đồ thành công',
      data: {
        items: paged,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  });

  router.get('/items/my-items', requireAuth, (req: AuthRequest, res) => {
    const { status = '', page = '1', limit = '20' } = req.query as Record<string, string>;
    let mine = db.items.filter((i) => i.ownerId === req.user!.id);
    if (status) mine = mine.filter((i) => i.status === status);
    mine = [...mine].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const total = mine.length;

    res.json({
      success: true,
      message: 'Lấy danh sách món của bạn thành công',
      data: {
        items: mine.slice((pageNum - 1) * limitNum, pageNum * limitNum),
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  });

  router.get('/items/:id', (req, res) => {
    const item = db.items.find((i) => i._id === req.params.id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Không tìm thấy món đồ' });
      return;
    }
    const blockedRanges = db.bookings
      .filter((b) => b.itemId === item._id && BLOCKING_STATUSES.has(b.status))
      .map((b) => ({ _id: b._id, startDate: b.startDate, endDate: b.endDate, status: b.status }))
      .sort((a, b) => a.startDate.localeCompare(b.startDate));

    const itemReviews = db.reviews
      .filter((r) => r.itemId === item._id && r.roleOfReviewer === 'renter')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10)
      .map((r) => {
        const reviewer = db.users.find((u) => u._id === r.reviewerId);
        return {
          ...r,
          reviewerId: reviewer ? { _id: reviewer._id, name: reviewer.name, avatar: reviewer.avatar } : null,
        };
      });

    res.json({
      success: true,
      message: 'Lấy chi tiết món đồ thành công',
      data: {
        item: populateItem(item),
        blockedRanges,
        reviews: itemReviews,
      },
    });
  });

  router.post('/items', requireAuth, async (req: AuthRequest, res) => {
    try {
      const contentType = req.headers['content-type'] || '';
      let body: Record<string, string> = req.body || {};
      let files: string[] = [];

      if (contentType.includes('multipart/form-data')) {
        const parsed = await parseMultipartBody(req);
        body = parsed.fields;
        files = parsed.files;
      }

      const title = String(body.title || '').trim();
      const description = String(body.description || '').trim();
      const category = String(body.category || 'other');
      const pricePerDay = Number(body.pricePerDay);
      const depositAmount = Number(body.depositAmount);
      const location = String(body.location || '').trim();
      const status = body.status === 'draft' ? 'draft' : 'pending';

      if (title.length < 5) {
        res.status(400).json({ success: false, message: 'Tên món đồ phải từ 5 ký tự trở lên' });
        return;
      }
      if (description.length < 20) {
        res.status(400).json({ success: false, message: 'Mô tả tối thiểu 20 ký tự' });
        return;
      }
      if (!ALLOWED_CATEGORIES.has(category)) {
        res.status(400).json({ success: false, message: 'Danh mục không hợp lệ' });
        return;
      }
      if (!Number.isFinite(pricePerDay) || pricePerDay < 10000) {
        res.status(400).json({ success: false, message: 'Giá thuê/ngày tối thiểu 10.000đ' });
        return;
      }
      if (!Number.isFinite(depositAmount) || depositAmount < 0) {
        res.status(400).json({ success: false, message: 'Tiền cọc không được âm' });
        return;
      }
      if (!location) {
        res.status(400).json({ success: false, message: 'Địa điểm giao nhận không được để trống' });
        return;
      }

      const now = new Date().toISOString();
      const created: ItemDoc = {
        _id: createId(),
        ownerId: req.user!.id,
        title,
        description,
        category,
        pricePerDay,
        depositAmount,
        location,
        images: files.length > 0 ? files : ['/uploads/seed/camera.jpg'],
        status,
        adminNote: '',
        ratingAvg: 0,
        ratingCount: 0,
        rentCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      db.items.unshift(created);

      res.status(201).json({
        success: true,
        message:
          status === 'draft'
            ? 'Đã lưu nháp món đồ'
            : 'Đã đăng món đồ và gửi quản trị viên duyệt',
        data: { item: created },
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Dữ liệu đăng món không hợp lệ',
      });
    }
  });

  router.put('/items/:id', requireAuth, async (req: AuthRequest, res) => {
    const item = db.items.find((i) => i._id === req.params.id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Không tìm thấy món đồ' });
      return;
    }
    if (item.ownerId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Bạn không có quyền chỉnh sửa món đồ này' });
      return;
    }
    try {
      const contentType = req.headers['content-type'] || '';
      let body: Record<string, string> = req.body || {};
      let files: string[] = [];

      if (contentType.includes('multipart/form-data')) {
        const parsed = await parseMultipartBody(req);
        body = parsed.fields;
        files = parsed.files;
      }

      let keptImages = item.images;
      if (body.existingImages !== undefined) {
        keptImages = JSON.parse(body.existingImages);
      }
      const merged = [...keptImages, ...files];
      if (merged.length > 6) {
        res.status(400).json({ success: false, message: 'Mỗi món đồ chỉ được lưu tối đa 6 ảnh' });
        return;
      }

      if (body.title !== undefined) item.title = String(body.title).trim();
      if (body.description !== undefined) item.description = String(body.description).trim();
      if (body.category !== undefined) item.category = String(body.category);
      if (body.pricePerDay !== undefined) item.pricePerDay = Number(body.pricePerDay);
      if (body.depositAmount !== undefined) item.depositAmount = Number(body.depositAmount);
      if (body.location !== undefined) item.location = String(body.location).trim();
      item.images = merged;
      if (item.status === 'rejected') {
        item.status = 'pending';
        item.adminNote = '';
      }
      item.updatedAt = new Date().toISOString();

      res.json({ success: true, message: 'Cập nhật món đồ thành công', data: { item } });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Cập nhật món đồ thất bại',
      });
    }
  });

  router.patch('/items/:id/status', requireAuth, (req: AuthRequest, res) => {
    const item = db.items.find((i) => i._id === req.params.id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Không tìm thấy món đồ' });
      return;
    }
    if (item.ownerId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Bạn không có quyền thao tác món đồ này' });
      return;
    }
    const { status } = req.body || {};
    if (!['draft', 'pending', 'hidden'].includes(status)) {
      res.status(400).json({ success: false, message: 'Trạng thái cập nhật không hợp lệ' });
      return;
    }
    item.status = status;
    if (status === 'pending') item.adminNote = '';
    item.updatedAt = new Date().toISOString();
    res.json({ success: true, message: 'Đã cập nhật trạng thái món đồ', data: { item } });
  });

  router.delete('/items/:id', requireAuth, (req: AuthRequest, res) => {
    const idx = db.items.findIndex((i) => i._id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ success: false, message: 'Không tìm thấy món đồ' });
      return;
    }
    const item = db.items[idx];
    if (item.ownerId !== req.user!.id && req.user!.role !== 'admin') {
      res.status(403).json({ success: false, message: 'Bạn không có quyền xóa món đồ này' });
      return;
    }
    const active = db.bookings.some(
      (b) =>
        b.itemId === item._id &&
        ['APPROVED', 'HANDED_OVER', 'DISPUTED'].includes(b.status)
    );
    if (active) {
      res.status(409).json({
        success: false,
        message: 'Không thể xóa món đồ đang có lịch thuê đã duyệt hoặc đang bàn giao',
      });
      return;
    }
    db.items.splice(idx, 1);
    res.json({ success: true, message: 'Đã xóa món đồ thành công', data: null });
  });

  // ----- BOOKINGS -----
  router.get('/bookings', requireAuth, (req: AuthRequest, res) => {
    const { type = 'all', status = '', page = '1', limit = '15' } = req.query as Record<
      string,
      string
    >;
    let list = db.bookings.filter((b) => {
      if (type === 'renter') return b.renterId === req.user!.id;
      if (type === 'owner') return b.ownerId === req.user!.id;
      return b.renterId === req.user!.id || b.ownerId === req.user!.id;
    });
    if (status) list = list.filter((b) => b.status === status);
    list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
    const total = list.length;

    res.json({
      success: true,
      message: 'Lấy danh sách đơn thuê thành công',
      data: {
        bookings: list.slice((pageNum - 1) * limitNum, pageNum * limitNum).map(populateBooking),
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  });

  router.get('/bookings/:id', requireAuth, (req: AuthRequest, res) => {
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    if (
      booking.renterId !== req.user!.id &&
      booking.ownerId !== req.user!.id &&
      req.user!.role !== 'admin'
    ) {
      res.status(403).json({ success: false, message: 'Bạn không có quyền xem đơn thuê của người khác' });
      return;
    }
    res.json({
      success: true,
      message: 'Lấy chi tiết đơn thuê thành công',
      data: { booking: populateBooking(booking) },
    });
  });

  router.post('/bookings', requireAuth, (req: AuthRequest, res) => {
    const { itemId, startDate, endDate, note = '' } = req.body || {};
    const item = db.items.find((i) => i._id === itemId);
    if (!item) {
      res.status(404).json({ success: false, message: 'Không tìm thấy món đồ' });
      return;
    }
    if (item.status !== 'approved') {
      res.status(400).json({ success: false, message: 'Món đồ này hiện không khả dụng để cho thuê' });
      return;
    }
    if (item.ownerId === req.user!.id) {
      res.status(400).json({ success: false, message: 'Bạn không thể tự tạo yêu cầu thuê món đồ của chính mình' });
      return;
    }

    const start = normalizeDateUTC(startDate);
    const end = normalizeDateUTC(endDate);
    if (!start || !end || end.getTime() < start.getTime()) {
      res.status(400).json({ success: false, message: 'Khoảng ngày thuê không hợp lệ' });
      return;
    }
    const today = normalizeDateUTC(new Date())!;
    if (start.getTime() < today.getTime()) {
      res.status(400).json({ success: false, message: 'Ngày bắt đầu thuê không được nằm trong quá khứ' });
      return;
    }

    const conflicts = db.bookings.filter(
      (b) =>
        b.itemId === item._id &&
        BLOCKING_STATUSES.has(b.status) &&
        hasDateOverlap(new Date(b.startDate), new Date(b.endDate), start, end)
    );
    if (conflicts.length > 0) {
      res.status(409).json({
        success: false,
        message: 'Khoảng ngày bạn chọn bị trùng với lịch đã được duyệt của món đồ này',
        errors: conflicts.map((c) => ({ startDate: c.startDate, endDate: c.endDate })),
      });
      return;
    }

    const rentalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / MS_PER_DAY));
    const rentalFee = rentalDays * item.pricePerDay;
    const platformFee = Math.round(rentalFee * 0.1);
    const totalAmount = rentalFee + item.depositAmount;
    const now = new Date().toISOString();

    const created: BookingDoc = {
      _id: createId(),
      itemId: item._id,
      renterId: req.user!.id,
      ownerId: item.ownerId,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      rentalDays,
      pricePerDaySnapshot: item.pricePerDay,
      rentalFee,
      depositAmount: item.depositAmount,
      platformFee,
      totalAmount,
      depositPaid: false,
      depositPaidAt: null,
      status: 'PENDING',
      note: String(note || ''),
      cancelReason: '',
      handoverImages: [],
      returnImages: [],
      ownerConfirmedHandover: false,
      renterConfirmedHandover: false,
      ownerConfirmedReturn: false,
      renterConfirmedReturn: false,
      createdAt: now,
      updatedAt: now,
    };

    db.bookings.unshift(created);
    realtimeController?.broadcastToUsers([created.ownerId, created.renterId], {
      type: 'booking:updated',
      bookingId: created._id,
      status: created.status,
      message: `Có yêu cầu thuê mới cho "${item.title}"`,
    });
    res.status(201).json({
      success: true,
      message: 'Đã gửi yêu cầu thuê thành công, vui lòng thanh toán cọc và chờ chủ đồ duyệt',
      data: { booking: populateBooking(created) },
    });
  });

  router.patch('/bookings/:id/pay-deposit', requireAuth, (req: AuthRequest, res) => {
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    if (booking.renterId !== req.user!.id) {
      res.status(403).json({ success: false, message: 'Chỉ người thuê mới có quyền thanh toán cọc đơn này' });
      return;
    }
    if (!['PENDING', 'APPROVED'].includes(booking.status)) {
      res.status(400).json({ success: false, message: 'Không thể thanh toán cọc ở trạng thái hiện tại' });
      return;
    }
    if (booking.depositPaid) {
      res.status(400).json({ success: false, message: 'Đơn thuê này đã được thanh toán cọc trước đó' });
      return;
    }
    booking.depositPaid = true;
    booking.depositPaidAt = new Date().toISOString();
    booking.updatedAt = booking.depositPaidAt;
    realtimeController?.broadcastToUsers([booking.ownerId, booking.renterId], {
      type: 'booking:updated',
      bookingId: booking._id,
      status: booking.status,
      message: 'Tiền cọc giữ chỗ đã được xác nhận thanh toán',
    });
    res.json({
      success: true,
      message: 'Xác nhận thanh toán cọc giữ chỗ thành công',
      data: { booking },
    });
  });

  router.patch('/bookings/:id/approve', requireAuth, (req: AuthRequest, res) => {
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    if (booking.ownerId !== req.user!.id) {
      res.status(403).json({ success: false, message: 'Chỉ chủ đồ mới có quyền duyệt yêu cầu thuê này' });
      return;
    }
    if (!(ALLOWED_TRANSITIONS[booking.status] || []).includes('APPROVED')) {
      res.status(400).json({ success: false, message: `Không thể duyệt đơn đang ở trạng thái ${booking.status}` });
      return;
    }
    const conflicts = db.bookings.filter(
      (b) =>
        b._id !== booking._id &&
        b.itemId === booking.itemId &&
        BLOCKING_STATUSES.has(b.status) &&
        hasDateOverlap(
          new Date(b.startDate),
          new Date(b.endDate),
          new Date(booking.startDate),
          new Date(booking.endDate)
        )
    );
    if (conflicts.length > 0) {
      res.status(409).json({
        success: false,
        message: 'Không thể duyệt vì khoảng ngày này đã trùng với một đơn thuê khác đã được duyệt',
      });
      return;
    }
    booking.status = 'APPROVED';
    booking.updatedAt = new Date().toISOString();
    realtimeController?.broadcastToUsers([booking.ownerId, booking.renterId], {
      type: 'booking:updated',
      bookingId: booking._id,
      status: booking.status,
      message: 'Chủ đồ đã duyệt yêu cầu thuê!',
    });
    res.json({ success: true, message: 'Đã duyệt yêu cầu thuê', data: { booking } });
  });

  router.patch('/bookings/:id/reject', requireAuth, (req: AuthRequest, res) => {
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    if (booking.ownerId !== req.user!.id) {
      res.status(403).json({ success: false, message: 'Chỉ chủ đồ mới có quyền từ chối đơn thuê' });
      return;
    }
    if (!(ALLOWED_TRANSITIONS[booking.status] || []).includes('REJECTED')) {
      res.status(400).json({ success: false, message: `Không thể từ chối đơn đang ở trạng thái ${booking.status}` });
      return;
    }
    booking.status = 'REJECTED';
    booking.cancelReason = req.body?.reason || 'Chủ đồ từ chối yêu cầu thuê';
    booking.updatedAt = new Date().toISOString();
    realtimeController?.broadcastToUsers([booking.ownerId, booking.renterId], {
      type: 'booking:updated',
      bookingId: booking._id,
      status: booking.status,
      message: 'Chủ đồ đã từ chối yêu cầu thuê',
    });
    res.json({ success: true, message: 'Đã từ chối yêu cầu thuê', data: { booking } });
  });

  router.patch('/bookings/:id/cancel', requireAuth, (req: AuthRequest, res) => {
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    if (booking.renterId !== req.user!.id) {
      res.status(403).json({ success: false, message: 'Chỉ người thuê mới có quyền hủy đơn thuê này' });
      return;
    }
    if (!(ALLOWED_TRANSITIONS[booking.status] || []).includes('CANCELLED')) {
      res.status(400).json({ success: false, message: 'Chỉ có thể hủy đơn khi đang ở trạng thái chờ duyệt (PENDING)' });
      return;
    }
    booking.status = 'CANCELLED';
    booking.cancelReason = req.body?.reason || 'Người thuê chủ động hủy yêu cầu';
    booking.updatedAt = new Date().toISOString();
    res.json({ success: true, message: 'Đã hủy yêu cầu thuê', data: { booking } });
  });

  router.patch('/bookings/:id/handover', requireAuth, async (req: AuthRequest, res) => {
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    const isOwner = booking.ownerId === req.user!.id;
    const isRenter = booking.renterId === req.user!.id;
    if (!isOwner && !isRenter) {
      res.status(403).json({ success: false, message: 'Bạn không thuộc đơn thuê này' });
      return;
    }
    if (!['APPROVED', 'HANDED_OVER'].includes(booking.status)) {
      res.status(400).json({ success: false, message: 'Chỉ có thể xác nhận bàn giao khi đơn đã được duyệt' });
      return;
    }
    if (!booking.depositPaid) {
      res.status(400).json({ success: false, message: 'Người thuê cần thanh toán tiền cọc trước khi bàn giao đồ' });
      return;
    }
    try {
      let files: string[] = [];
      if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
        const parsed = await parseMultipartBody(req);
        files = parsed.files;
      }
      booking.handoverImages = [...booking.handoverImages, ...files].slice(0, 6);
      if (isOwner) booking.ownerConfirmedHandover = true;
      if (isRenter) booking.renterConfirmedHandover = true;
      booking.status = 'HANDED_OVER';
      booking.updatedAt = new Date().toISOString();
      res.json({ success: true, message: 'Đã xác nhận bàn giao đồ', data: { booking } });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Lỗi tải ảnh bàn giao',
      });
    }
  });

  router.patch('/bookings/:id/return', requireAuth, async (req: AuthRequest, res) => {
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    const isOwner = booking.ownerId === req.user!.id;
    const isRenter = booking.renterId === req.user!.id;
    if (!isOwner && !isRenter) {
      res.status(403).json({ success: false, message: 'Bạn không thuộc đơn thuê này' });
      return;
    }
    if (!['HANDED_OVER', 'RETURNED'].includes(booking.status)) {
      res.status(400).json({ success: false, message: 'Đơn thuê chưa ở trạng thái đang thuê hoặc chờ xác nhận trả' });
      return;
    }
    try {
      let files: string[] = [];
      if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
        const parsed = await parseMultipartBody(req);
        files = parsed.files;
      }
      booking.returnImages = [...booking.returnImages, ...files].slice(0, 6);
      if (isOwner) booking.ownerConfirmedReturn = true;
      if (isRenter) booking.renterConfirmedReturn = true;
      if (booking.status === 'HANDED_OVER') booking.status = 'RETURNED';
      if (booking.ownerConfirmedReturn && booking.renterConfirmedReturn) {
        booking.status = 'COMPLETED';
        db.syncStats();
      }
      booking.updatedAt = new Date().toISOString();
      res.json({
        success: true,
        message:
          booking.status === 'COMPLETED'
            ? 'Cả hai bên đã xác nhận trả đồ. Đơn thuê hoàn tất!'
            : 'Đã ghi nhận xác nhận trả đồ, đang chờ bên còn lại xác nhận để hoàn tất',
        data: { booking },
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Lỗi tải ảnh trả đồ',
      });
    }
  });

  // ----- REVIEWS -----
  router.get('/reviews/item/:itemId', (req, res) => {
    const list = db.reviews
      .filter((r) => r.itemId === req.params.itemId && r.roleOfReviewer === 'renter')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => {
        const reviewer = db.users.find((u) => u._id === r.reviewerId);
        return {
          ...r,
          reviewerId: reviewer ? { _id: reviewer._id, name: reviewer.name, avatar: reviewer.avatar } : null,
        };
      });
    res.json({
      success: true,
      message: 'Lấy danh sách đánh giá món đồ thành công',
      data: {
        reviews: list,
        pagination: { page: 1, limit: 20, total: list.length, totalPages: 1 },
      },
    });
  });

  router.get('/reviews/user/:userId', (req, res) => {
    const list = db.reviews
      .filter((r) => r.revieweeId === req.params.userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => {
        const reviewer = db.users.find((u) => u._id === r.reviewerId);
        const item = db.items.find((i) => i._id === r.itemId);
        return {
          ...r,
          reviewerId: reviewer ? { _id: reviewer._id, name: reviewer.name, avatar: reviewer.avatar } : null,
          itemId: item ? { _id: item._id, title: item.title, images: item.images } : null,
        };
      });
    res.json({
      success: true,
      message: 'Lấy danh sách đánh giá người dùng thành công',
      data: {
        reviews: list,
        pagination: { page: 1, limit: 20, total: list.length, totalPages: 1 },
      },
    });
  });

  router.post('/reviews', requireAuth, (req: AuthRequest, res) => {
    const { bookingId, rating, comment = '' } = req.body || {};
    const booking = db.bookings.find((b) => b._id === bookingId);
    if (!booking) {
      res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
      return;
    }
    if (booking.status !== 'COMPLETED') {
      res.status(400).json({ success: false, message: 'Chỉ có thể đánh giá sau khi đơn thuê đã hoàn tất (COMPLETED)' });
      return;
    }
    const isRenter = booking.renterId === req.user!.id;
    const isOwner = booking.ownerId === req.user!.id;
    if (!isRenter && !isOwner) {
      res.status(403).json({ success: false, message: 'Bạn không có quyền đánh giá đơn thuê này' });
      return;
    }
    if (db.reviews.some((r) => r.bookingId === booking._id && r.reviewerId === req.user!.id)) {
      res.status(409).json({ success: false, message: 'Bạn đã đánh giá đơn thuê này rồi' });
      return;
    }
    const review: ReviewDoc = {
      _id: createId(),
      bookingId: booking._id,
      itemId: booking.itemId,
      reviewerId: req.user!.id,
      revieweeId: isRenter ? booking.ownerId : booking.renterId,
      roleOfReviewer: isRenter ? 'renter' : 'owner',
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      comment: String(comment).trim(),
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    db.syncStats();
    res.status(201).json({ success: true, message: 'Cảm ơn bạn đã gửi đánh giá!', data: { review } });
  });

  // ----- REPORTS -----
  router.get('/reports/my-reports', requireAuth, (req: AuthRequest, res) => {
    const reports = db.reports.filter(
      (r) => r.reporterId === req.user!.id || r.reportedUserId === req.user!.id
    );
    res.json({ success: true, message: 'Lấy danh sách báo cáo tranh chấp thành công', data: { reports } });
  });

  router.post('/reports', requireAuth, async (req: AuthRequest, res) => {
    try {
      let body: Record<string, string> = req.body || {};
      let files: string[] = [];
      if ((req.headers['content-type'] || '').includes('multipart/form-data')) {
        const parsed = await parseMultipartBody(req);
        body = parsed.fields;
        files = parsed.files;
      }

      const { bookingId, reasonType = 'damage', reason = '' } = body;
      const booking = db.bookings.find((b) => b._id === bookingId);
      if (!booking) {
        res.status(404).json({ success: false, message: 'Không tìm thấy đơn thuê' });
        return;
      }
      const isRenter = booking.renterId === req.user!.id;
      const isOwner = booking.ownerId === req.user!.id;
      if (!isRenter && !isOwner) {
        res.status(403).json({ success: false, message: 'Bạn không thuộc đơn thuê này' });
        return;
      }
      if (!['APPROVED', 'HANDED_OVER', 'RETURNED', 'DISPUTED'].includes(booking.status)) {
        res.status(400).json({ success: false, message: `Không thể mở tranh chấp cho đơn ${booking.status}` });
        return;
      }
      if (String(reason).trim().length < 10) {
        res.status(400).json({ success: false, message: 'Mô tả tranh chấp phải tối thiểu 10 ký tự' });
        return;
      }
      if (
        db.reports.some(
          (r) => r.bookingId === booking._id && r.reporterId === req.user!.id && r.status === 'open'
        )
      ) {
        res.status(409).json({ success: false, message: 'Bạn đã gửi báo cáo đang chờ xử lý cho đơn thuê này' });
        return;
      }

      const report: ReportDoc = {
        _id: createId(),
        bookingId: booking._id,
        reporterId: req.user!.id,
        reportedUserId: isRenter ? booking.ownerId : booking.renterId,
        reasonType,
        reason: String(reason).trim(),
        evidence: files,
        status: 'open',
        resolutionAction: null,
        adminNote: '',
        resolvedBy: null,
        resolvedAt: null,
        createdAt: new Date().toISOString(),
      };
      db.reports.unshift(report);
      booking.status = 'DISPUTED';
      booking.updatedAt = new Date().toISOString();

      res.status(201).json({
        success: true,
        message: 'Đã gửi báo cáo tranh chấp tới quản trị viên để xử lý',
        data: { report },
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        message: err instanceof Error ? err.message : 'Không thể gửi báo cáo tranh chấp',
      });
    }
  });

  // ----- ADMIN -----
  router.get('/admin/dashboard', requireAuth, requireAdmin, (_req, res) => {
    const completed = db.bookings.filter((b) => b.status === 'COMPLETED');

    const monthMap = new Map<
      string,
      { year: number; month: number; label: string; platformRevenue: number; rentalVolume: number; bookingCount: number }
    >();
    const itemStatsMap = new Map<
      string,
      { itemId: string; bookingCount: number; totalRentalVolume: number; platformRevenue: number }
    >();

    for (const b of completed) {
      const dt = new Date(b.createdAt);
      const year = dt.getUTCFullYear();
      const month = dt.getUTCMonth() + 1;
      const label = `${String(month).padStart(2, '0')}/${year}`;
      const existingMonth = monthMap.get(label) || {
        year,
        month,
        label,
        platformRevenue: 0,
        rentalVolume: 0,
        bookingCount: 0,
      };
      existingMonth.platformRevenue += b.platformFee;
      existingMonth.rentalVolume += b.rentalFee;
      existingMonth.bookingCount += 1;
      monthMap.set(label, existingMonth);

      const existingItem = itemStatsMap.get(b.itemId) || {
        itemId: b.itemId,
        bookingCount: 0,
        totalRentalVolume: 0,
        platformRevenue: 0,
      };
      existingItem.bookingCount += 1;
      existingItem.totalRentalVolume += b.rentalFee;
      existingItem.platformRevenue += b.platformFee;
      itemStatsMap.set(b.itemId, existingItem);
    }

    const monthlyRevenue = Array.from(monthMap.values()).sort(
      (a, b) => a.year - b.year || a.month - b.month
    );

    const topItems = Array.from(itemStatsMap.values())
      .sort((a, b) => b.bookingCount - a.bookingCount || b.totalRentalVolume - a.totalRentalVolume)
      .slice(0, 5)
      .map((entry) => {
        const item = db.items.find((i) => i._id === entry.itemId);
        return {
          ...entry,
          title: item?.title || 'Món đồ',
          category: item?.category || 'other',
          pricePerDay: item?.pricePerDay || 0,
          images: item?.images || [],
          ratingAvg: item?.ratingAvg || 0,
        };
      });

    const topOwners = db.users
      .filter((u) => u.role === 'user' && u.ratingCount > 0)
      .sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount)
      .slice(0, 5)
      .map((u) => ({
        _id: u._id,
        name: u.name,
        avatar: u.avatar,
        address: u.address,
        ratingAvg: u.ratingAvg,
        ratingCount: u.ratingCount,
      }));

    const totalPlatformRevenue = completed.reduce((s, b) => s + b.platformFee, 0);
    const totalRentalVolume = completed.reduce((s, b) => s + b.rentalFee, 0);

    res.json({
      success: true,
      message: 'Lấy thống kê dashboard thành công',
      data: {
        summary: {
          totalPlatformRevenue,
          totalRentalVolume,
          totalCompletedBookings: completed.length,
          pendingItemsCount: db.items.filter((i) => i.status === 'pending').length,
          openReportsCount: db.reports.filter((r) => r.status === 'open').length,
          totalUsersCount: db.users.filter((u) => u.role === 'user').length,
          totalApprovedItemsCount: db.items.filter((i) => i.status === 'approved').length,
        },
        monthlyRevenue,
        topItems,
        topOwners,
      },
    });
  });

  router.get('/admin/items', requireAuth, requireAdmin, (req, res) => {
    const { status = '', q = '', page = '1', limit = '15' } = req.query as Record<string, string>;
    let list = [...db.items];
    if (status) list = list.filter((i) => i.status === status);
    if (q.trim()) {
      const kw = q.trim().toLowerCase();
      list = list.filter((i) => i.title.toLowerCase().includes(kw));
    }
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
    const total = list.length;

    const paged = list.slice((pageNum - 1) * limitNum, pageNum * limitNum).map((item) => {
      const owner = db.users.find((u) => u._id === item.ownerId);
      return {
        ...item,
        ownerId: owner ? { _id: owner._id, name: owner.name, email: owner.email, avatar: owner.avatar } : null,
      };
    });

    res.json({
      success: true,
      message: 'Lấy danh sách kiểm duyệt món đồ thành công',
      data: {
        items: paged,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  });

  router.patch('/admin/items/:id/review', requireAuth, requireAdmin, (req, res) => {
    const { decision, adminNote = '' } = req.body || {};
    const item = db.items.find((i) => i._id === req.params.id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Không tìm thấy món đồ' });
      return;
    }
    if (!['approved', 'rejected'].includes(decision)) {
      res.status(400).json({ success: false, message: 'Quyết định kiểm duyệt không hợp lệ' });
      return;
    }
    item.status = decision;
    item.adminNote = String(adminNote || '');
    item.updatedAt = new Date().toISOString();
    res.json({
      success: true,
      message: decision === 'approved' ? 'Đã duyệt món đồ lên sàn' : 'Đã từ chối món đồ',
      data: { item },
    });
  });

  router.get('/admin/reports', requireAuth, requireAdmin, (req, res) => {
    const { status = '', page = '1', limit = '15' } = req.query as Record<string, string>;
    let list = [...db.reports];
    if (status) list = list.filter((r) => r.status === status);
    list.sort((a, b) => a.status.localeCompare(b.status) || b.createdAt.localeCompare(a.createdAt));

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
    const total = list.length;

    const paged = list.slice((pageNum - 1) * limitNum, pageNum * limitNum).map((rep) => {
      const booking = db.bookings.find((b) => b._id === rep.bookingId);
      const item = booking ? db.items.find((i) => i._id === booking.itemId) : null;
      const reporter = db.users.find((u) => u._id === rep.reporterId);
      const reportedUser = db.users.find((u) => u._id === rep.reportedUserId);
      return {
        ...rep,
        bookingId: booking
          ? {
              _id: booking._id,
              startDate: booking.startDate,
              endDate: booking.endDate,
              totalAmount: booking.totalAmount,
              depositAmount: booking.depositAmount,
              status: booking.status,
              itemId: item ? { _id: item._id, title: item.title, images: item.images } : null,
            }
          : null,
        reporterId: reporter ? { _id: reporter._id, name: reporter.name, email: reporter.email } : null,
        reportedUserId: reportedUser
          ? { _id: reportedUser._id, name: reportedUser.name, email: reportedUser.email, isLocked: reportedUser.isLocked }
          : null,
      };
    });

    res.json({
      success: true,
      message: 'Lấy danh sách tranh chấp thành công',
      data: {
        reports: paged,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  });

  router.patch('/admin/reports/:id/resolve', requireAuth, requireAdmin, (req: AuthRequest, res) => {
    const { resolutionAction, adminNote = '' } = req.body || {};
    const report = db.reports.find((r) => r._id === req.params.id);
    if (!report) {
      res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo tranh chấp' });
      return;
    }
    if (report.status === 'resolved') {
      res.status(400).json({ success: false, message: 'Báo cáo tranh chấp này đã được xử lý trước đó' });
      return;
    }
    if (!['refund_deposit', 'forfeit_deposit', 'lock_user'].includes(resolutionAction)) {
      res.status(400).json({ success: false, message: 'Phương án xử lý không hợp lệ' });
      return;
    }
    report.status = 'resolved';
    report.resolutionAction = resolutionAction;
    report.adminNote = String(adminNote).trim();
    report.resolvedBy = req.user!.id;
    report.resolvedAt = new Date().toISOString();

    const booking = db.bookings.find((b) => b._id === report.bookingId);
    if (booking && booking.status === 'DISPUTED') {
      booking.status = resolutionAction === 'forfeit_deposit' ? 'COMPLETED' : 'CANCELLED';
      booking.updatedAt = report.resolvedAt;
    }
    if (resolutionAction === 'lock_user') {
      const targetUser = db.users.find((u) => u._id === report.reportedUserId);
      if (targetUser && targetUser.role !== 'admin') {
        targetUser.isLocked = true;
        targetUser.refreshToken = null;
      }
    }

    res.json({ success: true, message: 'Đã xử lý tranh chấp thành công', data: { report } });
  });

  router.get('/admin/users', requireAuth, requireAdmin, (req, res) => {
    const { q = '', page = '1', limit = '15' } = req.query as Record<string, string>;
    let list = [...db.users];
    if (q.trim()) {
      const kw = q.trim().toLowerCase();
      list = list.filter(
        (u) => u.name.toLowerCase().includes(kw) || u.email.toLowerCase().includes(kw)
      );
    }
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
    const total = list.length;

    res.json({
      success: true,
      message: 'Lấy danh sách thành viên thành công',
      data: {
        users: list.slice((pageNum - 1) * limitNum, pageNum * limitNum).map(sanitizeUser),
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  });

  router.patch('/admin/users/:id/lock', requireAuth, requireAdmin, (req: AuthRequest, res) => {
    const target = db.users.find((u) => u._id === req.params.id);
    if (!target) {
      res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
      return;
    }
    if (target._id === req.user!.id) {
      res.status(400).json({ success: false, message: 'Không thể tự khóa tài khoản của chính mình' });
      return;
    }
    if (target.role === 'admin') {
      res.status(403).json({ success: false, message: 'Không thể khóa tài khoản quản trị viên khác' });
      return;
    }
    target.isLocked =
      req.body?.isLocked !== undefined ? Boolean(req.body.isLocked) : !target.isLocked;
    if (target.isLocked) target.refreshToken = null;

    res.json({
      success: true,
      message: target.isLocked ? 'Đã khóa tài khoản thành viên' : 'Đã mở khóa tài khoản thành viên',
      data: { user: sanitizeUser(target) },
    });
  });

  // ----- REAL-TIME CHAT HISTORY & SEND -----
  router.get('/chat/:roomId', requireAuth, (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId || '');
    const messages = db.messages
      .filter((m) => m.roomId === roomId)
      .slice(-80);
    res.json({
      success: true,
      message: 'Lấy lịch sử trao đổi thành công',
      data: { messages },
    });
  });

  router.post('/chat/:roomId', requireAuth, (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId || '').slice(0, 128);
    const text = String(req.body?.text || '').trim().slice(0, 1500);
    if (!text) {
      res.status(400).json({ success: false, message: 'Nội dung tin nhắn không được để trống' });
      return;
    }
    const sender = db.users.find((u) => u._id === req.user!.id);
    if (!sender) {
      res.status(401).json({ success: false, message: 'Không tìm thấy người gửi' });
      return;
    }
    const msg: RealtimeChatMessage = {
      _id: createId(),
      roomId,
      senderId: sender._id,
      senderName: sender.name,
      text,
      createdAt: new Date().toISOString(),
    };
    db.messages.push(msg);
    schedulePersist();
    realtimeController?.broadcastToRoom(roomId, {
      type: 'chat:message',
      message: msg,
    });
    res.status(201).json({ success: true, message: 'Đã gửi tin nhắn', data: { message: msg } });
  });

  // ----- SERVER-SIDE GEMINI AI ASSISTANT -----
  router.post('/ai/suggest-listing', requireAuth, async (req: AuthRequest, res) => {
    const { title = '', category = 'other', location = '', conditionNote = '' } = req.body || {};
    if (String(title).trim().length < 3) {
      res.status(400).json({ success: false, message: 'Vui lòng nhập tên thiết bị ít nhất 3 ký tự để AI gợi ý' });
      return;
    }
    try {
      const suggestion = await suggestListingWithGemini({
        title: String(title).trim(),
        category: String(category),
        location: String(location).trim(),
        conditionNote: String(conditionNote).trim(),
      });
      res.json({
        success: true,
        message: 'Đã tạo gợi ý nội dung & định giá bằng Gemini AI',
        data: { suggestion },
      });
    } catch (err) {
      res.status(502).json({
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Không thể kết nối Gemini AI lúc này, vui lòng thử lại',
      });
    }
  });

  router.post('/ai/analyze-dispute', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
    const { reportId } = req.body || {};
    const report = db.reports.find((r) => r._id === reportId);
    if (!report) {
      res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo tranh chấp' });
      return;
    }
    const booking = db.bookings.find((b) => b._id === report.bookingId);
    const item = booking ? db.items.find((i) => i._id === booking.itemId) : null;
    try {
      const analysis = await analyzeDisputeWithGemini({
        itemTitle: item?.title || 'Thiết bị cho thuê',
        reasonType: report.reasonType,
        reason: report.reason,
        rentalFee: booking?.rentalFee || 0,
        depositAmount: booking?.depositAmount || 0,
        handoverImagesCount: booking?.handoverImages?.length || 0,
        returnImagesCount: booking?.returnImages?.length || 0,
        ownerConfirmedHandover: Boolean(booking?.ownerConfirmedHandover),
        renterConfirmedHandover: Boolean(booking?.renterConfirmedHandover),
        ownerConfirmedReturn: Boolean(booking?.ownerConfirmedReturn),
        renterConfirmedReturn: Boolean(booking?.renterConfirmedReturn),
      });
      res.json({
        success: true,
        message: 'Đã phân tích hồ sơ tranh chấp bằng Gemini AI',
        data: { analysis },
      });
    } catch (err) {
      res.status(502).json({
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Không thể phân tích tranh chấp bằng Gemini AI lúc này',
      });
    }
  });

  return router;
};

const startServer = async () => {
  const app = express();
  const httpServer = http.createServer(app);

  app.use((req, res, next) => {
    const startMethod = req.method;
    const isApiMutation =
      req.path.startsWith('/api/') &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(startMethod);
    if (isApiMutation) {
      res.on('finish', () => {
        if (res.statusCode < 400) {
          schedulePersist();
        }
      });
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/uploads', express.static(UPLOAD_DIR));

  app.use('/api', buildApiRouter());

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !disableHmr,
        ws: {
          server: httpServer,
          path: '/__vite_hmr',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  realtimeController = attachRealtimeHub(
    httpServer,
    (token) => {
      const decoded = verifyToken(token, ACCESS_SECRET);
      if (!decoded) return null;
      const user = db.users.find((u) => u._id === decoded.id);
      if (!user || user.isLocked) return null;
      return { id: user._id, name: user.name };
    },
    (roomId, sender, text) => {
      const msg: RealtimeChatMessage = {
        _id: createId(),
        roomId,
        senderId: sender.id,
        senderName: sender.name,
        text,
        createdAt: new Date().toISOString(),
      };
      db.messages.push(msg);
      schedulePersist();
      return msg;
    }
  );

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`P2P Rental production server đang chạy tại http://localhost:${PORT}`);
  });
};

startServer();

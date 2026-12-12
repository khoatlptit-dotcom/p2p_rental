import { Item, Review, User } from '../models/index.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../utils/jwtHelper.js';

/**
 * Đăng ký tài khoản thành viên mới (mật khẩu tự động hash qua Mongoose pre-save hook).
 */
export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone, address } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('Email này đã được đăng ký', 409));
  }

  const user = await User.create({
    name,
    email,
    password,
    phone: phone || '',
    address: address || '',
    role: 'user', // Luôn khóa role = user khi tự đăng ký
  });

  const payload = { id: user._id.toString(), role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return res.status(201).json({
    success: true,
    message: 'Đăng ký tài khoản thành công',
    data: {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    },
  });
});

/**
 * Đăng nhập bằng email & mật khẩu, kiểm tra trạng thái khóa tài khoản.
 */
export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +refreshToken');
  if (!user) {
    return next(new AppError('Email hoặc mật khẩu không chính xác', 401));
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    return next(new AppError('Email hoặc mật khẩu không chính xác', 401));
  }

  if (user.isLocked) {
    return next(new AppError('Tài khoản của bạn đã bị khóa bởi quản trị viên', 403));
  }

  const payload = { id: user._id.toString(), role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return res.status(200).json({
    success: true,
    message: 'Đăng nhập thành công',
    data: {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    },
  });
});

/**
 * Cấp lại Access Token mới từ Refresh Token hợp lệ (Token Rotation).
 */
export const refreshAccessToken = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    return next(new AppError('Refresh token không hợp lệ hoặc đã hết hạn', 401));
  }

  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user || user.refreshToken !== refreshToken) {
    return next(new AppError('Phiên làm việc không hợp lệ, vui lòng đăng nhập lại', 401));
  }

  if (user.isLocked) {
    return next(new AppError('Tài khoản đã bị khóa', 403));
  }

  const payload = { id: user._id.toString(), role: user.role };
  const newAccessToken = generateAccessToken(payload);
  const newRefreshToken = generateRefreshToken(payload);

  user.refreshToken = newRefreshToken;
  await user.save({ validateBeforeSave: false });

  return res.status(200).json({
    success: true,
    message: 'Làm mới phiên đăng nhập thành công',
    data: {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    },
  });
});

/**
 * Đăng xuất: xóa refreshToken lưu trong DB.
 */
export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { refreshToken: null });

  return res.status(200).json({
    success: true,
    message: 'Đăng xuất thành công',
    data: null,
  });
});

/**
 * Lấy thông tin cá nhân của người đang đăng nhập.
 */
export const getMe = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return next(new AppError('Không tìm thấy người dùng', 404));
  }

  return res.status(200).json({
    success: true,
    message: 'Lấy thông tin tài khoản thành công',
    data: { user },
  });
});

/**
 * Cập nhật thông tin hồ sơ cá nhân.
 */
export const updateMe = asyncHandler(async (req, res, next) => {
  const { name, phone, address, bio } = req.body;
  const user = await User.findById(req.user.id);

  if (!user) {
    return next(new AppError('Không tìm thấy người dùng', 404));
  }

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  if (bio !== undefined) user.bio = bio;
  if (req.file) {
    user.avatar = `/uploads/${req.file.filename}`;
  }

  await user.save();

  return res.status(200).json({
    success: true,
    message: 'Cập nhật hồ sơ thành công',
    data: { user },
  });
});

/**
 * Lấy hồ sơ công khai của chủ đồ (/api/users/:id) gồm các món đang cho thuê và đánh giá gần đây.
 */
export const getPublicUserProfile = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const user = await User.findById(id).select(
    'name avatar address bio ratingAvg ratingCount createdAt isLocked'
  );
  if (!user) {
    return next(new AppError('Không tìm thấy người dùng', 404));
  }

  const [items, reviews] = await Promise.all([
    Item.find({ ownerId: user._id, status: 'approved' }).sort({ createdAt: -1 }).lean(),
    Review.find({ revieweeId: user._id })
      .populate('reviewerId', 'name avatar')
      .populate('itemId', 'title images')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Lấy hồ sơ công khai thành công',
    data: {
      user,
      activeItemsCount: items.length,
      items,
      reviews,
    },
  });
});

/**
 * Wrapper bắt lỗi cho các hàm controller bất đồng bộ (async/await),
 * chuyển tiếp lỗi sang errorHandler middleware thay vì viết try/catch lặp lại.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default asyncHandler;

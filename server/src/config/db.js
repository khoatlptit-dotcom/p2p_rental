import mongoose from 'mongoose';

/**
 * Kết nối tới cơ sở dữ liệu MongoDB bằng Mongoose.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/p2p_rental';

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB đã kết nối: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`Lỗi kết nối MongoDB: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;

import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import { Booking, Item, Report, Review, User } from '../src/models/index.js';
import { calculateRentalPricing } from '../src/services/bookingService.js';

const DEMO_USERS = [
  {
    name: 'Quản trị viên P2P Rental',
    email: 'admin@demo.com',
    password: '123456',
    role: 'admin',
    phone: '0901000001',
    address: 'Quận 1, TP.HCM',
    bio: 'Điều phối kiểm duyệt sản phẩm và giải quyết tranh chấp trên nền tảng P2P Rental.',
    avatar: '',
  },
  {
    name: 'Nguyễn Minh Khoa',
    email: 'user1@demo.com',
    password: '123456',
    role: 'user',
    phone: '0902111222',
    address: 'Quận 3, TP.HCM',
    bio: 'Đam mê nhiếp ảnh và du lịch bụi, cho thuê thiết bị giữ gìn kỹ.',
    avatar: '',
  },
  {
    name: 'Trần Thảo Vy',
    email: 'user2@demo.com',
    password: '123456',
    role: 'user',
    phone: '0903222333',
    address: 'Cầu Giấy, Hà Nội',
    bio: 'Thích cắm trại cuối tuần và chơi nhạc acoustic.',
    avatar: '',
  },
  {
    name: 'Lê Hoàng Nam',
    email: 'user3@demo.com',
    password: '123456',
    role: 'user',
    phone: '0904333444',
    address: 'Quận 7, TP.HCM',
    bio: 'Kỹ sư cơ khí, có nhiều dụng cụ DIY và thiết bị điện tử chính hãng.',
    avatar: '',
  },
  {
    name: 'Phạm Ngọc Ánh',
    email: 'user4@demo.com',
    password: '123456',
    role: 'user',
    phone: '0905444555',
    address: 'Hải Châu, Đà Nẵng',
    bio: 'Thường xuyên công tác nên cho thuê vali và đồ thể thao ngoài trời.',
    avatar: '',
  },
  {
    name: 'Võ Đức Thịnh',
    email: 'user5@demo.com',
    password: '123456',
    role: 'user',
    phone: '0906555666',
    address: 'Bình Thạnh, TP.HCM',
    bio: 'Chuyên thiết bị quay vlog, gimbal và loa di động cho sự kiện nhỏ.',
    avatar: '',
  },
];

// 20 món đồ đa dạng danh mục, địa điểm và trạng thái (dùng ảnh cục bộ /uploads/seed/)
export const ITEM_TEMPLATES = [
  {
    ownerIndex: 1,
    title: 'Máy ảnh Sony Alpha A7 III + Lens 28-70mm',
    description: 'Máy ảnh full-frame quay 4K sắc nét, kèm 2 pin zin, sạc đôi, thẻ nhớ 128GB và túi chống sốc. Phù hợp chụp kỷ yếu, sự kiện và du lịch.',
    category: 'camera',
    pricePerDay: 350000,
    depositAmount: 5000000,
    location: 'Quận 3, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/camera.jpg'],
  },
  {
    ownerIndex: 1,
    title: 'Gimbal chống rung DJI RS 3 Mini',
    description: 'Gimbal gọn nhẹ chịu tải 2kg, pin dùng liên tục 10 giờ, hỗ trợ quay dọc TikTok/Reels mượt mà.',
    category: 'camera',
    pricePerDay: 180000,
    depositAmount: 2000000,
    location: 'Quận 3, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/gimbal.jpg'],
  },
  {
    ownerIndex: 2,
    title: 'Lều cắm trại Naturehike 4 người chống mưa',
    description: 'Lều 2 lớp khung nhôm siêu nhẹ, chống thấm PU3000mm, dựng nhanh trong 5 phút. Kèm 1 tấm bạt lót và đèn lều.',
    category: 'camping',
    pricePerDay: 150000,
    depositAmount: 1000000,
    location: 'Cầu Giấy, Hà Nội',
    status: 'approved',
    images: ['/uploads/seed/camping.jpg'],
  },
  {
    ownerIndex: 2,
    title: 'Bộ bàn ghế gấp gọn dã ngoại + Bếp ga mini',
    description: 'Combo gồm 1 bàn nhôm cuộn, 4 ghế xếp tựa lưng cao và bếp ga mini kèm hộp đựng gọn nhẹ để cốp ô tô hoặc chở xe máy.',
    category: 'camping',
    pricePerDay: 120000,
    depositAmount: 700000,
    location: 'Cầu Giấy, Hà Nội',
    status: 'approved',
    images: ['/uploads/seed/camping-table.jpg'],
  },
  {
    ownerIndex: 2,
    title: 'Đàn Guitar Acoustic Yamaha FG800 kèm bao da',
    description: 'Âm thanh vang ấm, action thấp dễ bấm, tặng kèm capo, phím gảy và máy lên dây điện tử.',
    category: 'music',
    pricePerDay: 90000,
    depositAmount: 1200000,
    location: 'Cầu Giấy, Hà Nội',
    status: 'approved',
    images: ['/uploads/seed/guitar.jpg'],
  },
  {
    ownerIndex: 3,
    title: 'Máy khoan búa pin DeWalt 20V + Bộ 37 mũi khoan',
    description: 'Khoan tường bê tông, gỗ, sắt mạnh mẽ, đi kèm 2 pin 20V 5.0Ah, sạc nhanh và hộp 37 mũi khoan vít đa năng.',
    category: 'diy',
    pricePerDay: 110000,
    depositAmount: 1500000,
    location: 'Quận 7, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/diy.jpg'],
  },
  {
    ownerIndex: 3,
    title: 'Máy chiếu mini Wanbo T6 Max Full HD',
    description: 'Máy chiếu Android TV tích hợp loa kép, độ phân giải 1080p sắc nét, thích hợp xem phim tại nhà hoặc họp nhóm.',
    category: 'electronics',
    pricePerDay: 160000,
    depositAmount: 2000000,
    location: 'Quận 7, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/projector.jpg'],
  },
  {
    ownerIndex: 4,
    title: 'Vali kéo Samsonite size 28 inch khóa TSA',
    description: 'Vali nhựa dẻo PC siêu bền, bánh xe xoay 360 độ êm ái, phù hợp chuyến đi 7-14 ngày hoặc du học.',
    category: 'luggage',
    pricePerDay: 85000,
    depositAmount: 1200000,
    location: 'Hải Châu, Đà Nẵng',
    status: 'approved',
    images: ['/uploads/seed/luggage.jpg'],
  },
  {
    ownerIndex: 4,
    title: 'Ván chèo SUP bơm hơi kèm mái chèo & áo phao',
    description: 'Ván SUP 2 lớp chịu tải 150kg, kèm bơm tay 2 chiều có đồng hồ áp suất, túi chống nước điện thoại và 2 áo phao.',
    category: 'sports',
    pricePerDay: 220000,
    depositAmount: 2500000,
    location: 'Hải Châu, Đà Nẵng',
    status: 'approved',
    images: ['/uploads/seed/sup.jpg'],
  },
  {
    ownerIndex: 5,
    title: 'Loa kéo Bluetooth JBL PartyBox + 2 Micro không dây',
    description: 'Công suất 160W âm bass uy lực, pin 12 tiếng, kèm 2 micro không dây hát karaoke tiệc ngoài trời.',
    category: 'electronics',
    pricePerDay: 280000,
    depositAmount: 3000000,
    location: 'Bình Thạnh, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/speaker.jpg'],
  },
  {
    ownerIndex: 5,
    title: 'Action Cam GoPro Hero 12 Black + Gậy 3-way',
    description: 'Quay 5.3K chống nước 10m không cần vỏ, chống rung HyperSmooth 6.0, kèm 3 pin Enduro và bộ ngàm gắn mũ bảo hiểm.',
    category: 'camera',
    pricePerDay: 240000,
    depositAmount: 3500000,
    location: 'Bình Thạnh, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/gopro.jpg'],
  },
  {
    ownerIndex: 1,
    title: 'Đàn Piano điện Casio PX-S1100 mỏng nhẹ',
    description: '88 phím nặng chuẩn piano cơ, tích hợp Bluetooth Audio, kèm chân đàn chữ X, pedal sustain và ghế ngồi.',
    category: 'music',
    pricePerDay: 260000,
    depositAmount: 4000000,
    location: 'Quận 3, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/piano.jpg'],
  },
  {
    ownerIndex: 2,
    title: 'Vali cabin xách tay 20 inch chống trầy xước',
    description: 'Thiết kế gọn nhẹ chuẩn hành lý xách tay các hãng hàng không nội địa và quốc tế, có khóa số TSA an toàn.',
    category: 'luggage',
    pricePerDay: 75000,
    depositAmount: 900000,
    location: 'Cầu Giấy, Hà Nội',
    status: 'approved',
    images: ['/uploads/seed/carryon.jpg'],
  },
  {
    ownerIndex: 3,
    title: 'Bộ máy vặn vít & siết bulong pin không chổi than',
    description: 'Phù hợp lắp đặt nội thất, sửa chữa xe máy và đồ gia dụng tại nhà, kèm hộp mũi vít đầy đủ kích cỡ.',
    category: 'diy',
    pricePerDay: 130000,
    depositAmount: 1400000,
    location: 'Quận 7, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/impact-driver.jpg'],
  },
  {
    ownerIndex: 4,
    title: 'Bộ vợt Tennis Wilson Pro Staff + 1 hộp bóng mới',
    description: 'Trọng lượng 290g cân bằng tốt cho người chơi phong trào, lưới mới đan lực 24kg, tặng kèm quấn cán mới.',
    category: 'sports',
    pricePerDay: 95000,
    depositAmount: 1200000,
    location: 'Hải Châu, Đà Nẵng',
    status: 'approved',
    images: ['/uploads/seed/tennis.jpg'],
  },
  {
    ownerIndex: 5,
    title: 'Máy chơi game Nintendo Switch OLED + 4 tay Joy-Con',
    description: 'Kèm 5 game tiệc tùng: Mario Kart 8, Overcooked, Super Smash Bros, FIFA và túi đựng chống sốc.',
    category: 'electronics',
    pricePerDay: 190000,
    depositAmount: 3500000,
    location: 'Bình Thạnh, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/switch.jpg'],
  },
  {
    ownerIndex: 1,
    title: 'Bộ đèn Studio Godox SL60W + Softbox bát giác 80cm',
    description: 'Phù hợp quay review sản phẩm, chụp lookbook tại nhà, kèm chân đèn cao 2.2m chắc chắn.',
    category: 'camera',
    pricePerDay: 170000,
    depositAmount: 1800000,
    location: 'Quận 3, TP.HCM',
    status: 'approved',
    images: ['/uploads/seed/studio-light.jpg'],
  },
  {
    ownerIndex: 3,
    title: 'Thang nhôm rút chữ A cao 3.8m khóa tự động',
    description: 'Thang nhôm dày chịu tải 150kg, gấp gọn chỉ 85cm dễ mang lên thang máy chung cư để sửa điện, lắp rèm.',
    category: 'other',
    pricePerDay: 80000,
    depositAmount: 800000,
    location: 'Quận 7, TP.HCM',
    status: 'pending',
    images: ['/uploads/seed/ladder.jpg'],
  },
  {
    ownerIndex: 4,
    title: 'Túi ngủ mùa đông Naturehike -5 độ C siêu nhẹ',
    description: 'Ruột bông giữ nhiệt tốt cho chuyến săn mây Tà Xùa, Đà Lạt, có thể ghép đôi 2 túi thành túi đôi.',
    category: 'camping',
    pricePerDay: 70000,
    depositAmount: 500000,
    location: 'Hải Châu, Đà Nẵng',
    status: 'pending',
    images: ['/uploads/seed/camping.jpg'],
  },
  {
    ownerIndex: 5,
    title: 'Micro thu âm không dây DJI Mic 2 (2 phát 1 thu)',
    description: 'Lọc ồn thông minh, thu âm nội bộ 32-bit float chống rè, tương thích cả máy ảnh và điện thoại.',
    category: 'other',
    pricePerDay: 185000,
    depositAmount: 2500000,
    location: 'Bình Thạnh, TP.HCM',
    status: 'draft',
    images: ['/uploads/seed/speaker.jpg'],
  },
];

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

const seedDatabase = async () => {
  await connectDB();

  console.log('Đang dọn dữ liệu cũ...');
  await Promise.all([
    Report.deleteMany({}),
    Review.deleteMany({}),
    Booking.deleteMany({}),
    Item.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log('Đang tạo 1 admin và 5 user demo...');
  const createdUsers = [];
  for (const userSeed of DEMO_USERS) {
    const user = await User.create(userSeed);
    createdUsers.push(user);
  }

  console.log('Đang tạo 20 món đồ đa dạng danh mục...');
  const createdItems = await Item.insertMany(
    ITEM_TEMPLATES.map((tpl) => ({
      ownerId: createdUsers[tpl.ownerIndex]._id,
      title: tpl.title,
      description: tpl.description,
      category: tpl.category,
      pricePerDay: tpl.pricePerDay,
      depositAmount: tpl.depositAmount,
      location: tpl.location,
      images: tpl.images,
      status: tpl.status,
    }))
  );

  const approvedItems = createdItems.filter((item) => item.status === 'approved');
  const memberUsers = createdUsers.slice(1);

  console.log('Đang tạo 30 đơn thuê (nhiều tháng & đa dạng trạng thái)...');
  const bookingDocs = [];

  for (let i = 0; i < 25; i += 1) {
    const item = approvedItems[i % approvedItems.length];
    const eligibleRenters = memberUsers.filter(
      (u) => u._id.toString() !== item.ownerId.toString()
    );
    const renter = eligibleRenters[i % eligibleRenters.length];

    const monthOffset = i % 6;
    const month = 6 + monthOffset; // Tháng 7..12/2026
    const startDay = 2 + Math.floor(i / 6) * 5;
    const durationDays = 2 + (i % 3);

    const startDate = new Date(Date.UTC(2026, month, startDay));
    const endDate = new Date(Date.UTC(2026, month, startDay + durationDays));
    const pricing = calculateRentalPricing({
      startDate,
      endDate,
      pricePerDay: item.pricePerDay,
      depositAmount: item.depositAmount,
    });

    bookingDocs.push({
      itemId: item._id,
      renterId: renter._id,
      ownerId: item.ownerId,
      startDate: pricing.startDate,
      endDate: pricing.endDate,
      rentalDays: pricing.rentalDays,
      pricePerDaySnapshot: item.pricePerDay,
      rentalFee: pricing.rentalFee,
      depositAmount: pricing.depositAmount,
      platformFee: pricing.platformFee,
      totalAmount: pricing.totalAmount,
      depositPaid: true,
      depositPaidAt: new Date(Date.UTC(2026, month, Math.max(1, startDay - 1))),
      status: 'COMPLETED',
      note: 'Chuyến đi cuối tuần, sẽ bảo quản đồ cẩn thận.',
      handoverImages: item.images.slice(0, 1),
      returnImages: item.images.slice(0, 1),
      ownerConfirmedHandover: true,
      renterConfirmedHandover: true,
      ownerConfirmedReturn: true,
      renterConfirmedReturn: true,
      createdAt: new Date(Date.UTC(2026, month, Math.max(1, startDay - 1))),
      updatedAt: endDate,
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
    const renter = createdUsers[spec.renterIdx];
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
    const pricing = calculateRentalPricing({
      startDate,
      endDate,
      pricePerDay: item.pricePerDay,
      depositAmount: item.depositAmount,
    });

    bookingDocs.push({
      itemId: item._id,
      renterId: renter._id,
      ownerId: item.ownerId,
      startDate: pricing.startDate,
      endDate: pricing.endDate,
      rentalDays: pricing.rentalDays,
      pricePerDaySnapshot: item.pricePerDay,
      rentalFee: pricing.rentalFee,
      depositAmount: pricing.depositAmount,
      platformFee: pricing.platformFee,
      totalAmount: pricing.totalAmount,
      depositPaid: spec.depositPaid,
      depositPaidAt: spec.depositPaid ? new Date() : null,
      status: spec.status,
      note: 'Đặt lịch trực tiếp qua P2P Rental.',
      handoverImages: ['HANDED_OVER', 'RETURNED', 'DISPUTED'].includes(spec.status)
        ? item.images.slice(0, 1)
        : [],
      returnImages: spec.status === 'RETURNED' ? item.images.slice(0, 1) : [],
      ownerConfirmedHandover: ['HANDED_OVER', 'RETURNED', 'DISPUTED'].includes(spec.status),
      renterConfirmedHandover: ['HANDED_OVER', 'RETURNED'].includes(spec.status),
      ownerConfirmedReturn: false,
      renterConfirmedReturn: spec.status === 'RETURNED',
    });
  }

  const createdBookings = await Booking.insertMany(bookingDocs);

  console.log('Đang tạo 50 đánh giá hai chiều...');
  const completedBookings = createdBookings.filter((b) => b.status === 'COMPLETED');
  const reviewDocs = [];

  completedBookings.forEach((booking, idx) => {
    const renterRating = idx % 4 === 0 ? 4 : 5;
    const ownerRating = idx % 5 === 0 ? 4 : 5;

    reviewDocs.push({
      bookingId: booking._id,
      itemId: booking.itemId,
      reviewerId: booking.renterId,
      revieweeId: booking.ownerId,
      roleOfReviewer: 'renter',
      rating: renterRating,
      comment: RENTER_COMMENTS[idx % RENTER_COMMENTS.length],
    });

    reviewDocs.push({
      bookingId: booking._id,
      itemId: booking.itemId,
      reviewerId: booking.ownerId,
      revieweeId: booking.renterId,
      roleOfReviewer: 'owner',
      rating: ownerRating,
      comment: OWNER_COMMENTS[idx % OWNER_COMMENTS.length],
    });
  });

  await Review.insertMany(reviewDocs);

  const disputedBooking = createdBookings.find((b) => b.status === 'DISPUTED');
  if (disputedBooking) {
    await Report.create({
      bookingId: disputedBooking._id,
      reporterId: disputedBooking.ownerId,
      reportedUserId: disputedBooking.renterId,
      reasonType: 'damage',
      reason:
        'Loa trả lại bị trầy xước mạnh ở mặt trước và thiếu dây nguồn sạc đi kèm. Đề nghị Admin hỗ trợ kiểm tra đối chiếu ảnh bàn giao.',
      evidence: ['/uploads/seed/speaker.jpg'],
      status: 'open',
    });
  }

  console.log('Đang đồng bộ thống kê đánh giá & lượt thuê...');
  const [userStats, itemReviewStats, itemRentStats] = await Promise.all([
    Review.aggregate([
      { $group: { _id: '$revieweeId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { roleOfReviewer: 'renter' } },
      { $group: { _id: '$itemId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { status: 'COMPLETED' } },
      { $group: { _id: '$itemId', rentCount: { $sum: 1 } } },
    ]),
  ]);

  await Promise.all([
    ...userStats.map((s) =>
      User.findByIdAndUpdate(s._id, {
        ratingAvg: Math.round(s.avg * 10) / 10,
        ratingCount: s.count,
      })
    ),
    ...itemReviewStats.map((s) =>
      Item.findByIdAndUpdate(s._id, {
        ratingAvg: Math.round(s.avg * 10) / 10,
        ratingCount: s.count,
      })
    ),
    ...itemRentStats.map((s) =>
      Item.findByIdAndUpdate(s._id, {
        rentCount: s.rentCount,
      })
    ),
  ]);

  console.log('Seed dữ liệu hoàn tất:');
  console.log(`- Users: ${createdUsers.length} (1 admin, 5 user)`);
  console.log(`- Items: ${createdItems.length}`);
  console.log(`- Bookings: ${createdBookings.length}`);
  console.log(`- Reviews: ${reviewDocs.length}`);
  console.log(`- Reports: ${disputedBooking ? 1 : 0}`);

  await mongoose.connection.close();
  process.exit(0);
};

if (process.argv[1]?.endsWith('seed.js')) {
  seedDatabase().catch(async (error) => {
    console.error('Lỗi khi chạy seed:', error);
    await mongoose.connection.close();
    process.exit(1);
  });
}

import { FileCheck2, Printer } from 'lucide-react';
import { formatDateVN } from '../utils/dateHelpers';
import { formatCurrencyVND } from '../utils/formatCurrency';
import Button from './Button';
import Modal from './Modal';

const RentalContractModal = ({ isOpen, onClose, booking }) => {
  if (!booking) return null;

  const item = booking.itemId;
  const owner = booking.ownerId;
  const renter = booking.renterId;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Hợp đồng thuê tài sản điện tử P2P" maxWidth="max-w-2xl">
      <div className="space-y-5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        <div className="border-b border-slate-200 pb-4 text-center dark:border-slate-800">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cộng hòa Xã hội Chủ nghĩa Việt Nam · Độc lập - Tự do - Hạnh phúc
          </p>
          <h3 className="mt-2 font-display text-lg font-extrabold text-slate-900 dark:text-white">
            HỢP ĐỒNG THUÊ TÀI SẢN CÁ NHÂN ĐIỆN TỬ
          </h3>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Mã giao dịch: #{String(booking._id || '').slice(-10).toUpperCase()} · Ngày lập:{' '}
            {formatDateVN(booking.createdAt)}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-stone-50 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950">
          <div>
            <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
              Bên A (Chủ sở hữu tài sản)
            </p>
            <p className="mt-1 font-semibold">{owner?.name || 'Chủ đồ P2P'}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Địa chỉ: {owner?.address || item?.location || 'Việt Nam'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Điện thoại: {owner?.phone || 'Đã xác minh tài khoản'}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
              Bên B (Người thuê tài sản)
            </p>
            <p className="mt-1 font-semibold">{renter?.name || 'Người thuê P2P'}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Địa chỉ: {renter?.address || 'Việt Nam'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Điện thoại: {renter?.phone || 'Đã xác minh tài khoản'}
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-xs sm:text-sm">
          <p>
            <strong>Điều 1. Tài sản & Thời hạn thuê:</strong> Bên A đồng ý cho Bên B thuê tài sản{' '}
            <strong>{item?.title || 'Thiết bị'}</strong> tại khu vực{' '}
            <strong>{item?.location || 'thỏa thuận'}</strong> từ ngày{' '}
            <strong className="tabular-nums">{formatDateVN(booking.startDate)}</strong> đến ngày{' '}
            <strong className="tabular-nums">{formatDateVN(booking.endDate)}</strong> (
            <strong className="tabular-nums">{booking.rentalDays}</strong> ngày).
          </p>
          <p>
            <strong>Điều 2. Giá trị thuê & Tiền đặt cọc bảo vệ:</strong> Phí thuê trọn kỳ là{' '}
            <strong className="tabular-nums">{formatCurrencyVND(booking.rentalFee)}</strong>; tiền
            đặt cọc giữ tài sản là{' '}
            <strong className="tabular-nums">{formatCurrencyVND(booking.depositAmount)}</strong>{' '}
            ({booking.depositPaid ? 'Đã ghi nhận thanh toán cọc' : 'Chờ thanh toán cọc'}).
          </p>
          <p>
            <strong>Điều 3. Bàn giao, hoàn trả & Xử lý sự cố:</strong> Hai bên thực hiện chụp ảnh
            đối chiếu tình trạng tài sản lúc giao và lúc trả trực tiếp trên hệ thống P2P Rental. Khi
            hoàn trả nguyên vẹn đúng hạn, tiền cọc được hoàn trả toàn bộ cho Bên B; trường hợp phát
            sinh hư hỏng hoặc mất phụ kiện, quản trị viên nền tảng căn cứ chứng cứ ảnh hai chiều để
            phân xử công bằng theo Bộ luật Dân sự.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-center text-xs dark:border-slate-800">
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <p className="font-bold">Xác nhận điện tử Bên A</p>
            <p className="mt-1 text-emerald-700 dark:text-emerald-400">
              {booking.ownerConfirmedHandover || ['APPROVED', 'HANDED_OVER', 'RETURNED', 'COMPLETED'].includes(booking.status)
                ? 'Đã xác nhận giao dịch'
                : 'Đang chờ duyệt'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
            <p className="font-bold">Xác nhận điện tử Bên B</p>
            <p className="mt-1 text-emerald-700 dark:text-emerald-400">
              {booking.depositPaid || booking.renterConfirmedHandover
                ? 'Đã xác nhận đặt cọc / nhận đồ'
                : 'Đã khởi tạo yêu cầu'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 print:hidden">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <FileCheck2 className="h-4 w-4 text-emerald-600" />
            Lưu trữ đối chiếu trực tuyến trên P2P Rental
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
            <Button onClick={handlePrint}>
              <Printer className="h-4 w-4" />
              In / Lưu PDF
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default RentalContractModal;

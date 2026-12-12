import { CheckCircle2, Copy, QrCode, ShieldCheck } from 'lucide-react';
import QRCode from 'qrcode';
import { useContext, useEffect, useMemo, useState } from 'react';
import { ToastContext } from '../contexts/ToastContext';
import { formatCurrencyVND } from '../utils/formatCurrency';
import { buildTransferReference, buildVietQRPayload } from '../utils/vietqrHelpers';
import Button from './Button';
import Modal from './Modal';

const VietQRModal = ({
  isOpen,
  onClose,
  bookingId = '',
  itemTitle = '',
  amount = 0,
  onConfirmPaid,
  loading = false,
}) => {
  const { showToast } = useContext(ToastContext);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const referenceCode = useMemo(() => buildTransferReference(bookingId), [bookingId]);
  const qrPayload = useMemo(
    () =>
      buildVietQRPayload({
        bankBin: '970436',
        accountNumber: '1028889999',
        amount,
        addInfo: referenceCode,
      }),
    [amount, referenceCode]
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    let cancelled = false;
    QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, qrPayload]);

  const handleCopy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast(`Đã sao chép ${label}`, 'success');
    } catch {
      showToast('Không thể sao chép tự động', 'info');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Thanh toán cọc qua VietQR" size="md">
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              Quét mã bằng ứng dụng ngân hàng bất kỳ (VietQR / NAPAS 247). Tiền cọc cho{' '}
              <strong>{itemTitle || 'đơn thuê'}</strong> được bảo vệ đến khi hoàn tất trả đồ.
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Mã VietQR thanh toán tiền cọc"
              className="h-52 w-52 rounded-lg border border-slate-100 bg-white p-2"
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
              <QrCode className="h-10 w-10" />
            </div>
          )}

          <p className="mt-3 font-display text-xl font-extrabold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatCurrencyVND(amount)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Ngân hàng Vietcombank (Escrow P2P Rental)
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Số tài khoản:</span>
            <button
              type="button"
              onClick={() => handleCopy('1028889999', 'số tài khoản')}
              className="inline-flex items-center gap-1.5 font-semibold text-slate-900 tabular-nums hover:text-emerald-600 dark:text-slate-100 cursor-pointer"
            >
              1028889999
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">Nội dung chuyển khoản:</span>
            <button
              type="button"
              onClick={() => handleCopy(referenceCode, 'nội dung chuyển khoản')}
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline dark:text-emerald-400 cursor-pointer"
            >
              {referenceCode}
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button onClick={onConfirmPaid} loading={loading}>
            <CheckCircle2 className="h-4 w-4" />
            Xác nhận đã chuyển khoản cọc
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default VietQRModal;

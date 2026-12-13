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
        <div className="console-subcard rounded-2xl p-3.5 text-xs">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--burnt)]" aria-hidden="true" />
            <span className="font-medium text-[var(--keyInk)]">
              Quét mã bằng ứng dụng ngân hàng bất kỳ (VietQR / NAPAS 247). Tiền cọc cho{' '}
              <strong>{itemTitle || 'đơn thuê'}</strong> được bảo vệ đến khi hoàn tất trả đồ.
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center rounded-2xl border-2 border-black/10 bg-white p-5">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt="Mã VietQR thanh toán tiền cọc"
              className="h-52 w-52 rounded-xl border border-black/10 bg-white p-2"
            />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center rounded-xl bg-[var(--disc)] console-muted">
              <QrCode className="h-10 w-10" />
            </div>
          )}

          <p className="mt-3 font-display text-2xl font-black text-[var(--burnt)] tabular-nums">
            {formatCurrencyVND(amount)}
          </p>
          <p className="mt-0.5 text-xs font-semibold console-muted">
            Ngân hàng Vietcombank (Escrow P2P Rental)
          </p>
        </div>

        <div className="console-subcard space-y-2 rounded-2xl p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="console-muted">Số tài khoản:</span>
            <button
              type="button"
              onClick={() => handleCopy('1028889999', 'số tài khoản')}
              className="inline-flex items-center gap-1.5 font-extrabold text-[var(--keyInk)] tabular-nums hover:text-[var(--burnt)] cursor-pointer"
            >
              1028889999
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="console-muted">Nội dung chuyển khoản:</span>
            <button
              type="button"
              onClick={() => handleCopy(referenceCode, 'nội dung chuyển khoản')}
              className="inline-flex items-center gap-1.5 font-extrabold text-[var(--burnt)] hover:underline cursor-pointer"
            >
              {referenceCode}
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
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

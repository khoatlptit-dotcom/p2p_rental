const tlv = (id, value) => {
  const str = String(value);
  const len = String(str.length).padStart(2, '0');
  return `${id}${len}${str}`;
};

const computeCrc16Ccitt = (input) => {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

export const buildTransferReference = (bookingId = '') => {
  const clean = String(bookingId || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(-8);
  return `P2PCOC${clean || 'RENTAL'}`;
};

/**
 * Tạo chuỗi chuẩn EMVCo VietQR (NAPAS IBFT) miễn phí hoàn toàn không qua cổng trung gian.
 */
export const buildVietQRPayload = ({
  bankBin = '970436',
  accountNumber = '1028889999',
  amount = 0,
  addInfo = 'P2P RENTAL COC',
}) => {
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));
  const cleanInfo = String(addInfo || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .trim()
    .slice(0, 50);

  const bankInfo = tlv('00', bankBin) + tlv('01', accountNumber);
  const merchantAccountInfo =
    tlv('00', 'A000000727') + tlv('01', bankInfo) + tlv('02', 'QRIBFTTA');

  const body =
    tlv('00', '01') +
    tlv('01', safeAmount > 0 ? '12' : '11') +
    tlv('38', merchantAccountInfo) +
    tlv('53', '704') +
    (safeAmount > 0 ? tlv('54', String(safeAmount)) : '') +
    tlv('58', 'VN') +
    tlv('62', tlv('08', cleanInfo || 'P2P RENTAL')) +
    '6304';

  return `${body}${computeCrc16Ccitt(body)}`;
};

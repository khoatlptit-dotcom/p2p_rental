import { GoogleGenAI, Type } from '@google/genai';

export interface ListingSuggestionInput {
  title: string;
  category: string;
  location: string;
  conditionNote?: string;
}

export interface ListingSuggestionResult {
  polishedTitle: string;
  description: string;
  suggestedPricePerDay: number;
  suggestedDepositAmount: number;
  handoverChecklist: string[];
  priceRationale: string;
}

export interface DisputeAnalysisInput {
  itemTitle: string;
  reasonType: string;
  reason: string;
  rentalFee: number;
  depositAmount: number;
  handoverImagesCount: number;
  returnImagesCount: number;
  ownerConfirmedHandover: boolean;
  renterConfirmedHandover: boolean;
  ownerConfirmedReturn: boolean;
  renterConfirmedReturn: boolean;
}

export interface DisputeAnalysisResult {
  summary: string;
  recommendedAction: 'refund_deposit' | 'forfeit_deposit' | 'lock_user';
  confidence: string;
  reasoning: string;
  suggestedAdminNote: string;
}

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Máy chủ chưa được cấu hình GEMINI_API_KEY để sử dụng trợ lý AI.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

export const suggestListingWithGemini = async (
  input: ListingSuggestionInput
): Promise<ListingSuggestionResult> => {
  const ai = getGeminiClient();

  const prompt = [
    'Bạn là chuyên gia định giá và biên tập tin cho thuê đồ cá nhân P2P tại Việt Nam.',
    `Tên thiết bị/món đồ: "${input.title}"`,
    `Danh mục: "${input.category}"`,
    `Khu vực giao nhận: "${input.location || 'TP.HCM / Hà Nội'}"`,
    input.conditionNote ? `Ghi chú tình trạng từ chủ đồ: "${input.conditionNote}"` : '',
    'Hãy tạo phản hồi JSON chuẩn xác bằng tiếng Việt tự nhiên, chuyên nghiệp, gồm:',
    '- polishedTitle: Tiêu đề thu hút, rõ dòng máy/kích cỡ (tối đa 100 ký tự).',
    '- description: Mô tả chi tiết từ 3-5 câu nêu rõ công năng, phụ kiện nên đi kèm và lưu ý bảo quản (tối thiểu 60 ký tự).',
    '- suggestedPricePerDay: Giá thuê theo ngày hợp lý tại Việt Nam (số nguyên VNĐ, bội số 5000, tối thiểu 30000).',
    '- suggestedDepositAmount: Tiền cọc hợp lý để bảo vệ chủ đồ (số nguyên VNĐ, bội số 50000).',
    '- handoverChecklist: 4 mục ngắn gọn kiểm tra khi bàn giao trực tiếp.',
    '- priceRationale: 1-2 câu giải thích ngắn cơ sở định giá.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          polishedTitle: { type: Type.STRING },
          description: { type: Type.STRING },
          suggestedPricePerDay: { type: Type.INTEGER },
          suggestedDepositAmount: { type: Type.INTEGER },
          handoverChecklist: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          priceRationale: { type: Type.STRING },
        },
        required: [
          'polishedTitle',
          'description',
          'suggestedPricePerDay',
          'suggestedDepositAmount',
          'handoverChecklist',
          'priceRationale',
        ],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}') as Partial<ListingSuggestionResult>;
  return {
    polishedTitle: String(parsed.polishedTitle || input.title).slice(0, 140),
    description: String(parsed.description || '').trim(),
    suggestedPricePerDay: Math.max(10000, Number(parsed.suggestedPricePerDay) || 150000),
    suggestedDepositAmount: Math.max(0, Number(parsed.suggestedDepositAmount) || 1000000),
    handoverChecklist: Array.isArray(parsed.handoverChecklist)
      ? parsed.handoverChecklist.slice(0, 5).map(String)
      : [],
    priceRationale: String(parsed.priceRationale || ''),
  };
};

export const analyzeDisputeWithGemini = async (
  input: DisputeAnalysisInput
): Promise<DisputeAnalysisResult> => {
  const ai = getGeminiClient();

  const prompt = [
    'Bạn là cố vấn phân xử tranh chấp khách quan trên sàn cho thuê đồ cá nhân P2P tại Việt Nam.',
    `Sản phẩm: ${input.itemTitle}`,
    `Loại khiếu nại: ${input.reasonType}`,
    `Nội dung khiếu nại: ${input.reason}`,
    `Giá trị thuê: ${input.rentalFee} VNĐ | Tiền cọc đang giữ: ${input.depositAmount} VNĐ`,
    `Ảnh bàn giao: ${input.handoverImagesCount} ảnh (Chủ đồ xác nhận: ${input.ownerConfirmedHandover}, Người thuê xác nhận: ${input.renterConfirmedHandover})`,
    `Ảnh trả đồ: ${input.returnImagesCount} ảnh (Chủ đồ xác nhận: ${input.ownerConfirmedReturn}, Người thuê xác nhận: ${input.renterConfirmedReturn})`,
    'Hãy trả về JSON bằng tiếng Việt gồm:',
    '- summary: Tóm tắt khách quan tình huống tranh chấp (1-2 câu).',
    '- recommendedAction: Chỉ chọn 1 trong 3 giá trị: refund_deposit | forfeit_deposit | lock_user.',
    '- confidence: Mức độ tự tin (Cao / Trung bình / Cần bổ sung chứng cứ).',
    '- reasoning: Phân tích căn cứ đối chiếu ảnh và xác nhận 2 bên (2-3 câu).',
    '- suggestedAdminNote: Mẫu ghi chú kết luận trang trọng để Admin dùng xử lý đơn.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          recommendedAction: {
            type: Type.STRING,
            enum: ['refund_deposit', 'forfeit_deposit', 'lock_user'],
          },
          confidence: { type: Type.STRING },
          reasoning: { type: Type.STRING },
          suggestedAdminNote: { type: Type.STRING },
        },
        required: [
          'summary',
          'recommendedAction',
          'confidence',
          'reasoning',
          'suggestedAdminNote',
        ],
      },
    },
  });

  const parsed = JSON.parse(response.text || '{}') as Partial<DisputeAnalysisResult>;
  const validActions = new Set(['refund_deposit', 'forfeit_deposit', 'lock_user']);
  const action = validActions.has(String(parsed.recommendedAction))
    ? (parsed.recommendedAction as DisputeAnalysisResult['recommendedAction'])
    : 'refund_deposit';

  return {
    summary: String(parsed.summary || ''),
    recommendedAction: action,
    confidence: String(parsed.confidence || 'Trung bình'),
    reasoning: String(parsed.reasoning || ''),
    suggestedAdminNote: String(parsed.suggestedAdminNote || ''),
  };
};

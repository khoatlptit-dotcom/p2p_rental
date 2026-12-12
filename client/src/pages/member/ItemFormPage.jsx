import { ArrowLeft, ImagePlus, Sparkles, X } from 'lucide-react';
import { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { mirrorItemToFirestore } from '../../../../src/firebase';
import Button from '../../components/Button';
import Input from '../../components/Input';
import LoadingSpinner from '../../components/LoadingSpinner';
import Select from '../../components/Select';
import Textarea from '../../components/Textarea';
import { ToastContext } from '../../contexts/ToastContext';
import api, { extractErrorMessage } from '../../services/api';
import { ITEM_CATEGORY_OPTIONS } from '../../utils/constants';
import { resolveAssetUrl } from '../../utils/dateHelpers';

const MAX_IMAGES = 6;
const MAX_SIZE_BYTES = 3 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const ItemFormPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const { showToast } = useContext(ToastContext);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    category: 'camera',
    pricePerDay: '',
    depositAmount: '',
    location: '',
    description: '',
    status: 'pending',
  });
  const [existingImages, setExistingImages] = useState([]);
  const [newFiles, setNewFiles] = useState([]); // [{ file, previewUrl, id }]
  const [errors, setErrors] = useState({});
  const [loadingInit, setLoadingInit] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [aiMeta, setAiMeta] = useState(null);

  useEffect(() => {
    if (!isEditMode) return undefined;
    let cancelled = false;
    const loadItem = async () => {
      try {
        const res = await api.get(`/items/${id}`);
        if (!cancelled && res.data?.data?.item) {
          const item = res.data.data.item;
          setForm({
            title: item.title || '',
            category: item.category || 'camera',
            pricePerDay: String(item.pricePerDay ?? ''),
            depositAmount: String(item.depositAmount ?? ''),
            location: item.location || '',
            description: item.description || '',
            status: item.status === 'draft' ? 'draft' : 'pending',
          });
          setExistingImages(item.images || []);
        }
      } catch (err) {
        showToast(extractErrorMessage(err, 'Không tải được thông tin món đồ'), 'error');
        navigate('/my-items');
      } finally {
        if (!cancelled) setLoadingInit(false);
      }
    };
    loadItem();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, navigate, showToast]);

  useEffect(() => {
    return () => {
      newFiles.forEach((entry) => URL.revokeObjectURL(entry.previewUrl));
    };
  }, [newFiles]);

  const handleFieldChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const totalCurrent = existingImages.length + newFiles.length;
    if (totalCurrent + selected.length > MAX_IMAGES) {
      setErrors((prev) => ({
        ...prev,
        images: `Mỗi món đồ chỉ được tải lên tối đa ${MAX_IMAGES} ảnh`,
      }));
      return;
    }

    const validEntries = [];
    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          images: 'Chỉ chấp nhận tệp ảnh JPEG, PNG hoặc WEBP',
        }));
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setErrors((prev) => ({
          ...prev,
          images: `Ảnh "${file.name}" vượt quá giới hạn 3MB`,
        }));
        return;
      }
      validEntries.push({
        id: `${Date.now()}_${file.name}_${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setErrors((prev) => ({ ...prev, images: '' }));
    setNewFiles((prev) => [...prev, ...validEntries]);
    e.target.value = '';
  };

  const removeExistingImage = (imgUrl) => {
    setExistingImages((prev) => prev.filter((img) => img !== imgUrl));
  };

  const removeNewFile = (entryId) => {
    setNewFiles((prev) => {
      const target = prev.find((item) => item.id === entryId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== entryId);
    });
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim() || form.title.trim().length < 5) {
      nextErrors.title = 'Tên món đồ phải có ít nhất 5 ký tự';
    }
    if (!form.category) {
      nextErrors.category = 'Vui lòng chọn danh mục';
    }
    if (!form.pricePerDay || Number(form.pricePerDay) < 10000) {
      nextErrors.pricePerDay = 'Giá thuê tối thiểu 10.000đ/ngày';
    }
    if (form.depositAmount === '' || Number(form.depositAmount) < 0) {
      nextErrors.depositAmount = 'Tiền cọc không được âm';
    }
    if (!form.location.trim()) {
      nextErrors.location = 'Vui lòng nhập địa điểm giao nhận';
    }
    if (!form.description.trim() || form.description.trim().length < 20) {
      nextErrors.description = 'Mô tả chi tiết tối thiểu 20 ký tự';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', form.title.trim());
      formData.append('category', form.category);
      formData.append('pricePerDay', form.pricePerDay);
      formData.append('depositAmount', form.depositAmount);
      formData.append('location', form.location.trim());
      formData.append('description', form.description.trim());
      if (!isEditMode) {
        formData.append('status', form.status);
      } else {
        formData.append('existingImages', JSON.stringify(existingImages));
      }
      newFiles.forEach((entry) => {
        formData.append('images', entry.file);
      });

      const res = isEditMode
        ? await api.put(`/items/${id}`, formData)
        : await api.post('/items', formData);

      if (res.data?.data?.item) {
        mirrorItemToFirestore(res.data.data.item).catch(() => {});
      }

      showToast(res.data.message || 'Lưu món đồ thành công', 'success');
      navigate('/my-items');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể lưu món đồ'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiSuggest = async () => {
    if (!form.title.trim() || form.title.trim().length < 3) {
      showToast('Hãy nhập tên món đồ (ít nhất 3 ký tự) trước khi dùng AI gợi ý', 'info');
      return;
    }
    setAiLoading(true);
    try {
      const res = await api.post('/ai/suggest-listing', {
        title: form.title.trim(),
        category: form.category,
        location: form.location.trim(),
        conditionNote: aiNote.trim(),
      });
      const sug = res.data?.data?.suggestion;
      if (sug) {
        setForm((prev) => ({
          ...prev,
          title: sug.polishedTitle || prev.title,
          description: sug.description || prev.description,
          pricePerDay: String(sug.suggestedPricePerDay || prev.pricePerDay),
          depositAmount: String(sug.suggestedDepositAmount ?? prev.depositAmount),
        }));
        setAiMeta(sug);
        showToast('Gemini AI đã điền gợi ý mô tả & giá thuê chuẩn thị trường!', 'success');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tạo gợi ý AI lúc này'), 'error');
    } finally {
      setAiLoading(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <LoadingSpinner label="Đang tải dữ liệu món đồ..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        to="/my-items"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Quay lại danh sách đồ của tôi
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {isEditMode ? 'Chỉnh sửa món đồ' : 'Đăng đồ cho thuê mới'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Điền đầy đủ thông tin để người thuê dễ dàng tìm thấy và tin tưởng đặt lịch
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  Trợ lý Gemini AI gợi ý nội dung &amp; định giá
                </p>
                <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                  Nhập tên món đồ bên dưới rồi bấm gợi ý để tự động viết mô tả chuẩn và đề xuất giá thuê/tiền cọc.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                loading={aiLoading}
                onClick={handleAiSuggest}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Gợi ý ngay
              </Button>
            </div>
            <div className="mt-3">
              <input
                type="text"
                value={aiNote}
                onChange={(e) => setAiNote(e.target.value)}
                placeholder="Ghi chú nhanh cho AI (VD: Mới 98%, kèm 2 pin và thẻ nhớ 128GB)..."
                aria-label="Ghi chú tình trạng thiết bị cho AI"
                className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none dark:border-emerald-800 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            {aiMeta && (
              <div className="mt-3 rounded-lg border border-emerald-200/80 bg-white/90 p-3 text-xs text-slate-700 dark:border-emerald-900/50 dark:bg-slate-900 dark:text-slate-300">
                {aiMeta.priceRationale && (
                  <p className="font-medium text-emerald-800 dark:text-emerald-300">
                    Cơ sở định giá: {aiMeta.priceRationale}
                  </p>
                )}
                {aiMeta.handoverChecklist?.length > 0 && (
                  <ul className="mt-1.5 list-disc pl-4 space-y-0.5">
                    {aiMeta.handoverChecklist.map((check) => (
                      <li key={check}>{check}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <Input
            id="item-title"
            label="Tên món đồ"
            value={form.title}
            onChange={handleFieldChange('title')}
            placeholder="Ví dụ: Máy ảnh Sony Alpha A7 III + Lens 28-70mm"
            error={errors.title}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              id="item-category"
              label="Danh mục"
              value={form.category}
              onChange={handleFieldChange('category')}
              options={ITEM_CATEGORY_OPTIONS.filter((opt) => opt.value)}
              error={errors.category}
              required
            />
            <Input
              id="item-location"
              label="Khu vực giao nhận"
              value={form.location}
              onChange={handleFieldChange('location')}
              placeholder="Ví dụ: Quận 3, TP.HCM"
              error={errors.location}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              id="item-price"
              label="Giá thuê / ngày (VNĐ)"
              type="number"
              min="10000"
              value={form.pricePerDay}
              onChange={handleFieldChange('pricePerDay')}
              placeholder="250000"
              error={errors.pricePerDay}
              required
            />
            <Input
              id="item-deposit"
              label="Tiền cọc giữ đồ (VNĐ)"
              type="number"
              min="0"
              value={form.depositAmount}
              onChange={handleFieldChange('depositAmount')}
              placeholder="2000000"
              error={errors.depositAmount}
              required
            />
          </div>

          <Textarea
            id="item-description"
            label="Mô tả chi tiết & Phụ kiện"
            rows={5}
            value={form.description}
            onChange={handleFieldChange('description')}
            placeholder="Mô tả tình trạng thiết bị, phụ kiện đi kèm, hướng dẫn bảo quản và lưu ý bàn giao..."
            error={errors.description}
            required
          />

          {!isEditMode && (
            <Select
              id="item-status"
              label="Trạng thái sau khi lưu"
              value={form.status}
              onChange={handleFieldChange('status')}
              options={[
                { value: 'pending', label: 'Gửi Admin duyệt để cho thuê ngay' },
                { value: 'draft', label: 'Lưu bản nháp (chưa gửi duyệt)' },
              ]}
            />
          )}

          <div className="space-y-2">
            <label
              htmlFor="item-images"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Hình ảnh sản phẩm (tối đa 6 ảnh, ≤ 3MB/ảnh, JPEG/PNG/WEBP)
            </label>

            <div className="flex flex-wrap gap-3">
              {existingImages.map((img) => (
                <div
                  key={img}
                  className="relative h-24 w-24 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                >
                  <img
                    src={resolveAssetUrl(img)}
                    alt="Ảnh hiện tại"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(img)}
                    aria-label="Xóa ảnh này"
                    className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {newFiles.map((entry) => (
                <div
                  key={entry.id}
                  className="relative h-24 w-24 overflow-hidden rounded-lg border border-emerald-400"
                >
                  <img
                    src={entry.previewUrl}
                    alt="Ảnh mới chọn"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewFile(entry.id)}
                    aria-label="Xóa ảnh mới"
                    className="absolute right-1 top-1 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {existingImages.length + newFiles.length < MAX_IMAGES && (
                <label
                  htmlFor="item-images"
                  className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-600 hover:border-emerald-500 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
                >
                  <ImagePlus className="h-5 w-5" />
                  <span>Thêm ảnh</span>
                  <input
                    id="item-images"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFileSelect}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {errors.images && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.images}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <Button variant="outline" onClick={() => navigate('/my-items')}>
              Hủy
            </Button>
            <Button type="submit" loading={submitting}>
              {isEditMode ? 'Lưu thay đổi' : 'Đăng món đồ'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ItemFormPage;

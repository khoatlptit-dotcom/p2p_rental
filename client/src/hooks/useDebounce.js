import { useEffect, useState } from 'react';

/**
 * Custom hook trì hoãn cập nhật giá trị khi người dùng đang gõ (tránh gọi API liên tục).
 */
const useDebounce = (value, delay = 400) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timerId);
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;

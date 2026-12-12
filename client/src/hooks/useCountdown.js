import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Custom hook đếm ngược thời gian giữ chỗ thuê (mặc định 600 giây = 10 phút).
 * Dùng useRef lưu interval ID và dọn dẹp timer trong useEffect khi unmount.
 */
const useCountdown = (initialSeconds = 600, { active = true, onExpire } = {}) => {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const intervalRef = useRef(null);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const reset = useCallback(
    (nextSeconds = initialSeconds) => {
      stop();
      setSecondsLeft(nextSeconds);
    },
    [initialSeconds, stop]
  );

  useEffect(() => {
    if (!active) {
      stop();
      return undefined;
    }

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          stop();
          if (typeof onExpireRef.current === 'function') {
            onExpireRef.current();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => stop();
  }, [active, stop]);

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return {
    secondsLeft,
    formattedTime: `${minutes}:${seconds}`,
    isExpired: secondsLeft === 0,
    reset,
    stop,
  };
};

export default useCountdown;

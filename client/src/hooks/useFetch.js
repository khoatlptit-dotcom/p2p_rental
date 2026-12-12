import { useCallback, useEffect, useState } from 'react';

/**
 * Custom hook gọi dữ liệu bất đồng bộ kèm AbortController cleanup khi unmount hoặc đổi dependency.
 */
const useFetch = (fetcher, deps = [], options = { immediate: true }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(options.immediate));
  const [error, setError] = useState('');

  const execute = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const result = await fetcher(signal);
        if (!signal?.aborted) {
          setData(result);
        }
        return result;
      } catch (err) {
        if (err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
          setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu');
        }
        return null;
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps
  );

  useEffect(() => {
    if (!options.immediate) return undefined;
    const controller = new AbortController();
    execute(controller.signal);
    return () => controller.abort();
  }, [execute, options.immediate]);

  const refetch = useCallback(() => execute(), [execute]);

  return { data, loading, error, refetch, setData };
};

export default useFetch;

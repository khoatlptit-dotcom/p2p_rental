import ArcadeHeroStage from '../../components/ArcadeHeroStage';
import useFetch from '../../hooks/useFetch';
import api from '../../services/api';

const HomePage = () => {
  const { data } = useFetch(
    async (signal) => {
      const res = await api.get('/items', {
        params: { limit: 25, page: 1, sort: 'popular' },
        signal,
      });
      return res.data.data;
    },
    []
  );

  return <ArcadeHeroStage liveItems={data?.items || []} />;
};

export default HomePage;

import { Outlet, useLocation } from 'react-router-dom';
import Footer from './Footer';
import Header from './Header';
import Toast from './Toast';

const PublicLayout = () => {
  const { pathname } = useLocation();
  const isArcadeHome = pathname === '/';

  if (isArcadeHome) {
    return (
      <>
        <Toast />
        <main>
          <Outlet />
        </main>
      </>
    );
  }

  return (
    <div className="console-stage-canvas flex min-h-screen flex-col">
      <Header />
      <Toast />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default PublicLayout;

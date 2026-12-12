import { Outlet } from 'react-router-dom';
import Footer from './Footer';
import Header from './Header';
import Toast from './Toast';

const PublicLayout = () => (
  <div className="flex min-h-screen flex-col bg-stone-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <Header />
    <Toast />
    <main className="flex-1">
      <Outlet />
    </main>
    <Footer />
  </div>
);

export default PublicLayout;

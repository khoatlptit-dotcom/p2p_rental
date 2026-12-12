import { Outlet } from 'react-router-dom';
import Footer from './Footer';
import Header from './Header';
import Toast from './Toast';

const PublicLayout = () => (
  <div className="ambient-page-canvas relative flex min-h-screen flex-col text-slate-900 dark:text-slate-100">
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="ambient-grid-pattern absolute inset-0" />
      <div className="liquid-orb-primary absolute -left-24 -top-24 h-[30rem] w-[30rem] rounded-full bg-emerald-400/22 blur-3xl dark:bg-emerald-500/18" />
      <div className="liquid-orb-secondary absolute right-[-6rem] top-[18%] h-[28rem] w-[28rem] rounded-full bg-sky-300/22 blur-3xl dark:bg-sky-500/14" />
      <div className="liquid-orb-tertiary ambient-caustic-ribbon absolute bottom-[-10rem] left-[22%] h-[32rem] w-[42rem] rounded-full opacity-75 dark:opacity-65" />
      <div className="liquid-orb-primary absolute -bottom-24 right-[8%] h-[24rem] w-[24rem] rounded-full bg-amber-300/16 blur-3xl dark:bg-teal-500/14" />
    </div>

    <div className="relative z-10 flex min-h-screen flex-col">
      <Header />
      <Toast />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  </div>
);

export default PublicLayout;

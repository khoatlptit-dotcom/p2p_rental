import { BrowserRouter } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import OfflineIndicator from './components/OfflineIndicator';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import AppRoutes from './routes/AppRoutes';

const App = () => (
  <ErrorBoundary>
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <svg className="sr-only" width="0" height="0" aria-hidden="true">
            <defs>
              <symbol id="hexS" viewBox="0 0 100 112">
                <path
                  d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
                  fill="#ffffff"
                  stroke="var(--hexS)"
                  strokeWidth="8"
                  strokeLinejoin="round"
                />
              </symbol>
            </defs>
          </svg>
          <BrowserRouter>
            <AppRoutes />
            <OfflineIndicator />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;

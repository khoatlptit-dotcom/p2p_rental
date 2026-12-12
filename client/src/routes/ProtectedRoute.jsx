import { useContext } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import { AuthContext } from '../contexts/AuthContext';

/**
 * Bảo vệ các route yêu cầu đăng nhập hoặc phân quyền Admin.
 */
const ProtectedRoute = ({ requiredRole = null }) => {
  const { isAuthenticated, hydrating, user } = useContext(AuthContext);
  const location = useLocation();

  if (hydrating) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <LoadingSpinner label="Đang khôi phục phiên đăng nhập..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;

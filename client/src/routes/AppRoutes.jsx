import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from '../components/PublicLayout';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminItemsPage from '../pages/admin/AdminItemsPage';
import AdminLayout from '../pages/admin/AdminLayout';
import AdminReportsPage from '../pages/admin/AdminReportsPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import BookingCheckoutPage from '../pages/member/BookingCheckoutPage';
import ItemFormPage from '../pages/member/ItemFormPage';
import MyBookingsPage from '../pages/member/MyBookingsPage';
import MyItemsPage from '../pages/member/MyItemsPage';
import HomePage from '../pages/public/HomePage';
import ItemDetailPage from '../pages/public/ItemDetailPage';
import ItemListPage from '../pages/public/ItemListPage';
import NotFoundPage from '../pages/public/NotFoundPage';
import UserProfilePage from '../pages/public/UserProfilePage';
import ProtectedRoute from './ProtectedRoute';

const AppRoutes = () => (
  <Routes>
    <Route element={<PublicLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/items" element={<ItemListPage />} />
      <Route path="/items/:id" element={<ItemDetailPage />} />
      <Route path="/users/:id" element={<UserProfilePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/my-items" element={<MyItemsPage />} />
        <Route path="/my-items/new" element={<ItemFormPage />} />
        <Route path="/my-items/:id/edit" element={<ItemFormPage />} />
        <Route path="/bookings" element={<MyBookingsPage />} />
        <Route path="/bookings/checkout" element={<BookingCheckoutPage />} />
      </Route>

      <Route element={<ProtectedRoute requiredRole="admin" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="items" element={<AdminItemsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);

export default AppRoutes;

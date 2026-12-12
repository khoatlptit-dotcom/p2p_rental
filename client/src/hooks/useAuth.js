import { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';

/**
 * Custom hook truy cập nhanh trạng thái đăng nhập và các hàm xác thực.
 */
const useAuth = () => useContext(AuthContext);

export default useAuth;

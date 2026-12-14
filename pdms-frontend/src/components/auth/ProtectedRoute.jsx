import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRoles, redirectTo = '/customer/login', children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="app" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Loader2 className="animate-spin" size={32} color="#D4030B" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const roleHome =
      user.role === 'ADMIN' || user.role === 'OPERATIONS'
        ? '/admin'
        : user.role === 'PARTNER'
          ? '/partner'
          : '/customer';
    return <Navigate to={roleHome} replace />;
  }

  return children;
}

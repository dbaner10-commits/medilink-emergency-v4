import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import type { UserRole } from '../types/models';
import { useAuthStore } from '../store/useAuthStore';
import StorefrontLayout from './layouts/StorefrontLayout';
import PortalLayout from './layouts/PortalLayout';
import HomePage from '../features/home/HomePage';
import SearchPage from '../features/search/SearchPage';
import MedicineDetailPage from '../features/medicine/MedicineDetailPage';
import CheckoutPage from '../features/cart/CheckoutPage';
import OrdersPage from '../features/orders/OrdersPage';
import DeliveryPage from '../features/delivery/DeliveryPage';
import LoginPage from '../features/auth/LoginPage';
import RegisterPartnerPage from '../features/partner/RegisterPartnerPage';
import HospitalPortalPage from '../features/hospital/HospitalPortalPage';
import PharmacyPortalPage from '../features/pharmacy/PharmacyPortalPage';
import RiderPortalPage from '../features/rider/RiderPortalPage';
import AdminPortalPage from '../features/admin/AdminPortalPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function Protected({ roles, children }: { roles: UserRole[]; children: React.ReactNode }) {
  const { user, pendingRedirect, clearPendingRedirect } = useAuthStore();
  const loc = useLocation();
  const unauth = !user || !roles.includes(user.role);
  const switching = Boolean(pendingRedirect && pendingRedirect !== loc.pathname);

  useEffect(() => {
    if (pendingRedirect && pendingRedirect === loc.pathname) clearPendingRedirect();
    else if (unauth && !switching) toast.warning(`Sign in as ${roles[0]} to access ${loc.pathname}`);
  }, [pendingRedirect, loc.pathname, unauth, switching, clearPendingRedirect, roles]);

  if (switching && pendingRedirect) return <Navigate to={pendingRedirect} replace />;
  if (unauth) return <Navigate to={`/login?role=${roles[0]}&redirect=${encodeURIComponent(loc.pathname)}`} replace />;
  return <>{children}</>;
}

export default function AppRouter() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTop />
      <Routes>
        <Route element={<StorefrontLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/medicine/:id" element={<MedicineDetailPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/delivery/:orderId" element={<DeliveryPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register-partner" element={<RegisterPartnerPage />} />
        </Route>

        <Route path="/hospital/*" element={<Protected roles={['HOSPITAL', 'ADMIN']}><PortalLayout title="Hospital ER Portal" /></Protected>}>
          <Route index element={<HospitalPortalPage />} />
        </Route>
        <Route path="/pharmacy/*" element={<Protected roles={['PHARMACY', 'ADMIN']}><PortalLayout title="Pharmacy Owner Portal" /></Protected>}>
          <Route index element={<PharmacyPortalPage />} />
        </Route>
        <Route path="/rider/*" element={<Protected roles={['RIDER', 'ADMIN']}><PortalLayout title="Rider / Courier Portal" /></Protected>}>
          <Route index element={<RiderPortalPage />} />
        </Route>
        <Route path="/admin/*" element={<Protected roles={['ADMIN']}><PortalLayout title="System Admin Console" /></Protected>}>
          <Route index element={<AdminPortalPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

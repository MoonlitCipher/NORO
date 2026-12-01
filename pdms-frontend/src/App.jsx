import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import ParticleBackground from "./components/ParticleBackground";
import FloatingHelpWidget from "./components/FloatingHelpWidget";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { BookingProvider } from "./context/BookingContext";
import { CustomerProvider } from "./customer/CustomerContext";
import { getDashboardPathForRole, UNIFIED_LOGIN_PATH } from "./utils/noroHome";

// Landing
import Landing from "./pages/landing/Landing";
import ComingSoon from "./pages/landing/ComingSoon";
// Public Informational Pages
import {
  AboutPage,
  ServicesPage,
  HowItWorksPage,
  ContactPage,
  FaqPage,
  TermsPage,
  PrivacyPage,
} from "./pages/public/PublicPages";

// Customer Auth & Flow
import CustomerLogin from "./pages/auth/CustomerLogin";
import CustomerRegister from "./pages/auth/CustomerRegister";
import CustomerHome from "./pages/customer/CustomerHome";
import BookDelivery from "./pages/customer/BookDelivery";
import PackageDetails from "./pages/customer/PackageDetails";
import FareEstimate from "./pages/customer/FareEstimate";
import Payment from "./pages/customer/Payment";
import BookingConfirmation from "./pages/customer/BookingConfirmation";
import TrackDelivery from "./pages/customer/TrackDelivery";
import Orders from "./pages/customer/Orders";
import OrderDetails from "./pages/customer/OrderDetails";
import Profile from "./pages/customer/Profile";
import Notifications from "./pages/customer/Notifications";
import Addresses from "./pages/customer/Addresses";
import {
  SupportPage,
  ReviewPage,
  InvoicePage,
} from "./pages/customer/CustomerPages";

// Partner Portal
import PartnerLogin from "./pages/auth/PartnerLogin";
import PartnerRegister from "./pages/auth/PartnerRegister";
import PartnerHome from "./pages/partner/PartnerHome";
import DeliveryRequests from "./pages/partner/DeliveryRequests";
import ActiveDelivery from "./pages/partner/ActiveDelivery";
import Earnings from "./pages/partner/Earnings";
import DeliveryHistory from "./pages/partner/DeliveryHistory";
import KYC from "./pages/partner/KYC";

// Admin Operations
import AdminLogin from "./pages/auth/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminPartners from "./pages/admin/Partners";
import AdminOrders from "./pages/admin/Orders";
import AdminLiveTracking from "./pages/admin/LiveTracking";
import AdminPricing from "./pages/admin/Pricing";
import AdminSettlements from "./pages/admin/Settlements";
import AdminTickets from "./pages/admin/Tickets";

/* Prevent Partner, Admin, or Operations sessions from landing on Customer routes first */
function CustomerGuard({ children }) {
  const { user } = useAuth();
  if (user?.role && user.role !== "CUSTOMER") {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }
  return children;
}

/* Require an authenticated user whose role matches the portal; send logged-out users to unified Sign In */
function RoleGuard({ roles, children }) {
  const { user, loading } = useAuth();
  if (!user) {
    if (loading) return null;
    return <Navigate to={UNIFIED_LOGIN_PATH} replace />;
  }
  if (!roles.includes(user.role)) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }
  return children;
}

/* Bright particle backdrop on every page except the landing hero (which has its own video) */
function Backdrop() {
  const { pathname } = useLocation();
  const show = pathname !== "/";

  useEffect(() => {
    document.body.classList.toggle("has-particles", show);
    return () => document.body.classList.remove("has-particles");
  }, [show]);

  return show ? <ParticleBackground /> : null;
}

export default function App() {
  return (
    <AuthProvider>
      <BookingProvider>
        <CustomerProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <Backdrop />
            <FloatingHelpWidget />

            <Routes>
              {/* Landing & Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/coming-soon" element={<ComingSoon />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />

              {/* Unified Login & Customer Routes */}
              <Route path="/login" element={<CustomerLogin />} />
              <Route path="/customer/login" element={<CustomerLogin />} />
              <Route path="/customer/register" element={<CustomerRegister />} />
              <Route path="/customer" element={<CustomerGuard><CustomerHome /></CustomerGuard>} />
              <Route path="/customer/book" element={<CustomerGuard><BookDelivery /></CustomerGuard>} />
              <Route path="/customer/package" element={<CustomerGuard><PackageDetails /></CustomerGuard>} />
              <Route path="/customer/fare" element={<CustomerGuard><FareEstimate /></CustomerGuard>} />
              <Route path="/customer/payment" element={<CustomerGuard><Payment /></CustomerGuard>} />
              <Route path="/customer/confirmation" element={<CustomerGuard><BookingConfirmation /></CustomerGuard>} />
              <Route path="/customer/track" element={<TrackDelivery />} />
              <Route path="/customer/orders" element={<CustomerGuard><Orders /></CustomerGuard>} />
              <Route path="/customer/order/:id" element={<CustomerGuard><OrderDetails /></CustomerGuard>} />
              <Route path="/customer/profile" element={<CustomerGuard><Profile /></CustomerGuard>} />
              <Route path="/customer/notifications" element={<CustomerGuard><Notifications /></CustomerGuard>} />
              <Route path="/customer/addresses" element={<CustomerGuard><Addresses /></CustomerGuard>} />
              <Route path="/customer/support" element={<CustomerGuard><SupportPage /></CustomerGuard>} />
              <Route path="/customer/review/:id" element={<CustomerGuard><ReviewPage /></CustomerGuard>} />
              <Route path="/customer/invoice/:id" element={<CustomerGuard><InvoicePage /></CustomerGuard>} />

              {/* Partner Routes */}
              <Route path="/partner/login" element={<PartnerLogin />} />
              <Route path="/partner/register" element={<PartnerRegister />} />
              <Route path="/partner" element={<RoleGuard roles={["PARTNER"]}><PartnerHome /></RoleGuard>} />
              <Route path="/partner/requests" element={<RoleGuard roles={["PARTNER"]}><DeliveryRequests /></RoleGuard>} />
              <Route path="/partner/active" element={<RoleGuard roles={["PARTNER"]}><ActiveDelivery /></RoleGuard>} />
              <Route path="/partner/earnings" element={<RoleGuard roles={["PARTNER"]}><Earnings /></RoleGuard>} />
              <Route path="/partner/history" element={<RoleGuard roles={["PARTNER"]}><DeliveryHistory /></RoleGuard>} />
              <Route path="/partner/kyc" element={<RoleGuard roles={["PARTNER"]}><KYC /></RoleGuard>} />

              {/* Admin & Operations Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<RoleGuard roles={["ADMIN", "OPERATIONS"]}><AdminDashboard /></RoleGuard>} />
              <Route path="/admin/partners" element={<RoleGuard roles={["ADMIN", "OPERATIONS"]}><AdminPartners /></RoleGuard>} />
              <Route path="/admin/orders" element={<RoleGuard roles={["ADMIN", "OPERATIONS"]}><AdminOrders /></RoleGuard>} />
              <Route path="/admin/tracking" element={<RoleGuard roles={["ADMIN", "OPERATIONS"]}><AdminLiveTracking /></RoleGuard>} />
              <Route path="/admin/pricing" element={<RoleGuard roles={["ADMIN", "OPERATIONS"]}><AdminPricing /></RoleGuard>} />
              <Route path="/admin/settlements" element={<RoleGuard roles={["ADMIN", "OPERATIONS"]}><AdminSettlements /></RoleGuard>} />
              <Route path="/admin/tickets" element={<RoleGuard roles={["ADMIN", "OPERATIONS"]}><AdminTickets /></RoleGuard>} />
            </Routes>
          </BrowserRouter>
        </CustomerProvider>
      </BookingProvider>
    </AuthProvider>
  );
}

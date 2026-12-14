import { Suspense, lazy, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { Loader2 } from "lucide-react";
import ParticleBackground from "./components/ParticleBackground";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { BookingProvider } from "./context/BookingContext";

// Landing & Public pages (lightweight eager imports)
import Landing from "./pages/landing/Landing";
import ComingSoon from "./pages/landing/ComingSoon";
import {
  AboutPage,
  ServicesPage,
  HowItWorksPage,
  ContactPage,
  FaqPage,
  TermsPage,
  PrivacyPage,
} from "./pages/public/PublicPages";

// Route-split portal modules
const CustomerLogin = lazy(() => import("./pages/auth/CustomerLogin"));
const CustomerRegister = lazy(() => import("./pages/auth/CustomerRegister"));
const PartnerLogin = lazy(() => import("./pages/auth/PartnerLogin"));
const PartnerRegister = lazy(() => import("./pages/auth/PartnerRegister"));
const AdminLogin = lazy(() => import("./pages/auth/AdminLogin"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));

const CustomerHome = lazy(() => import("./pages/customer/CustomerHome"));
const BookDelivery = lazy(() => import("./pages/customer/BookDelivery"));
const PackageDetails = lazy(() => import("./pages/customer/PackageDetails"));
const FareEstimate = lazy(() => import("./pages/customer/FareEstimate"));
const Payment = lazy(() => import("./pages/customer/Payment"));
const BookingConfirmation = lazy(() => import("./pages/customer/BookingConfirmation"));
const TrackDelivery = lazy(() => import("./pages/customer/TrackDelivery"));
const Orders = lazy(() => import("./pages/customer/Orders"));
const OrderDetails = lazy(() => import("./pages/customer/OrderDetails"));
const Profile = lazy(() => import("./pages/customer/Profile"));
const Notifications = lazy(() => import("./pages/customer/Notifications"));
const Addresses = lazy(() => import("./pages/customer/Addresses"));
const Support = lazy(() => import("./pages/customer/Support"));
const Review = lazy(() => import("./pages/customer/Review"));
const Invoice = lazy(() => import("./pages/customer/Invoice"));

const PartnerHome = lazy(() => import("./pages/partner/PartnerHome"));
const DeliveryRequests = lazy(() => import("./pages/partner/DeliveryRequests"));
const ActiveDelivery = lazy(() => import("./pages/partner/ActiveDelivery"));
const Earnings = lazy(() => import("./pages/partner/Earnings"));
const DeliveryHistory = lazy(() => import("./pages/partner/DeliveryHistory"));
const KYC = lazy(() => import("./pages/partner/KYC"));
const PartnerProfile = lazy(() => import("./pages/partner/PartnerProfile"));
const PartnerNotifications = lazy(() => import("./pages/partner/Notifications"));

const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminPartners = lazy(() => import("./pages/admin/Partners"));
const AdminOrders = lazy(() => import("./pages/admin/Orders"));
const AdminLiveTracking = lazy(() => import("./pages/admin/LiveTracking"));
const AdminPricing = lazy(() => import("./pages/admin/Pricing"));
const AdminSettlements = lazy(() => import("./pages/admin/Settlements"));
const AdminCustomers = lazy(() => import("./pages/admin/Customers"));
const AdminPayments = lazy(() => import("./pages/admin/Payments"));
const AdminSupportTickets = lazy(() => import("./pages/admin/SupportTickets"));
const AdminReports = lazy(() => import("./pages/admin/Reports"));

function RouteFallback() {
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
      <Loader2 className="animate-spin" size={32} color="#D4030B" />
    </div>
  );
}

/* Bright particle backdrop on every page except hero video pages */
function Backdrop() {
  const { pathname } = useLocation();
  const show = pathname !== "/" && pathname !== "/coming-soon";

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
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Backdrop />

          <Suspense fallback={<RouteFallback />}>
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

              {/* Public Auth & Order Tracking */}
              <Route path="/customer/login" element={<CustomerLogin />} />
              <Route path="/customer/register" element={<CustomerRegister />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/customer/track" element={<TrackDelivery />} />
              <Route path="/partner/login" element={<PartnerLogin />} />
              <Route path="/partner/register" element={<PartnerRegister />} />
              <Route path="/admin/login" element={<AdminLogin />} />

              {/* Customer Protected Routes */}
              <Route path="/customer" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><CustomerHome /></ProtectedRoute>} />
              <Route path="/customer/book" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><BookDelivery /></ProtectedRoute>} />
              <Route path="/customer/package" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><PackageDetails /></ProtectedRoute>} />
              <Route path="/customer/fare" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><FareEstimate /></ProtectedRoute>} />
              <Route path="/customer/payment" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Payment /></ProtectedRoute>} />
              <Route path="/customer/confirmation" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><BookingConfirmation /></ProtectedRoute>} />
              <Route path="/customer/orders" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Orders /></ProtectedRoute>} />
              <Route path="/customer/order/:id" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><OrderDetails /></ProtectedRoute>} />
              <Route path="/customer/profile" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Profile /></ProtectedRoute>} />
              <Route path="/customer/notifications" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Notifications /></ProtectedRoute>} />
              <Route path="/customer/addresses" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Addresses /></ProtectedRoute>} />
              <Route path="/customer/support" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Support /></ProtectedRoute>} />
              <Route path="/customer/review/:id" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Review /></ProtectedRoute>} />
              <Route path="/customer/invoice/:id" element={<ProtectedRoute allowedRoles={["CUSTOMER"]} redirectTo="/customer/login"><Invoice /></ProtectedRoute>} />

              {/* Partner Protected Routes */}
              <Route path="/partner" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><PartnerHome /></ProtectedRoute>} />
              <Route path="/partner/requests" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><DeliveryRequests /></ProtectedRoute>} />
              <Route path="/partner/active" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><ActiveDelivery /></ProtectedRoute>} />
              <Route path="/partner/earnings" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><Earnings /></ProtectedRoute>} />
              <Route path="/partner/history" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><DeliveryHistory /></ProtectedRoute>} />
              <Route path="/partner/kyc" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><KYC /></ProtectedRoute>} />
              <Route path="/partner/profile" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><PartnerProfile /></ProtectedRoute>} />
              <Route path="/partner/notifications" element={<ProtectedRoute allowedRoles={["PARTNER"]} redirectTo="/partner/login"><PartnerNotifications /></ProtectedRoute>} />

              {/* Admin Protected Routes */}
              <Route path="/admin" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminDashboard /></ProtectedRoute>} />
              <Route path="/admin/partners" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminPartners /></ProtectedRoute>} />
              <Route path="/admin/orders" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminOrders /></ProtectedRoute>} />
              <Route path="/admin/tracking" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminLiveTracking /></ProtectedRoute>} />
              <Route path="/admin/pricing" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminPricing /></ProtectedRoute>} />
              <Route path="/admin/settlements" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminSettlements /></ProtectedRoute>} />
              <Route path="/admin/customers" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminCustomers /></ProtectedRoute>} />
              <Route path="/admin/payments" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminPayments /></ProtectedRoute>} />
              <Route path="/admin/support" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminSupportTickets /></ProtectedRoute>} />
              <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={["ADMIN", "OPERATIONS"]} redirectTo="/admin/login"><AdminReports /></ProtectedRoute>} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </BookingProvider>
    </AuthProvider>
  );
}

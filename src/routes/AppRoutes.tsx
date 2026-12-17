import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { RequireApprovedPartner, RequireAuth, RequireRole } from './guards';
import { PageSkeleton } from '@/components/ui/PageSkeleton';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const L = (f: () => Promise<{ default: ComponentType<any> }>): LazyExoticComponent<ComponentType<any>> => lazy(f);

/* ---------- Public ---------- */
const HomePage = L(() => import('@/features/home/HomePage'));
const AboutPage = L(() => import('@/features/destinations/AboutPage'));
const ExplorePage = L(() => import('@/features/destinations/ExplorePage'));
const DestinationsPage = L(() => import('@/features/destinations/DestinationsPage'));
const DestinationDetailPage = L(() => import('@/features/destinations/DestinationDetailPage'));
const MapPage = L(() => import('@/features/destinations/MapPage'));
const StaysPage = L(() => import('@/features/accommodation/StaysPage'));
const StayDetailPage = L(() => import('@/features/accommodation/StayDetailPage'));
const RestaurantsPage = L(() => import('@/features/restaurants/RestaurantsPage'));
const RestaurantDetailPage = L(() => import('@/features/restaurants/RestaurantDetailPage'));
const ToursPage = L(() => import('@/features/tours/ToursPage'));
const TourDetailPage = L(() => import('@/features/tours/TourDetailPage'));
const TripPlannerPage = L(() => import('@/features/trip-planner/TripPlannerPage'));
const BlogPage = L(() => import('@/features/blog/BlogPage'));
const BlogDetailPage = L(() => import('@/features/blog/BlogDetailPage'));
const ContactPage = L(() => import('@/features/home/ContactPage'));
const FaqPage = L(() => import('@/features/home/FaqPage'));
const CreditsPage = L(() => import('@/features/home/CreditsPage'));
const LoginPage = L(() => import('@/features/auth/LoginPage'));
const RegisterPage = L(() => import('@/features/auth/RegisterPage'));
const FavoritesPage = L(() => import('@/features/customer/FavoritesPage'));
const CartPage = L(() => import('@/features/booking/CartPage'));
const CheckoutPage = L(() => import('@/features/booking/CheckoutPage'));
const BookingSuccessPage = L(() => import('@/features/booking/BookingSuccessPage'));
const BookingLookupPage = L(() => import('@/features/booking/BookingLookupPage'));
const AccountPage = L(() => import('@/features/customer/AccountPage'));
const AccountBookingsPage = L(() => import('@/features/customer/AccountBookingsPage'));
const AccountBookingDetailPage = L(() => import('@/features/customer/AccountBookingDetailPage'));
const NotFoundPage = L(() => import('@/features/home/NotFoundPage'));

/* ---------- Partner ---------- */
const PartnerDashboard = L(() => import('@/features/partner/pages/PartnerDashboard'));
const PartnerProperties = L(() => import('@/features/partner/pages/PartnerProperties'));
const PartnerRooms = L(() => import('@/features/partner/pages/PartnerRooms'));
const PartnerCalendar = L(() => import('@/features/partner/pages/PartnerCalendar'));
const PartnerRates = L(() => import('@/features/partner/pages/PartnerRates'));
const PartnerBookings = L(() => import('@/features/partner/pages/PartnerBookings'));
const PartnerRestaurants = L(() => import('@/features/partner/pages/PartnerRestaurants'));
const PartnerTours = L(() => import('@/features/partner/pages/PartnerTours'));
const PartnerPromotions = L(() => import('@/features/partner/pages/PartnerPromotions'));
const PartnerReviews = L(() => import('@/features/partner/pages/PartnerReviews'));
const PartnerRevenue = L(() => import('@/features/partner/pages/PartnerRevenue'));
const PartnerSettlements = L(() => import('@/features/partner/pages/PartnerSettlements'));
const PartnerSettings = L(() => import('@/features/partner/pages/PartnerSettings'));

/* ---------- Admin ---------- */
const AdminDashboard = L(() => import('@/features/admin/pages/AdminDashboard'));
const AdminUsers = L(() => import('@/features/admin/pages/AdminUsers'));
const AdminPartners = L(() => import('@/features/admin/pages/AdminPartners'));
const AdminProperties = L(() => import('@/features/admin/pages/AdminProperties'));
const AdminServices = L(() => import('@/features/admin/pages/AdminServices'));
const AdminBookings = L(() => import('@/features/admin/pages/AdminBookings'));
const AdminPayments = L(() => import('@/features/admin/pages/AdminPayments'));
const AdminCommissions = L(() => import('@/features/admin/pages/AdminCommissions'));
const AdminSettlements = L(() => import('@/features/admin/pages/AdminSettlements'));
const AdminReviews = L(() => import('@/features/admin/pages/AdminReviews'));
const AdminCms = L(() => import('@/features/admin/pages/AdminCms'));
const AdminReports = L(() => import('@/features/admin/pages/AdminReports'));
const AdminAuditLogs = L(() => import('@/features/admin/pages/AdminAuditLogs'));
const AdminSettings = L(() => import('@/features/admin/pages/AdminSettings'));

const S = ({ C }: { C: LazyExoticComponent<ComponentType> }) => (
  <Suspense fallback={<PageSkeleton />}>
    <C />
  </Suspense>
);

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<S C={HomePage} />} />
        <Route path="about" element={<S C={AboutPage} />} />
        <Route path="explore" element={<S C={ExplorePage} />} />
        <Route path="destinations" element={<S C={DestinationsPage} />} />
        <Route path="destinations/:slug" element={<S C={DestinationDetailPage} />} />
        <Route path="stays" element={<S C={StaysPage} />} />
        <Route path="stays/:slug" element={<S C={StayDetailPage} />} />
        <Route path="restaurants" element={<S C={RestaurantsPage} />} />
        <Route path="restaurants/:slug" element={<S C={RestaurantDetailPage} />} />
        <Route path="experiences" element={<S C={ToursPage} />} />
        <Route path="experiences/:slug" element={<S C={TourDetailPage} />} />
        <Route path="tours" element={<S C={ToursPage} />} />
        <Route path="tours/:slug" element={<S C={TourDetailPage} />} />
        <Route path="map" element={<S C={MapPage} />} />
        <Route path="trip-planner" element={<S C={TripPlannerPage} />} />
        <Route path="blog" element={<S C={BlogPage} />} />
        <Route path="blog/:slug" element={<S C={BlogDetailPage} />} />
        <Route path="contact" element={<S C={ContactPage} />} />
        <Route path="faq" element={<S C={FaqPage} />} />
        <Route path="credits" element={<S C={CreditsPage} />} />
        <Route path="login" element={<S C={LoginPage} />} />
        <Route path="register" element={<S C={RegisterPage} />} />
        <Route path="cart" element={<S C={CartPage} />} />
        <Route path="checkout" element={<S C={CheckoutPage} />} />
        <Route path="booking/success" element={<S C={BookingSuccessPage} />} />
        <Route path="booking/lookup" element={<S C={BookingLookupPage} />} />
        <Route path="favorites" element={<RequireAuth><S C={FavoritesPage} /></RequireAuth>} />
        <Route path="account" element={<RequireAuth><S C={AccountPage} /></RequireAuth>} />
        <Route path="account/bookings" element={<RequireAuth><S C={AccountBookingsPage} /></RequireAuth>} />
        <Route path="account/bookings/:id" element={<RequireAuth><S C={AccountBookingDetailPage} /></RequireAuth>} />
        <Route path="*" element={<S C={NotFoundPage} />} />
      </Route>

      <Route
        path="partner"
        element={
          <RequireRole roles={['partner', 'admin']}>
            <DashboardLayout area="partner" />
          </RequireRole>
        }
      >
        <Route index element={<RequireApprovedPartner><S C={PartnerDashboard} /></RequireApprovedPartner>} />
        <Route path="properties" element={<RequireApprovedPartner><S C={PartnerProperties} /></RequireApprovedPartner>} />
        <Route path="rooms" element={<RequireApprovedPartner><S C={PartnerRooms} /></RequireApprovedPartner>} />
        <Route path="calendar" element={<RequireApprovedPartner><S C={PartnerCalendar} /></RequireApprovedPartner>} />
        <Route path="rates" element={<RequireApprovedPartner><S C={PartnerRates} /></RequireApprovedPartner>} />
        <Route path="bookings" element={<RequireApprovedPartner><S C={PartnerBookings} /></RequireApprovedPartner>} />
        <Route path="restaurants" element={<RequireApprovedPartner><S C={PartnerRestaurants} /></RequireApprovedPartner>} />
        <Route path="tours" element={<RequireApprovedPartner><S C={PartnerTours} /></RequireApprovedPartner>} />
        <Route path="promotions" element={<RequireApprovedPartner><S C={PartnerPromotions} /></RequireApprovedPartner>} />
        <Route path="reviews" element={<RequireApprovedPartner><S C={PartnerReviews} /></RequireApprovedPartner>} />
        <Route path="revenue" element={<RequireApprovedPartner><S C={PartnerRevenue} /></RequireApprovedPartner>} />
        <Route path="settlements" element={<RequireApprovedPartner><S C={PartnerSettlements} /></RequireApprovedPartner>} />
        <Route path="settings" element={<S C={PartnerSettings} />} />
      </Route>

      <Route
        path="admin"
        element={
          <RequireRole roles={['admin', 'staff']}>
            <DashboardLayout area="admin" />
          </RequireRole>
        }
      >
        <Route index element={<S C={AdminDashboard} />} />
        <Route path="users" element={<S C={AdminUsers} />} />
        <Route path="partners" element={<S C={AdminPartners} />} />
        <Route path="properties" element={<S C={AdminProperties} />} />
        <Route path="services" element={<S C={AdminServices} />} />
        <Route path="bookings" element={<S C={AdminBookings} />} />
        <Route path="payments" element={<S C={AdminPayments} />} />
        <Route path="commissions" element={<S C={AdminCommissions} />} />
        <Route path="settlements" element={<S C={AdminSettlements} />} />
        <Route path="reviews" element={<S C={AdminReviews} />} />
        <Route path="cms" element={<S C={AdminCms} />} />
        <Route path="reports" element={<S C={AdminReports} />} />
        <Route path="audit-logs" element={<S C={AdminAuditLogs} />} />
        <Route path="settings" element={<S C={AdminSettings} />} />
      </Route>
    </Routes>
  );
}

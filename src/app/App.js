import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useParams } from 'react-router-dom';
import { DialogProvider } from '../shared/context/DialogContext';
import { FeaturesProvider, useFeatures } from '../shared/context/FeaturesContext';
import FeatureRoute from '../shared/components/FeatureRoute';
import { AuthProvider } from '../shared/context/AuthContext';
import { AccountProvider } from '../shared/context/AccountContext';
import { AppConfigProvider } from '../shared/context/AppConfigContext';
import { UnreadProvider } from '../shared/context/UnreadContext';
import RequireAccount from '../shared/components/RequireAccount';
import RequireAuth from '../shared/components/RequireAuth';
import { ThemeProvider } from '../shared/context/ThemeContext';
import Navbar from '../shared/components/Navbar';
import CartDrawer from '../shared/components/CartDrawer';
import { CartProvider } from '../shared/context/CartContext';
import Footer from '../shared/components/Footer';
import LocalGuideChat from '../modules/guide-chat/LocalGuideChat';
import ScrollToTop from '../shared/components/ScrollToTop';
import TrafficTracker from '../shared/components/TrafficTracker';
import { Home, About, Contact, Privacy, Terms, NotFound } from '../modules/home';
import { Guides, GuideProfileViewer, GuideDashboardPage } from '../modules/guides';
import { Tours, GuideTours, CreateTour, TourDetail, Destination, Wishlist } from '../modules/tours';
import { Shop } from '../modules/shop';
import { UserProfile } from '../modules/profile';
import { Login, Register, OAuthCallback } from '../modules/auth';
import { AdminDashboard, AdminEditGuide, AdminReviewGuide, AdminEditProduct, AdminNewsEdit, AdminGuides, AdminUsers, AdminBookings } from '../modules/admin';
import { Articles, NewsPostDetail } from '../modules/news';
import { SitemapGenerator } from '../modules/seo';
import { Messages } from '../modules/messages';
import {
  ActivitiesList,
  ActivityCategory,
  ActivityDetail,
  RestaurantDetail,
  RestaurantsList,
  ThingsInDestination,
  ThingsToDoHub
} from '../modules/thingstodo';
import { EventPage, EventsCalendarPage, EventsPage } from '../modules/events';
import './App.css';

function LegacyEventRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/events/${slug}`} replace />;
}

const GuideDashboardV2 = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideDashboardV2 })));
const GuideBookings = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideBookings })));
const GuideBookingDetail = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideBookingDetail })));
const GuideCalendar = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideCalendar })));
const GuideEarnings = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideEarnings })));
const GuideReviews = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideReviews })));
const GuideVerification = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideVerification })));
const GuideInvitations = lazy(() => import('../modules/guides/pages/GuideDeskPages').then((module) => ({ default: module.GuideInvitations })));
const AgencyPublicPage = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyPublicPage })));
const InviteConsent = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.InviteConsent })));
const AgencyNewWizard = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyNewWizard })));
const AgencyOverview = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyOverview })));
const AgencyTeam = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyTeam })));
const AgencyBookingsPage = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyBookings })));
const AgencyCalendarPage = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyCalendar })));
const AgencyToursPage = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyTours })));
const AgencyInbox = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyInbox })));
const AgencyEarningsPage = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyEarnings })));
const AgencyPayouts = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencyPayouts })));
const AgencySettings = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgencySettings })));
const AgenciesDirectory = lazy(() => import('../modules/agencies/pages/AgencyPages').then((module) => ({ default: module.AgenciesDirectory })));
const AdminAgencies = lazy(() => import('../modules/admin/pages/AdminAgencies'));
const AdminTraffic = lazy(() => import('../modules/admin/pages/AdminTraffic'));
const AdminSiteSettings = lazy(() => import('../modules/admin/pages/AdminSiteSettings'));
const AdminThingsToDo = lazy(() => import('../modules/admin/pages/AdminThingsToDo'));
const AdminThingEdit = lazy(() => import('../modules/admin/pages/AdminThingEdit'));
const AdminEnquiries = lazy(() => import('../modules/admin/pages/AdminEnquiries'));
const AdminReports = lazy(() => import('../modules/admin/pages/AdminReports'));
const AdminContact = lazy(() => import('../modules/admin/pages/AdminContact'));
const EnquiryForm = lazy(() => import('../modules/bookings/pages/EnquiryForm'));
const TripsPage = lazy(() => import('../modules/bookings/pages/TripsPage'));
const TripDetail = lazy(() => import('../modules/bookings/pages/TripDetail'));
const HowEnquiriesWork = lazy(() => import('../modules/bookings/pages/HowEnquiriesWork'));
const Checkout = lazy(() => import('../modules/tours/pages/Checkout'));

const when = (needs, element, fallback) => <FeatureRoute needs={needs} fallback={fallback}>{element}</FeatureRoute>;
const thing = (element) => when(['thingsToDo'], element);

const GuideHome = () => {
  const features = useFeatures();
  if (!features.guideDashboardV2) return <GuideDashboardPage />;
  return <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideDashboardV2 /></RequireAccount></Suspense>;
};

function AppShell({ children }) {
  const { pathname } = useLocation();
  const admin = pathname.startsWith('/admin');
  return (
    <div className={`App min-h-screen flex flex-col ${admin ? 'bg-sand' : ''}`}>
      <Navbar />
      <main className="min-w-0 flex-grow">{children}</main>
      {!admin && <Footer />}
      <CartDrawer />
      <LocalGuideChat />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <FeaturesProvider>
      <AuthProvider>
        <AppConfigProvider>
        <UnreadProvider>
        <AccountProvider>
        <Router>
        <DialogProvider>
        <CartProvider>
        <ScrollToTop />
        <TrafficTracker />
        <AppShell>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/guides" element={<Guides />} />
              <Route path="/tours" element={when(['tours'], <Tours />)} />
              <Route path="/shop" element={when(['shop'], <Shop />)} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/profile" element={<UserProfile />} />
              <Route path="/guide-profile" element={<UserProfile />} />
              <Route path="/guide/dashboard" element={<GuideHome />} />
              {/* People keep access to bookings they already have, whatever the Bookings switch says. */}
              <Route path="/guide/bookings" element={<Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideBookings /></RequireAccount></Suspense>} />
              <Route path="/guide/bookings/:id" element={<Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideBookingDetail /></RequireAccount></Suspense>} />
              <Route path="/guide/calendar" element={<Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideCalendar /></RequireAccount></Suspense>} />
              <Route path="/guide/earnings" element={<Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideEarnings /></RequireAccount></Suspense>} />
              <Route path="/guide/reviews" element={when(['reviews'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideReviews /></RequireAccount></Suspense>, '/guide/dashboard')} />
              <Route path="/guide/verification" element={<Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideVerification /></RequireAccount></Suspense>} />
              <Route path="/guide/invitations" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><GuideInvitations /></RequireAccount></Suspense>, '/guide/dashboard')} />
              <Route path="/guide/messages" element={when(['messages'], <RequireAuth><Messages /></RequireAuth>, '/guide/dashboard')} />
              <Route path="/invite/:token" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><InviteConsent /></Suspense>)} />
              <Route path="/agency/new" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><AgencyNewWizard /></RequireAccount></Suspense>)} />
              <Route path="/agency" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.view"><AgencyOverview /></RequireAccount></Suspense>)} />
              <Route path="/agency/team" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.view"><AgencyTeam /></RequireAccount></Suspense>)} />
              <Route path="/agency/bookings" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.bookings"><AgencyBookingsPage /></RequireAccount></Suspense>)} />
              <Route path="/agency/calendar" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.calendar"><AgencyCalendarPage /></RequireAccount></Suspense>)} />
              <Route path="/agency/tours" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.tours"><AgencyToursPage /></RequireAccount></Suspense>)} />
              <Route path="/agency/inbox" element={when(['agencies'], when(['messages'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.inbox"><AgencyInbox /></RequireAccount></Suspense>, '/agency'))} />
              <Route path="/agency/earnings" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.earnings"><AgencyEarningsPage /></RequireAccount></Suspense>)} />
              <Route path="/agency/payouts" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount><AgencyPayouts /></RequireAccount></Suspense>)} />
              <Route path="/agency/settings" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAccount permission="agency.view"><AgencySettings /></RequireAccount></Suspense>)} />
              <Route path="/agencies" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><AgenciesDirectory /></Suspense>)} />
              <Route path="/agencies/:slug" element={when(['agencies'], <Suspense fallback={<p className="p-8">Loading…</p>}><AgencyPublicPage /></Suspense>)} />
              <Route path="/guide/tours" element={when(['tours'], <GuideTours />)} />
              <Route path="/guide-tours" element={when(['tours'], <GuideTours />)} />
              <Route path="/create-tour" element={when(['tours'], <CreateTour />)} />
              <Route path="/edit-tour/:id" element={when(['tours'], <CreateTour />)} />
              <Route path="/tour/:id/enquiry" element={when(['enquiries'], <Suspense fallback={<p className="p-8">Loading…</p>}><RequireAuth><EnquiryForm /></RequireAuth></Suspense>, '/tours')} />
              <Route path="/tour/:id" element={when(['tours'], <TourDetail />)} />
              <Route path="/destinations/:slug" element={when(['tours'], <Destination />)} />
              <Route path="/wishlist" element={when(['tours'], <Wishlist />)} />
              <Route path="/checkout/:bookingId" element={when(['payments'], <Suspense fallback={<p className="p-8">Loading…</p>}><Checkout /></Suspense>, '/trips')} />
              <Route path="/guide/:id" element={<GuideProfileViewer />} />
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/guides" element={<AdminGuides />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/bookings" element={<AdminBookings />} />
              <Route path="/admin/traffic" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminTraffic /></Suspense>} />
              <Route path="/admin/settings" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminSiteSettings /></Suspense>} />
              <Route path="/admin/agencies" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminAgencies /></Suspense>} />
              <Route path="/admin/verification" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminAgencies /></Suspense>} />
              <Route path="/admin/guide/:id" element={<AdminReviewGuide />} />
              <Route path="/admin/guide/:id/edit" element={<AdminEditGuide />} />
              <Route path="/admin/product/new" element={<AdminEditProduct />} />
              <Route path="/admin/product/:id/edit" element={<AdminEditProduct />} />
              <Route path="/admin/news/new" element={<AdminNewsEdit />} />
              <Route path="/admin/news/:id/edit" element={<AdminNewsEdit />} />
              <Route path="/articles" element={when(['articles'], <Articles />)} />
              <Route path="/articles/:id" element={when(['articles'], <NewsPostDetail />)} />
              <Route path="/news" element={<Navigate to="/articles" replace />} />
              <Route path="/news/:id" element={when(['articles'], <NewsPostDetail />)} />
              <Route path="/things-to-do" element={thing(<ThingsToDoHub />)} />
              <Route path="/things-to-do/activities" element={thing(<ActivitiesList />)} />
              <Route path="/things-to-do/activities/category/:category" element={thing(<ActivityCategory />)} />
              <Route path="/things-to-do/activities/:slug" element={thing(<ActivityDetail />)} />
              <Route path="/events/calendar" element={when(['events'], <EventsCalendarPage />)} />
              <Route path="/events" element={when(['events'], <EventsPage />)} />
              <Route path="/events/:slug/plan" element={when(['events'], <EventPage />)} />
              <Route path="/events/:slug" element={when(['events'], <EventPage />)} />
              <Route path="/things-to-do/events" element={<Navigate to="/events" replace />} />
              <Route path="/things-to-do/events/:slug" element={<LegacyEventRedirect />} />
              <Route path="/things-to-do/restaurants" element={thing(<RestaurantsList />)} />
              <Route path="/things-to-do/restaurants/:slug" element={thing(<RestaurantDetail />)} />
              <Route path="/things-to-do/in/:destinationSlug" element={thing(<ThingsInDestination />)} />
              <Route path="/admin/things-to-do" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminThingsToDo /></Suspense>} />
              <Route path="/admin/things-to-do/:type/new" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminThingEdit /></Suspense>} />
              <Route path="/admin/things-to-do/:type/:id/edit" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminThingEdit /></Suspense>} />
              <Route path="/messages/new" element={when(['messages'], <RequireAuth><Messages /></RequireAuth>)} />
              <Route path="/messages/t/:threadId" element={when(['messages'], <RequireAuth><Messages /></RequireAuth>)} />
              <Route path="/messages" element={when(['messages'], <RequireAuth><Messages /></RequireAuth>)} />
              <Route path="/trips/:reference" element={<RequireAuth><Suspense fallback={<p className="p-8">Loading…</p>}><TripDetail /></Suspense></RequireAuth>} />
              <Route path="/trips" element={<RequireAuth><Suspense fallback={<p className="p-8">Loading…</p>}><TripsPage /></Suspense></RequireAuth>} />
              <Route path="/how-enquiries-work" element={when(['enquiries'], <Suspense fallback={<p className="p-8">Loading…</p>}><HowEnquiriesWork /></Suspense>)} />
              <Route path="/admin/enquiries" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminEnquiries /></Suspense>} />
              <Route path="/admin/reports" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminReports /></Suspense>} />
              <Route path="/admin/contact" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminContact /></Suspense>} />
              <Route path="/sitemap-generator" element={<SitemapGenerator />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/auth/callback" element={<OAuthCallback />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
        </AppShell>
        </CartProvider>
        </DialogProvider>
        </Router>
        </AccountProvider>
        </UnreadProvider>
        </AppConfigProvider>
      </AuthProvider>
      </FeaturesProvider>
    </ThemeProvider>
  );
}

export default App;
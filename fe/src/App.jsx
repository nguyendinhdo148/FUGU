import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Home } from "./pages/Home";
import { NotFound } from "./pages/NotFound";
import { AuthProvider } from "./context/AuthContext";
import { RequireLogin } from "./component/RequireLogin";
import { RequirePermission } from "./pages/admin/RequirePermission";
import { Spinner } from "./component/admin/ui";
import { VerifyEmailToast } from "./component/VerifyEmailNotice";
import { useLang } from "./lib/i18n";

// Account, booking and admin pages are code-split so the landing page stays light.
const AuthRedirect = lazy(() => import("./pages/auth/AuthRedirect"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const Booking = lazy(() => import("./pages/Booking"));
const Blog = lazy(() => import("./pages/Blog"));
const MenuPage = lazy(() => import("./pages/MenuPage"));
const PrivateEvents = lazy(() => import("./pages/PrivateEvents"));
const ChatWidget = lazy(() => import("./component/ChatWidget").then((m) => ({ default: m.ChatWidget })));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const MyBookings = lazy(() => import("./pages/MyBookings"));
const AboutUs = lazy(() => import("./pages/AboutUs"));
const Settings = lazy(() => import("./pages/Settings"));

const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const BookingsAdmin = lazy(() => import("./pages/admin/BookingsAdmin"));
const MediaManager = lazy(() => import("./pages/admin/MediaManager"));
const TablesAdmin = lazy(() => import("./pages/admin/TablesAdmin"));
const DishesAdmin = lazy(() => import("./pages/admin/DishesAdmin"));
const ContentPage = lazy(() => import("./pages/admin/ContentPage"));
const AboutAdmin = lazy(() => import("./pages/admin/AboutAdmin"));
const UsersPage = lazy(() => import("./pages/admin/UsersPage"));
const PermissionsPage = lazy(() => import("./pages/admin/PermissionsPage"));
const AccountPage = lazy(() => import("./pages/admin/AccountPage"));
const PostsAdmin = lazy(() => import("./pages/admin/PostsAdmin"));
const PostEditor = lazy(() => import("./pages/admin/PostEditor"));

const guard = (permission, element) => <RequirePermission permission={permission}>{element}</RequirePermission>;

function App() {
  useLang(); // switching language re-renders the whole tree
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<Spinner className="min-h-screen" />}>
          <Routes>
            {/* Trang chính */}
            <Route path="/" element={<Home />} />
            <Route path="/about-us" element={<AboutUs />} />
            <Route path="/our-story" element={<Navigate to="/about-us" replace />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/private-events" element={<PrivateEvents />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />

            {/* Tài khoản khách hàng */}
            <Route path="/login" element={<AuthRedirect mode="login" />} />
            <Route path="/register" element={<AuthRedirect mode="register" />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/booking" element={<RequireLogin><Booking /></RequireLogin>} />
            <Route path="/my-bookings" element={<RequireLogin><MyBookings /></RequireLogin>} />
            <Route path="/settings" element={<RequireLogin><Settings /></RequireLogin>} />

            {/* Quản trị (admin, staff) */}
            <Route path="/admin/login" element={<Navigate to="/login" replace />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="bookings" element={guard("bookings:view", <BookingsAdmin />)} />
              <Route path="media" element={guard("media:manage", <MediaManager key="media" />)} />
              <Route path="moments" element={guard("media:manage", <MediaManager key="moments" only="moments" />)} />
              <Route path="tables" element={guard("media:manage", <TablesAdmin />)} />
              <Route path="dishes" element={guard("content:manage", <DishesAdmin />)} />
              <Route path="content" element={guard("content:manage", <ContentPage />)} />
              <Route path="about" element={guard("content:manage", <AboutAdmin />)} />
              <Route path="posts" element={guard("blog:write", <PostsAdmin />)} />
              <Route path="posts/:id" element={guard("blog:write", <PostEditor />)} />
              <Route path="users" element={guard("users:manage", <UsersPage />)} />
              <Route path="permissions" element={guard("users:manage", <PermissionsPage />)} />
              <Route path="account" element={<AccountPage />} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        {/* AI concierge (Groq + read-only database tools), hidden in /admin */}
        <Suspense fallback={null}>
          <ChatWidget />
        </Suspense>
        <VerifyEmailToast />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

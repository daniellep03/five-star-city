import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { BottomNav } from './components/layout/BottomNav';
import { HomePage } from './pages/HomePage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { RestaurantDetailsPage } from './pages/RestaurantDetailsPage';
import { MapPage } from './pages/MapPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { ProfilePage } from './pages/ProfilePage';
import { PrivacySettingsPage } from './pages/PrivacySettingsPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { JournalPage } from './pages/JournalPage';
import { InvitationsPage } from './pages/InvitationsPage';
import { PassportPage } from './pages/PassportPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PlaceholderPage } from './pages/PlaceholderPage';

/**
 * App shell: skip link → header → routed main content → footer → floating nav.
 * Routes for Map, Favorites, Orders, Profile, and Restaurant details render
 * placeholders until their phases (4, 6, and 5 respectively).
 */
export default function App() {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Move focus to the main region on client-side navigation so screen-reader
  // and keyboard users land on the new page's content, not the top of the app.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus();
  }, [location.pathname]);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" ref={mainRef} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchResultsPage />} />
          <Route path="/restaurant/:id" element={<RestaurantDetailsPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/favorites"
            element={
              <ProtectedRoute>
                <FavoritesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/privacy"
            element={
              <ProtectedRoute>
                <PrivacySettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/collections"
            element={
              <ProtectedRoute>
                <CollectionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/journal"
            element={
              <ProtectedRoute>
                <JournalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/invitations"
            element={
              <ProtectedRoute>
                <InvitationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/passport"
            element={
              <ProtectedRoute>
                <PassportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <PlaceholderPage title="Orders" message="A concierge touch for a future release." />
            }
          />
          <Route
            path="/about"
            element={
              <PlaceholderPage
                title="About & Accessibility"
                message="How rankings work, where data comes from, and our accessibility commitments."
                phase="Phase 10"
              />
            }
          />
          <Route
            path="*"
            element={<PlaceholderPage title="Page not found" message="That page doesn’t exist." />}
          />
        </Routes>
      </main>
      <Footer />
      <BottomNav />
    </>
  );
}

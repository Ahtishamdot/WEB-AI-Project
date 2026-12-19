import {ParticipantRegistrationPage,OrganizerClaimsPage} from './pages/RegistrationPages.jsx';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { FestivalProvider } from './context/FestivalContext.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';
import { EventDetailsPage } from './pages/EventDetailsPage.jsx';
import { EventsPage } from './pages/EventsPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ManageEventsPage } from './pages/ManageEventsPage.jsx';
import { MyProfilePage } from './pages/MyProfilePage.jsx';
import { OrganizerDashboardPage } from './pages/OrganizerDashboardPage.jsx';
import { ParticipantDashboardPage } from './pages/ParticipantDashboardPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SignInPage } from './pages/SignInPage.jsx';
import { UsersPage } from './pages/UsersPage.jsx';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FestivalProvider>
          <Layout>
            <Routes>
              {/* Public 01 - 05 */}
              <Route path="/" element={<HomePage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/events/:code" element={<EventDetailsPage />} />
              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Participant 06 - 07 (Judge also views read-only identity on 07 My Profile) */}
              <Route
                path="/participant"
                element={
                  <ProtectedRoute allowedRoles={['participant']} title="Participant Dashboard">
                    <ParticipantDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['participant', 'judge']} title="My Profile">
                    <MyProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Organizer 08 - 09 */}
              <Route
                path="/organizer"
                element={
                  <ProtectedRoute allowedRoles={['organizer']} title="Organizer Dashboard">
                    <OrganizerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/manage-events"
                element={
                  <ProtectedRoute allowedRoles={['organizer']} title="Manage Events">
                    <ManageEventsPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin 10 - 11 */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']} title="Admin Dashboard">
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']} title="Users">
                    <UsersPage />
                  </ProtectedRoute>
                }
              />

              <Route path="/participant/:section" element={<ProtectedRoute allowedRoles={['participant']} title="My registrations"><ParticipantRegistrationPage/></ProtectedRoute>}/>
              <Route path="/organizer/claims/:code" element={<ProtectedRoute allowedRoles={['organizer']} title="Event claims"><OrganizerClaimsPage/></ProtectedRoute>}/>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </FestivalProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

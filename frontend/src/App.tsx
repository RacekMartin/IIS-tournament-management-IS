import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./layout/Layout";
import TournamentsPage from "./pages/TournamentsPage.js";
import TournamentDetailPage from "./pages/TournamentDetailPage.js";
import UsersPage from "./pages/UsersPage.js";
import MatchesPage from "./pages/MatchesPage.js";
import InboxPage from "./pages/InboxPage.js";
import ProfilePage from "./pages/ProfilePage.js";
import TeamPage from "./pages/TeamPage.js";
import AuthPage from "./pages/AuthPage.js";
import { AuthProvider } from "./contexts/AuthContext.js";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="register" element={<AuthPage mode="register" />} />
          <Route element={<Layout />}>
            <Route index element={<Navigate to="/tournaments" replace />} />
            <Route path="tournaments" element={<TournamentsPage />} />
            <Route path="tournaments/:tournamentId" element={<TournamentDetailPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="matches" element={<MatchesPage />} />
            <Route path="inbox" element={<InboxPage />} />
            <Route path="profile/:userId" element={<ProfilePage />} />
            <Route path="team/:teamId" element={<TeamPage />} />
            <Route path="*" element={<Navigate to="/tournaments" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./layout/Layout";
import TournamentsPage from "./pages/TournamentsPage.js";
import UsersPage from "./pages/UsersPage.js";
import MatchesPage from "./pages/MatchesPage.js";
import InboxPage from "./pages/InboxPage.js";
import ProfilePage from "./pages/ProfilePage.js";
import TeamPage from "./pages/TeamPage.js";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/tournaments" replace />} />
          <Route path="tournaments" element={<TournamentsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="matches" element={<MatchesPage />} />
          <Route path="inbox" element={<InboxPage />} />
          <Route path="profile/:userId" element={<ProfilePage />} />
          <Route path="team/:teamId" element={<TeamPage />} />
          <Route path="*" element={<Navigate to="/tournaments" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

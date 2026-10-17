import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./layout/Layout";
import TournamentsView from "./views/TournamentsView";
import UsersView from "./views/UsersView";
import MatchesView from "./views/MatchesView";
import InboxView from "./views/InboxView";
import ProfileView from "./views/ProfileView";
import TeamView from "./views/TeamView";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/tournaments" replace />} />
          <Route path="tournaments" element={<TournamentsView />} />
          <Route path="users" element={<UsersView />} />
          <Route path="matches" element={<MatchesView />} />
          <Route path="inbox" element={<InboxView />} />
          <Route path="profile/:userId" element={<ProfileView />} />
          <Route path="team/:teamId" element={<TeamView />} />
          <Route path="*" element={<Navigate to="/tournaments" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;

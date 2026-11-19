import "./MatchCard.css";

type MatchSide = {
  team: { id: number; name: string } | null;
  user: { lastName: string } | null;
} | null;

export type MatchSummary = {
  round: number;
  position: number;
  startAt: string | null;
  lengthMinutes: number | null;
  tournament: {
    id: number;
    name: string;
    isTeamTournament: boolean;
  };
  sideA: MatchSide;
  sideB: MatchSide;
};

type MatchCardProps = {
  match: MatchSummary;
};

function MatchupSide({ side, label }: { side: MatchSide; label: string }) {
  const participant = side?.team
    ? `Team ${side.team.name}`
    : side?.user
      ? side.user.lastName
      : "To be determined";

  return (
    <div className="match-card__side">
      <span className="match-card__participant">{participant}</span>
    </div>
  );
}

export default function MatchCard({ match }: MatchCardProps) {
  return (
    <article className="match-card">
      <header className="match-card__header">
        <div>
          <p className="match-card__eyebrow">
            {match.tournament.isTeamTournament ? "Team tournament" : "Individual tournament"}
            {" · "}Tournament #{match.tournament.id}
          </p>
          <h2 className="match-card__title">{match.tournament.name}</h2>
        </div>
        <span className="match-card__round">
          Round {match.round} · Match {match.position}
        </span>
      </header>

      <div className="match-card__matchup">
        <MatchupSide side={match.sideA} label="Side A" />
        <span className="match-card__versus" aria-label="versus">VS</span>
        <MatchupSide side={match.sideB} label="Side B" />
      </div>

      <footer className="match-card__details">
        <div>
          <span className="match-card__detail-label">Starts</span>
          {match.startAt ? (
            <time className="match-card__detail-value" dateTime={match.startAt}>
              {new Date(match.startAt).toLocaleString()}
            </time>
          ) : (
            <span className="match-card__detail-value">Not scheduled</span>
          )}
        </div>
        <div>
          <span className="match-card__detail-label">Length</span>
          <span className="match-card__detail-value">
            {match.lengthMinutes === null ? "Not set" : `${match.lengthMinutes} minutes`}
          </span>
        </div>
      </footer>
    </article>
  );
}

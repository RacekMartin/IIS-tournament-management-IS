import "./MatchCard.css";
import type { Match, MatchSide } from "../../models/match.js";

type MatchCardProps = {
  match: Match;
};

function MatchupSide({ side }: { side: MatchSide }) {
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
        <MatchupSide side={match.sideA} />
        {match.sideAPts !== null && match.sideBPts !== null ? (
          <span
            className="match-card__score"
            aria-label={`Final score: ${match.sideAPts} to ${match.sideBPts}`}
          >
            {match.sideAPts} – {match.sideBPts}
          </span>
        ) : (
          <span className="match-card__versus" aria-label="versus">VS</span>
        )}
        <MatchupSide side={match.sideB} />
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

import { useMemo } from "react";
import {
  Bracket,
  eliminationRoundName,
  fromRounds,
  singleElimination,
} from "react-brackets";
import type { TournamentDetail, TournamentMatch } from "../../models/tournament.js";

type Entrant = {
  id: string;
  name: string;
};

function getEntrants(tournament: TournamentDetail): Entrant[] {
  return [...tournament.participants]
    .sort((left, right) => left.participantId - right.participantId)
    .map((participant) => ({
      id: String(participant.participantId),
      name: "teamId" in participant ? participant.name : participant.fullName,
    }));
}

function getMatchEntrant(
  participantId: number | null,
  score: number | null,
  entrantsById: Map<string, Entrant>,
): (Entrant & { score?: number }) | null {
  if (participantId === null) return null;

  const entrant = entrantsById.get(String(participantId));
  if (!entrant) {
    return { id: String(participantId), name: `Participant #${participantId}`, score: score ?? undefined };
  }

  return { ...entrant, score: score ?? undefined };
}

function buildStage(tournament: TournamentDetail) {
  const entrants = getEntrants(tournament);
  if (tournament.matches.length === 0) {
    return entrants.length >= 2 ? singleElimination(entrants) : null;
  }

  const entrantsById = new Map(entrants.map((entrant) => [entrant.id, entrant]));
  const matchesByRound = new Map<number, TournamentMatch[]>();
  for (const match of [...tournament.matches].sort(
    (left, right) => left.round - right.round || left.position - right.position,
  )) {
    const roundMatches = matchesByRound.get(match.round) ?? [];
    roundMatches.push(match);
    matchesByRound.set(match.round, roundMatches);
  }

  const rounds = [...matchesByRound.entries()];
  return fromRounds(
    rounds.map(([roundNumber, matches], index) => ({
      name: eliminationRoundName(index, rounds.length),
      matches: matches.map((match) => ({
        id: `round-${roundNumber}-match-${match.position}`,
        participants: [
          getMatchEntrant(match.sideAId, match.sideAPts, entrantsById),
          getMatchEntrant(match.sideBId, match.sideBPts, entrantsById),
        ],
        winner:
          match.sideAPts === null ||
          match.sideBPts === null ||
          match.sideAPts === match.sideBPts
            ? null
            : match.sideAPts > match.sideBPts
              ? 0
              : 1,
        scheduledAt: match.startAt ?? undefined,
      })),
    })),
  );
}

export default function TournamentBracket({
  tournament,
}: {
  tournament: TournamentDetail;
}) {
  const stage = useMemo(() => buildStage(tournament), [tournament]);
  const matchByBracketId = useMemo(
    () => new Map(
      tournament.matches.map((match) => [
        `round-${match.round}-match-${match.position}`,
        match,
      ]),
    ),
    [tournament.matches],
  );

  if (!stage) {
    return (
      <p className="view__empty">
        At least two approved participants are needed to generate a bracket.
      </p>
    );
  }

  return (
    <Bracket
      stage={stage}
      mode="scroll"
      className="tournament-bracket"
      classNames={{
        "group-title": "tournament-bracket__group-title",
        viewport: "tournament-bracket__viewport",
        content: "tournament-bracket__content",
        round: "tournament-bracket__round",
        "round-title": "tournament-bracket__round-title",
        matches: "tournament-bracket__matches",
        match: "tournament-bracket__match",
        participant: "tournament-bracket__participant",
        connector: "tournament-bracket__connector",
      }}
      renderMatch={(match) => {
        const tournamentMatch = matchByBracketId.get(match.id);
        return (
          <Bracket.Match className="tournament-bracket__match-card">
            <Bracket.Participant slot={0} />
            <Bracket.Participant slot={1} />
            {tournamentMatch &&
              (tournamentMatch.startAt ||
                tournamentMatch.lengthMinutes !== null ||
                tournamentMatch.note) && (
              <div className="tournament-bracket__match-meta">
                {tournamentMatch.startAt && (
                  <time dateTime={tournamentMatch.startAt}>
                    {new Date(tournamentMatch.startAt).toLocaleString()}
                  </time>
                )}
                {tournamentMatch.lengthMinutes !== null && (
                  <span>{tournamentMatch.lengthMinutes} min</span>
                )}
                {tournamentMatch.note && <span>{tournamentMatch.note}</span>}
              </div>
            )}
          </Bracket.Match>
        );
      }}
    />
  );
}

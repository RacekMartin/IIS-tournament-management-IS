import { useMemo, useState } from "react";
import {
  Bracket,
  eliminationRoundName,
  fromRounds,
} from "react-brackets";
import type { TournamentDetail, TournamentMatch } from "../../models/tournament.js";

type Entrant = {
  id: string;
  name: string;
};

function formatMatchDate(value: string): string {
  return new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getMatchStatus(match: TournamentMatch): string {
  if (match.sideAPts !== null && match.sideBPts !== null) {
    return match.sideAPts === match.sideBPts ? "Draw" : "Completed";
  }

  if (match.round === 1 && (match.sideAId === null) !== (match.sideBId === null)) {
    return "Bye";
  }

  if (match.sideAId === null || match.sideBId === null) {
    return "Awaiting participant";
  }

  return match.startAt ? "Scheduled" : "Schedule TBD";
}

function getParticipantName(
  participantId: number | null,
  entrantsById: Map<string, Entrant>,
): string {
  if (participantId === null) return "To be determined";
  return entrantsById.get(String(participantId))?.name ?? `Participant #${participantId}`;
}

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
  if (tournament.matches.length === 0) return null;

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
  canUpdateScores = false,
  matchScoreSubmitting,
  onUpdateScore,
}: {
  tournament: TournamentDetail;
  canUpdateScores?: boolean;
  matchScoreSubmitting: string | null;
  onUpdateScore: (
    round: number,
    position: number,
    side: "A" | "B",
    points: number,
  ) => Promise<boolean>;
}) {
  const stage = useMemo(() => buildStage(tournament), [tournament]);
  const [editing, setEditing] = useState<{ key: string; side: "A" | "B"; value: string } | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const matchByBracketId = useMemo(
    () => new Map(
      tournament.matches.map((match) => [
        `round-${match.round}-match-${match.position}`,
        match,
      ]),
    ),
    [tournament.matches],
  );
  const entrantsById = useMemo(
    () => new Map(getEntrants(tournament).map((entrant) => [entrant.id, entrant])),
    [tournament],
  );

  if (!stage) {
    return (
      <p className="view__empty">
        {tournament.matches.length === 0
          ? "The bracket has not been generated yet."
          : "At least two approved participants are needed to generate a bracket."}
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
        const renderScoreSide = (side: "A" | "B") => {
          if (!tournamentMatch) return null;

          const participantId = side === "A" ? tournamentMatch.sideAId : tournamentMatch.sideBId;
          const points = side === "A" ? tournamentMatch.sideAPts : tournamentMatch.sideBPts;
          const key = `${tournamentMatch.round}:${tournamentMatch.position}:${side}`;
          const isEditing = editing?.key === key;
          const isSubmitting = matchScoreSubmitting === key;

          if (isEditing) {
            return (
              <form
                className="tournament-bracket__score-editor"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const parsed = Number(editing.value);
                  if (!/^\d+$/.test(editing.value) || !Number.isSafeInteger(parsed)) {
                    setDraftError("Enter a non-negative whole number.");
                    return;
                  }

                  setDraftError(null);
                  const updated = await onUpdateScore(
                    tournamentMatch.round,
                    tournamentMatch.position,
                    side,
                    parsed,
                  );
                  if (updated) setEditing(null);
                }}
              >
                <label>
                  <span>Score</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={editing.value}
                    onChange={(event) => setEditing({
                      key,
                      side,
                      value: event.target.value,
                    })}
                    autoFocus
                  />
                </label>
                {draftError && <span className="tournament-bracket__score-error">{draftError}</span>}
                <div className="tournament-bracket__score-actions">
                  <button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Saving…" : "Save"}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      setEditing(null);
                      setDraftError(null);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            );
          }

          return (
            <button
              type="button"
              className="tournament-bracket__participant tournament-bracket__participant--side"
              disabled={!canUpdateScores || participantId === null}
              title={
                canUpdateScores && participantId !== null
                  ? "Click to update this participant's score"
                  : undefined
              }
              onClick={() => {
                setDraftError(null);
                setEditing({
                  key,
                  side,
                  value: points?.toString() ?? "",
                });
              }}
            >
              <span className="tournament-bracket__participant-name">
                {getParticipantName(participantId, entrantsById)}
              </span>
              {points !== null && (
                <span className="tournament-bracket__score" aria-label={`Side ${side} score: ${points}`}>
                  {points}
                </span>
              )}
            </button>
          );
        };

        return (
          <Bracket.Match className="tournament-bracket__match-card">
            {tournamentMatch ? (
              <div className="tournament-bracket__match-header">
                <span>Round {tournamentMatch.round} · Match {tournamentMatch.position}</span>
                <span className="tournament-bracket__match-status">
                  {getMatchStatus(tournamentMatch)}
                </span>
              </div>
            ) : (
              <div className="tournament-bracket__match-header">
                <span>Preview match</span>
                <span className="tournament-bracket__match-status">Preview</span>
              </div>
            )}
            {tournamentMatch ? (
              <>
                {renderScoreSide("A")}
                {renderScoreSide("B")}
              </>
            ) : (
              <>
                <Bracket.Participant slot={0} />
                <Bracket.Participant slot={1} />
              </>
            )}
            {tournamentMatch && (
              <div className="tournament-bracket__match-meta">
                {tournamentMatch.startAt && (
                  <div>
                    <span className="tournament-bracket__match-label">Starts</span>
                    <time dateTime={tournamentMatch.startAt}>
                      {formatMatchDate(tournamentMatch.startAt)}
                    </time>
                  </div>
                )}
                {tournamentMatch.lengthMinutes !== null && (
                  <div>
                    <span className="tournament-bracket__match-label">Duration</span>
                    <span>{tournamentMatch.lengthMinutes} minutes</span>
                  </div>
                )}
                {tournamentMatch.sideAPts !== null && tournamentMatch.sideBPts !== null && (
                  <div>
                    <span className="tournament-bracket__match-label">Result</span>
                    <span>{tournamentMatch.sideAPts} – {tournamentMatch.sideBPts}</span>
                  </div>
                )}
                {tournamentMatch.note && (
                  <div className="tournament-bracket__match-note">
                    <span className="tournament-bracket__match-label">Note</span>
                    <span>{tournamentMatch.note}</span>
                  </div>
                )}
              </div>
            )}
          </Bracket.Match>
        );
      }}
    />
  );
}

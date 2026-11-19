import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { getUserMatches } from "../services/matchApi";
import type { Match } from "../models/match";



export function useMatchViewModel() {
    const [showUpcoming, setShowUpcoming] = useState(true);
    const [showResults, setShowResults] = useState(true);
    const [upcoming, setUpcoming] = useState<Match[]>([]);
    const [results, setResults] = useState<Match[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const { currentUser, accessToken } = useAuth();


    useEffect(() => {
        if (!currentUser || !accessToken) {
            setUpcoming([]);
            setResults([]);
            setError(null);
            setLoading(false);
            return;
        }

        let cancelled = false;
        setLoading(true);
        setError(null);

        getUserMatches(currentUser.id, accessToken)
            .then((matches) => {
                if (!cancelled) {
                    setUpcoming(matches.upcoming);
                    setResults(matches.results);
                }
            })
            .catch((cause: unknown) => {
                if (!cancelled) {
                    setError(cause instanceof Error ? cause.message : "Could not load matches.");
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [currentUser?.id, accessToken]);


    return {
        showUpcoming,
        setShowUpcoming,
        showResults,
        setShowResults,
        upcoming,
        results,
        loading,
        error,
    };
}
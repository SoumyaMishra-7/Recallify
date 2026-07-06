import { useCallback, useEffect, useState } from "react";
import { getProblems } from "../services/problemApi";

export function useProblems(filters) {
  const [state, setState] = useState({
    problems: [],
    facets: { topics: [], platforms: [] },
    loading: true,
    error: "",
  });

  const loadProblems = useCallback(
    async (signal) => {
      setState((current) => ({ ...current, loading: true, error: "" }));

      try {
        const data = await getProblems(filters, signal);
        setState({
          problems: data.problems || [],
          facets: data.filters || { topics: [], platforms: [] },
          loading: false,
          error: "",
        });
      } catch (error) {
        if (error.name === "AbortError") return;
        setState((current) => ({
          ...current,
          loading: false,
          error: error.message || "Unable to load problems.",
        }));
      }
    },
    [filters],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProblems(controller.signal);
    return () => controller.abort();
  }, [loadProblems]);

  return {
    ...state,
    refresh: () => loadProblems(),
  };
}

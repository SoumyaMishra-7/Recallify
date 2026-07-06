import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getGlobalAnalytics } from "./analyticsApi";
import { useAnalyticsStore } from "./analyticsStore";

export const analyticsQueryKey = ["analytics", "global"];

export function useAnalyticsSync() {
  const queryClient = useQueryClient();
  const setAnalytics = useAnalyticsStore((state) => state.setAnalytics);
  const setError = useAnalyticsStore((state) => state.setError);
  const setLoading = useAnalyticsStore((state) => state.setLoading);

  const query = useQuery({
    queryKey: analyticsQueryKey,
    queryFn: ({ signal }) => getGlobalAnalytics(signal),
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
    staleTime: 5000,
  });

  useEffect(() => {
    setLoading(query.isLoading || query.isFetching);
  }, [query.isFetching, query.isLoading, setLoading]);

  useEffect(() => {
    if (query.data) setAnalytics(query.data);
  }, [query.data, setAnalytics]);

  useEffect(() => {
    if (query.error) setError(query.error.message || "Unable to sync analytics.");
  }, [query.error, setError]);

  useEffect(() => {
    const handleChanged = () => queryClient.invalidateQueries({ queryKey: analyticsQueryKey });
    window.addEventListener("analytics:changed", handleChanged);
    return () => window.removeEventListener("analytics:changed", handleChanged);
  }, [queryClient]);

  return query;
}

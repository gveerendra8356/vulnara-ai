import { Navigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { LoadingRow } from "./Primitives";

/**
 * Gate that wraps the whole app. On a fresh deployment (GET /organization →
 * is_setup === false) it forces every route to the one-time /setup page.
 * Once the organization exists it renders the app normally. If the status
 * can't be fetched (e.g. backend asleep) it fails open so login still works.
 */
export function SetupGate({ children }) {
  const location = useLocation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["org-status"],
    queryFn: () => api.getOrganization(),
    retry: 1,
    staleTime: 60_000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoadingRow label="Loading…" />
      </div>
    );
  }

  const needsSetup = !isError && data && data.is_setup === false;
  if (needsSetup && location.pathname !== "/setup") {
    return <Navigate to="/setup" replace />;
  }

  return children;
}

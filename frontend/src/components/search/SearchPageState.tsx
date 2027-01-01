import { Alert, Loader } from "@mantine/core";
import type { ReactNode } from "react";
import { PageShell } from "../PageShell";

export function SearchPageState({
  title,
  error,
  errorTitle,
  empty,
  isLoading,
}: {
  title: string;
  error: unknown;
  errorTitle: string;
  empty: ReactNode;
  isLoading: boolean;
}) {
  return (
    <PageShell title={title}>
      {isLoading ? (
        <Loader />
      ) : error ? (
        <Alert color="red" title={errorTitle}>
          {error instanceof Error ? error.message : String(error)}
        </Alert>
      ) : (
        empty
      )}
    </PageShell>
  );
}

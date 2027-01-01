import { useLocalStorage } from "@mantine/hooks";

export const START_PAGES = ["live", "inventory", "catalog", "stats"] as const;

export type StartPage = (typeof START_PAGES)[number];

export function parseStartPage(value: string | undefined): StartPage {
  return START_PAGES.find((page) => page === value) ?? "live";
}

export function useStartPage() {
  return useLocalStorage<StartPage>({
    key: "start-page",
    defaultValue: "live",
    getInitialValueInEffect: false,
    serialize: (page) => page,
    deserialize: parseStartPage,
  });
}

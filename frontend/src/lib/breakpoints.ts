import { useMediaQuery } from "@mantine/hooks";

const MOBILE_QUERY = "(max-width: 48em)";

export function useIsMobile(): boolean {
  // getInitialValueInEffect: false runs matchMedia synchronously on first
  // render instead of deferring to useEffect. We need the correct value on
  // mount so the phone and desktop layouts don't swap right after mounting.
  return (
    useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false }) ??
    false
  );
}

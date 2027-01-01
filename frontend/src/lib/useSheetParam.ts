import { useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

export function useSheetParam(name: string) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as { openedFromList?: boolean } | null;
  const value = searchParams.get(name);

  const open = (next: string) => {
    const params = new URLSearchParams(searchParams);
    params.set(name, next);
    setSearchParams(
      params,
      value ? { replace: true, state } : { state: { openedFromList: true } },
    );
  };

  const close = () => {
    if (!value) return;
    if (state?.openedFromList) {
      navigate(-1);
      return;
    }
    const params = new URLSearchParams(searchParams);
    params.delete(name);
    setSearchParams(params, { replace: true });
  };

  return { value, open, close };
}

export function useDropMissingSheet(
  name: string,
  isMissing: boolean,
  onLinkMissing?: () => void,
) {
  const [searchParams, setSearchParams] = useSearchParams();
  const state = useLocation().state as { openedFromList?: boolean } | null;

  useEffect(() => {
    if (!isMissing) return;
    if (!state?.openedFromList) onLinkMissing?.();
    const params = new URLSearchParams(searchParams);
    params.delete(name);
    setSearchParams(params, { replace: true });
  });
}

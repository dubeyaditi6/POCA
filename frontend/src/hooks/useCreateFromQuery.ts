import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

export function useCreateFromQuery(onOpen: () => void) {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("create") !== "1") return;

    onOpen();

    const next = new URLSearchParams(searchParams);
    next.delete("create");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, onOpen]);
}

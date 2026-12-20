import { useCallback, useEffect, useState } from "react";
import { DEFAULT_MODULE_KEY, findModule } from "../services/moduleRegistry";
import type { ModuleKey } from "../types/navigation";

function readModuleFromHash(): ModuleKey {
  if (typeof window === "undefined") return DEFAULT_MODULE_KEY;
  const cleaned = window.location.hash.replace(/^#\/?/, "").trim();
  if (!cleaned) return DEFAULT_MODULE_KEY;
  return findModule(cleaned).key;
}

/**
 * Hash-based navigation hook compatible with GitHub Pages static hosting.
 */
export function useNavigation() {
  const [activeKey, setActiveKey] = useState<ModuleKey>(readModuleFromHash);

  useEffect(() => {
    const onHashChange = () => setActiveKey(readModuleFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = useCallback((key: ModuleKey) => {
    window.location.hash = `#/${key}`;
    setActiveKey(key);
  }, []);

  return { activeKey, navigate };
}

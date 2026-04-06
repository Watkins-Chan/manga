import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { api } from "@/lib/api";
import { useRole } from "@/contexts/RoleContext";

const HEARTBEAT_MS = 45_000;
const ANON_STORAGE_KEY = "mangavault_anon_id";

/** Fallback khi localStorage không dùng được (cùng tab = cùng ID). */
let memoryAnonymousId = "";

function getOrCreateAnonymousId(): string {
  try {
    let id = localStorage.getItem(ANON_STORAGE_KEY);
    if (id && /^[0-9a-f-]{36}$/i.test(id)) {
      return id;
    }
    id = crypto.randomUUID();
    localStorage.setItem(ANON_STORAGE_KEY, id);
    return id;
  } catch {
    if (!memoryAnonymousId) {
      memoryAnonymousId = crypto.randomUUID();
    }
    return memoryAnonymousId;
  }
}

/**
 * Gửi path + tiêu đề tab: đã đăng nhập (Bearer + gộp anonymousId nếu có),
 * chưa đăng nhập (UUID trong localStorage). Admin xem tại /admin/activity.
 */
export function UserPresenceReporter() {
  const { token } = useRole();
  const location = useLocation();
  const pathKey = `${location.pathname}${location.search}`;
  const pathKeyRef = useRef(pathKey);
  pathKeyRef.current = pathKey;

  useEffect(() => {
    const send = () => {
      const path = pathKeyRef.current;
      const title = typeof document !== "undefined" ? document.title : "";
      if (token) {
        let anonymousId: string | undefined;
        try {
          const raw = localStorage.getItem(ANON_STORAGE_KEY);
          if (raw && /^[0-9a-f-]{36}$/i.test(raw)) {
            anonymousId = raw;
          }
        } catch {
          /* ignore */
        }
        api
          .postPresence({
            path,
            title,
            token,
            anonymousId,
          })
          .catch(() => {});
      } else {
        const anonymousId = getOrCreateAnonymousId();
        api.postPresence({ path, title, anonymousId }).catch(() => {});
      }
    };

    send();
    const id = window.setInterval(send, HEARTBEAT_MS);
    return () => window.clearInterval(id);
  }, [token, pathKey]);

  return null;
}

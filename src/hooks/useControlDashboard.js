import { useCallback, useEffect, useRef, useState } from "react";
import { getControlDashboard } from "../api/auctionControlApi";
import useSocket from "./useSocket";

/**
 * Loads the admin control dashboard and keeps it fresh: it reloads when the
 * server pushes any auction event (bid, sale, next player, pause...), so two
 * admin screens never drift apart.
 */
const EVENTS = [
  "auction:started",
  "auction:paused",
  "auction:resumed",
  "auction:completed",
  "auction:next-player",
  "bid:new",
  "player:sold",
  "player:unsold",
  "player:skipped",
  "player:rollback",
];

export default function useControlDashboard(auctionId) {
  const { socket, connected } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const timer = useRef(null);
  // A response that arrives after a newer update (or an optimistic patch) is
  // ignored, so an old reload can never put an older bid back on the screen.
  const seq = useRef(0);
  const quietUntil = useRef(0);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!auctionId) return null;
      if (!silent) setLoading(true);
      const mine = ++seq.current;
      try {
        const result = await getControlDashboard(auctionId);
        if (mine === seq.current) {
          setData(result);
          setError("");
        }
        return result;
      } catch (e) {
        setError(e.response?.data?.message || "Unable to load the auction.");
        return null;
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [auctionId],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket || !connected || !auctionId) return undefined;
    socket.emit("auction:join", { auctionId });

    // Several events can arrive together (sold + next player): reload once.
    const refresh = () => {
      // Our own action already reloads the screen; skip the echo of its event.
      if (Date.now() < quietUntil.current) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => load({ silent: true }), 150);
    };
    EVENTS.forEach((name) => socket.on(name, refresh));

    return () => {
      clearTimeout(timer.current);
      EVENTS.forEach((name) => socket.off(name, refresh));
      socket.emit("auction:leave", { auctionId });
    };
  }, [socket, connected, auctionId, load]);

  // Change the screen instantly with the answer of an action (no waiting for a reload).
  const patch = useCallback((update) => {
    seq.current += 1;
    setData((current) => (current ? update(current) : current));
  }, []);

  const suppressEvents = useCallback((ms) => {
    quietUntil.current = Date.now() + ms;
  }, []);

  return { data, loading, error, reload: load, connected, patch, suppressEvents };
}

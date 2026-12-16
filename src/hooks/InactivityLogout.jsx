import { useEffect } from "react";

export default function useInactivityLogout({ enabled, timeout = 8 * 60 * 1000, onLogout }) {
  useEffect(() => {
    if (!enabled) return;

    let timer;
    const events = ["mousemove", "keydown", "click", "scroll"];
    function resetTimer() {
      clearTimeout(timer);
      timer = setTimeout(onLogout, timeout);
    }

    resetTimer();
    events.forEach(event => window.addEventListener(event, resetTimer));
    return () => {
      clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, resetTimer));
    };
  }, [enabled, timeout, onLogout]);
}

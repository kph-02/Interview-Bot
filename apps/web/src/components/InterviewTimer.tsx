import { useEffect, useState } from "react";

type InterviewTimerProps = {
  interviewId: string;
  durationMinutes: number;
};

const STORAGE_PREFIX = "interview-timer-start:";

/**
 * Auto-starting countdown for an interview session. Begins ticking the moment
 * it mounts (i.e. as soon as the interview is opened) — no manual start/stop.
 * The start time is persisted per interview id so a page refresh continues the
 * same countdown instead of resetting it. Render with `key={interviewId}` so a
 * different interview gets its own fresh timer.
 */
export default function InterviewTimer({
  interviewId,
  durationMinutes,
}: InterviewTimerProps) {
  const totalSeconds = Math.max(0, Math.round(durationMinutes * 60));

  // Lazily resolve (and persist) the start timestamp once per mount.
  const [startTime] = useState<number>(() => {
    const key = STORAGE_PREFIX + interviewId;
    try {
      const stored = window.localStorage.getItem(key);
      if (stored && Number.isFinite(Number(stored))) return Number(stored);
      const now = Date.now();
      window.localStorage.setItem(key, String(now));
      return now;
    } catch {
      return Date.now();
    }
  });

  const remainingFrom = (now: number) =>
    Math.max(0, totalSeconds - Math.floor((now - startTime) / 1000));

  const [remaining, setRemaining] = useState<number>(() => remainingFrom(Date.now()));

  useEffect(() => {
    setRemaining(remainingFrom(Date.now()));
    const interval = setInterval(() => setRemaining(remainingFrom(Date.now())), 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startTime, totalSeconds]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const label = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const expired = remaining === 0;
  const warning = !expired && remaining <= 300; // last 5 minutes

  const tone = expired
    ? "border-red-300 bg-red-100 text-red-700"
    : warning
      ? "border-amber-300 bg-amber-100 text-amber-800"
      : "border-gray-300 bg-gray-100 text-gray-800";

  return (
    <div
      role="timer"
      aria-label={expired ? "Time is up" : `Time remaining ${label}`}
      title={expired ? "Time's up" : "Time remaining"}
      className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums ${tone}`}
    >
      <span aria-hidden>⏱</span>
      <span>{label}</span>
      {expired && <span className="ml-1 text-xs font-normal">Time&apos;s up</span>}
    </div>
  );
}

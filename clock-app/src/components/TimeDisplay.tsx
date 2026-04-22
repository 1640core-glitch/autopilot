import type { ClockTime } from '../hooks/useClock';

interface Props {
  time: ClockTime;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function TimeDisplay({ time }: Props) {
  return (
    <div className="time-display">
      <span className="time-number time-hm">{pad(time.hours)}</span>
      <span className="time-kanji time-hm-kanji">時</span>
      <span className="time-number time-hm">{pad(time.minutes)}</span>
      <span className="time-kanji time-hm-kanji">分</span>
      <span className="time-number time-sec">{pad(time.seconds)}</span>
      <span className="time-kanji time-sec-kanji">秒</span>
    </div>
  );
}

import type { ClockTime } from '../hooks/useClock';

interface Props {
  time: ClockTime;
}

export function DateDisplay({ time }: Props) {
  return (
    <div className="date-display">
      <span className="date-number">{time.year}</span>
      <span className="date-kanji">年</span>
      <span className="date-number">{time.month}</span>
      <span className="date-kanji">月</span>
      <span className="date-number">{time.day}</span>
      <span className="date-kanji">日</span>
      <span className="date-kanji date-dow">{time.dayOfWeek}</span>
    </div>
  );
}

import type { WeatherData } from '../types';

interface Props {
  weather: WeatherData;
}

export function TempHumidDisplay({ weather }: Props) {
  const tempStr = weather.temperature !== null ? String(Math.round(weather.temperature)) : '--';
  const humidStr = weather.humidity !== null ? String(Math.round(weather.humidity)) : '--';

  return (
    <div className="temp-humid-display">
      <span className="th-label">気温</span>
      <span className="th-number">{tempStr}</span>
      <span className="th-label">度</span>
      <span className="th-spacer">　</span>
      <span className="th-label">湿度</span>
      <span className="th-number">{humidStr}</span>
      <span className="th-label">%</span>
    </div>
  );
}

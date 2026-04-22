import type { WeatherData } from '../types';

interface Props {
  weather: WeatherData;
}

export function WeatherDisplay({ weather }: Props) {
  return (
    <div className="weather-display">
      <span className="weather-text">{weather.locationName}　{weather.weatherText}</span>
    </div>
  );
}

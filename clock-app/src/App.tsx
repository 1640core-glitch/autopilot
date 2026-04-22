import { useState, useEffect, useRef, useCallback } from 'react';
import { useClock } from './hooks/useClock';
import { useWeather } from './hooks/useWeather';
import { TimeDisplay } from './components/TimeDisplay';
import { DateDisplay } from './components/DateDisplay';
import { WeatherDisplay } from './components/WeatherDisplay';
import { TempHumidDisplay } from './components/TempHumidDisplay';
import { Clock } from './components/Clock';
import { GearButton } from './components/GearButton';
import { SettingsPanel } from './components/SettingsPanel';
import type { Settings, FontWeight, ColorMode } from './types';

const SETTINGS_KEY = 'clock_settings';
const GEAR_VISIBLE_MS = 3000;

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { fontWeight: 'regular', colorMode: 'light' };
    return JSON.parse(raw) as Settings;
  } catch {
    return { fontWeight: 'regular', colorMode: 'light' };
  }
}

function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore
  }
}

export default function App() {
  const time = useClock();
  const weather = useWeather();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [gearVisible, setGearVisible] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const gearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleScreenTap = useCallback(() => {
    if (panelOpen) return;
    setGearVisible(true);
    if (gearTimerRef.current !== null) {
      clearTimeout(gearTimerRef.current);
    }
    gearTimerRef.current = setTimeout(() => {
      setGearVisible(false);
      gearTimerRef.current = null;
    }, GEAR_VISIBLE_MS);
  }, [panelOpen]);

  useEffect(() => {
    return () => {
      if (gearTimerRef.current !== null) {
        clearTimeout(gearTimerRef.current);
      }
    };
  }, []);

  function updateSettings(partial: Partial<Settings>) {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      return next;
    });
  }

  function handleFontWeightChange(fw: FontWeight) {
    updateSettings({ fontWeight: fw });
  }

  function handleColorModeChange(cm: ColorMode) {
    updateSettings({ colorMode: cm });
  }

  const fontWeightValue =
    settings.fontWeight === 'light' ? 300 : settings.fontWeight === 'bold' ? 700 : 400;

  return (
    <div
      className={`app app--${settings.colorMode}`}
      style={{ '--font-weight': fontWeightValue } as React.CSSProperties}
      onClick={handleScreenTap}
    >
      <WeatherDisplay weather={weather} />
      <div
        style={{
          position: 'absolute',
          top: '157px',
          left: '50%',
          transform: 'translateX(-50%)',
        }}
      >
        <Clock fontWeight={fontWeightValue} />
      </div>
      <GearButton
        visible={gearVisible}
        onClick={() => {
          setPanelOpen(true);
          setGearVisible(false);
        }}
      />
      <TimeDisplay time={time} />
      <DateDisplay fontWeight={fontWeightValue} />
      <TempHumidDisplay weather={weather} />
      {panelOpen && (
        <SettingsPanel
          settings={settings}
          onClose={() => setPanelOpen(false)}
          onFontWeightChange={handleFontWeightChange}
          onColorModeChange={handleColorModeChange}
        />
      )}
    </div>
  );
}

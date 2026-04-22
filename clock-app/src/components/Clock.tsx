import { useState, useEffect } from 'react';

interface Props {
  fontWeight?: number;
}

interface Time {
  hours: string;
  minutes: string;
  seconds: string;
}

function getTime(): Time {
  const now = new Date();
  return {
    hours: String(now.getHours()).padStart(2, '0'),
    minutes: String(now.getMinutes()).padStart(2, '0'),
    seconds: String(now.getSeconds()).padStart(2, '0'),
  };
}

export function Clock({ fontWeight = 400 }: Props) {
  const [time, setTime] = useState<Time>(getTime);

  useEffect(() => {
    const id = setInterval(() => {
      setTime(getTime());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: '30px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: '19px', width: '340px' }}>
        <span
          style={{
            fontFamily: 'Roboto, sans-serif',
            fontSize: '204px',
            letterSpacing: '-10px',
            color: '#222',
            fontWeight,
            lineHeight: 1,
          }}
        >
          {time.hours}
        </span>
        <span
          style={{
            fontFamily: '"Noto Sans JP", sans-serif',
            fontSize: '102px',
            paddingTop: '51px',
            color: '#222',
            fontWeight,
            lineHeight: 1,
          }}
        >
          時
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: '19px', width: '340px' }}>
        <span
          style={{
            fontFamily: 'Roboto, sans-serif',
            fontSize: '204px',
            letterSpacing: '-10px',
            color: '#222',
            fontWeight,
            lineHeight: 1,
          }}
        >
          {time.minutes}
        </span>
        <span
          style={{
            fontFamily: '"Noto Sans JP", sans-serif',
            fontSize: '102px',
            paddingTop: '51px',
            color: '#222',
            fontWeight,
            lineHeight: 1,
          }}
        >
          分
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: '9px', width: '160px' }}>
        <span
          style={{
            fontFamily: 'Roboto, sans-serif',
            fontSize: '96px',
            letterSpacing: '-5px',
            paddingTop: '73px',
            color: '#222',
            fontWeight,
            lineHeight: 1,
          }}
        >
          {time.seconds}
        </span>
        <span
          style={{
            fontFamily: '"Noto Sans JP", sans-serif',
            fontSize: '48px',
            paddingTop: '24px',
            color: '#222',
            fontWeight,
            lineHeight: 1,
          }}
        >
          秒
        </span>
      </div>
    </div>
  );
}

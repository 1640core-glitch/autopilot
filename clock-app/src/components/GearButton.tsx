interface Props {
  visible: boolean;
  onClick: () => void;
}

export function GearButton({ visible, onClick }: Props) {
  return (
    <button
      className={`gear-button${visible ? ' gear-button--visible' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label="設定を開く"
    >
      ⚙
    </button>
  );
}

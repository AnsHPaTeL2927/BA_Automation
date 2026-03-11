import { TAG_PALETTE } from '../styles';

export function Tag({ label, index }) {
  const [bg, color] = TAG_PALETTE[index % TAG_PALETTE.length];
  return (
    <span
      style={{
        background: bg,
        color,
        borderRadius: 5,
        padding: '1px 8px',
        fontSize: 10.5,
        fontFamily: 'monospace',
        fontWeight: 600,
      }}
    >
      #{label}
    </span>
  );
}


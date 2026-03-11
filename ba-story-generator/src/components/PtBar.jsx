export function PtBar({ pts }) {
  const color = pts >= 8 ? '#ef4444' : pts >= 5 ? '#f59e0b' : '#22c55e';
  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 3,
        }}
      >
        <span
          style={{
            fontSize: 9,
            color: '#9ca3af',
            fontFamily: 'monospace',
            letterSpacing: '0.08em',
          }}
        >
          EFFORT
        </span>
        <span
          style={{
            fontSize: 9,
            color,
            fontFamily: 'monospace',
            fontWeight: 700,
          }}
        >
          {pts}/13 pts
        </span>
      </div>
      <div style={{ background: '#e5e7eb', borderRadius: 99, height: 5 }}>
        <div
          style={{
            width: `${Math.min(100, (pts / 13) * 100)}%`,
            height: '100%',
            background: color,
            borderRadius: 99,
            transition: 'width 0.5s ease',
          }}
        />
      </div>
    </div>
  );
}


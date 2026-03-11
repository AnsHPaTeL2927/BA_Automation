export function ScenarioCard({ icon, title, desc, selected, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        flex: 1,
        background: selected
          ? 'linear-gradient(135deg,rgba(99,102,241,0.2),rgba(139,92,246,0.15))'
          : 'rgba(255,255,255,0.04)',
        border: selected
          ? '2px solid #6366f1'
          : '2px solid rgba(255,255,255,0.08)',
        borderRadius: 14,
        padding: '18px 20px',
        cursor: 'pointer',
        transition: 'all 0.2s',
        transform: selected ? 'scale(1.02)' : 'scale(1)',
      }}
    >
      <div style={{ fontSize: 28, marginBottom: 10 }}>{icon}</div>
      <h3
        style={{
          color: '#e0e7ff',
          fontSize: 14,
          fontWeight: 700,
          marginBottom: 6,
        }}
      >
        {title}
      </h3>
      <p style={{ color: '#6b7280', fontSize: 12, lineHeight: 1.6 }}>{desc}</p>
      {selected && (
        <div
          style={{
            marginTop: 10,
            color: '#818cf8',
            fontSize: 11,
            fontFamily: 'monospace',
            fontWeight: 600,
          }}
        >
          ✦ SELECTED
        </div>
      )}
    </div>
  );
}


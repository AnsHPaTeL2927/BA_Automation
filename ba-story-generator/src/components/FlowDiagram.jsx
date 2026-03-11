import { RISK_COLORS } from '../styles';

export function FlowDiagram({ result }) {
  const raw = result.flowDiagram || '';
  const labelMap = {};

  raw.split(/\\n|\n/).forEach((l) => {
    const m = l.match(/([A-Za-z0-9_]+)\[(.+?)\]/);
    if (m) labelMap[m[1]] = m[2];
    const m2 = l.match(/([A-Za-z0-9_]+)\{(.+?)\}/);
    if (m2) labelMap[m2[1]] = `${m2[2]}?`;
    const m3 = l.match(/([A-Za-z0-9_]+)\((.+?)\)/);
    if (m3) labelMap[m3[1]] = m3[2];
  });

  const seen = new Set();
  const steps = [];
  raw
    .split(/\\n|\n/)
    .filter((l) => l.includes('-->') || l.includes('->'))
    .forEach((l) => {
      const m = l.match(
        /([A-Za-z0-9_]+)(?:\[.*?\]|\{.*?\}|\(.*?\))?\s*--?>(?:\|.*?\|)?\s*([A-Za-z0-9_]+)/,
      );
      if (m) {
        [m[1], m[2]].forEach((n) => {
          if (!seen.has(n)) {
            seen.add(n);
            steps.push(n);
          }
        });
      }
    });

  const COLORS = [
    ['#4c1d95', '#7c3aed'],
    ['#1e3a8a', '#3b82f6'],
    ['#064e3b', '#10b981'],
    ['#7c2d12', '#f97316'],
    ['#4a1d96', '#a855f7'],
    ['#1e1b4b', '#6366f1'],
  ];

  return (
    <div
      style={{
        background: '#060613',
        borderRadius: 14,
        padding: 22,
        border: '1px solid rgba(99,102,241,0.2)',
      }}
    >
      <p
        style={{
          color: '#6366f1',
          fontFamily: 'monospace',
          fontSize: 10,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          marginBottom: 18,
        }}
      >
        ◈ User Journey — {result.projectTitle}
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'center',
          justifyContent: 'center',
          padding: '8px 0',
        }}
      >
        {steps.map((n, i) => {
          const [c1, c2] = COLORS[i % COLORS.length];
          return (
            <div
              key={n}
              style={{ display: 'flex', alignItems: 'center', gap: 10 }}
            >
              <div
                style={{
                  background: `linear-gradient(135deg,${c1},${c2})`,
                  border: `1px solid ${c2}55`,
                  borderRadius: 10,
                  padding: '10px 14px',
                  color: '#f1f5f9',
                  fontSize: 12,
                  maxWidth: 140,
                  textAlign: 'center',
                  lineHeight: 1.45,
                  boxShadow: `0 4px 12px ${c2}33`,
                }}
              >
                <div
                  style={{
                    color: c2,
                    fontSize: 9,
                    fontFamily: 'monospace',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    marginBottom: 4,
                  }}
                >
                  Step {i + 1}
                </div>
                {labelMap[n] || n}
              </div>
              {i < steps.length - 1 && (
                <span style={{ color: '#312e81', fontSize: 18 }}>→</span>
              )}
            </div>
          );
        })}
      </div>

      <details style={{ marginTop: 18 }}>
        <summary
          style={{
            color: '#4b5563',
            fontSize: 11,
            cursor: 'pointer',
            fontFamily: 'monospace',
          }}
        >
          ▸ View Mermaid source
        </summary>
        <pre
          style={{
            background: '#03020d',
            borderRadius: 8,
            padding: '12px 14px',
            marginTop: 8,
            color: '#818cf8',
            fontSize: 11,
            fontFamily: 'monospace',
            overflowX: 'auto',
            whiteSpace: 'pre-wrap',
            lineHeight: 1.7,
            border: '1px solid rgba(99,102,241,0.15)',
          }}
        >
          {(result.flowDiagram || '').replace(/\\n/g, '\n')}
        </pre>
      </details>
    </div>
  );
}


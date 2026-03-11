import { useState } from 'react';
import { PRI_STYLE } from '../styles';
import { Tag } from './Tag';
import { PtBar } from './PtBar';

export function StoryCard({ story, idx, onSave, saving }) {
  const [acOpen, setAcOpen] = useState(false);
  const [tnOpen, setTnOpen] = useState(false);
  const p = PRI_STYLE[story.priority] || PRI_STYLE.Medium;

  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 14,
        border: `1px solid ${p.border}`,
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
        overflow: 'hidden',
        animation: `cardIn 0.3s ease ${idx * 0.05}s both`,
        transition: 'transform 0.15s,box-shadow 0.15s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-3px)';
        e.currentTarget.style.boxShadow = '0 10px 28px rgba(0,0,0,0.11)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.05)';
      }}
    >
      <div
        style={{
          background: 'linear-gradient(135deg,#1e1b4b,#312e81)',
          padding: '10px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            color: '#a5b4fc',
            fontFamily: 'monospace',
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          {story.id}
        </span>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <span
            style={{
              background: p.bg,
              color: p.text,
              borderRadius: 99,
              padding: '2px 9px',
              fontSize: 10.5,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: p.dot,
                display: 'inline-block',
              }}
            ></span>
            {story.priority}
          </span>
          <span
            style={{
              background: 'rgba(255,255,255,0.12)',
              color: '#e0e7ff',
              borderRadius: 99,
              padding: '2px 9px',
              fontSize: 10.5,
              fontWeight: 700,
              fontFamily: 'monospace',
            }}
          >
            {story.storyPoints}pt
          </span>
        </div>
      </div>

      <div style={{ padding: '14px 15px' }}>
        <p
          style={{
            fontSize: 13.5,
            fontWeight: 700,
            color: '#111827',
            marginBottom: 9,
            lineHeight: 1.4,
          }}
        >
          {story.title}
        </p>

        <div
          style={{
            background: '#f8f7ff',
            borderLeft: '3px solid #6366f1',
            borderRadius: '0 7px 7px 0',
            padding: '8px 11px',
            marginBottom: 10,
            fontSize: 12,
            color: '#374151',
            lineHeight: 1.65,
            fontStyle: 'italic',
          }}
        >
          As a{' '}
          <b style={{ color: '#6366f1' }}>
            {story.role}
          </b>
          , I want{' '}
          <b style={{ color: '#111827' }}>
            {story.goal}
          </b>{' '}
          so that <span style={{ color: '#4b5563' }}>{story.benefit}</span>
        </div>

        {story.tags?.length > 0 && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 4,
              marginBottom: 9,
            }}
          >
            {story.tags.map((t, i) => (
              <Tag key={t} label={t} index={i} />
            ))}
          </div>
        )}

        <div style={{ marginBottom: 10 }}>
          <PtBar pts={story.storyPoints} />
        </div>

        <button
          onClick={() => setAcOpen(!acOpen)}
          style={{
            width: '100%',
            background: 'none',
            border: '1px solid #e5e7eb',
            borderRadius: 7,
            padding: '6px 11px',
            fontSize: 11.5,
            color: '#6366f1',
            cursor: 'pointer',
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: acOpen ? 0 : 4,
          }}
        >
          <span>
            ✓ Acceptance Criteria ({story.acceptanceCriteria?.length || 0})
          </span>
          <span
            style={{
              transform: acOpen ? 'rotate(180deg)' : 'rotate(0)',
              transition: '0.2s',
            }}
          >
            ▼
          </span>
        </button>
        {acOpen && (
          <ul
            style={{
              margin: '6px 0 0',
              padding: 0,
              listStyle: 'none',
              background: '#f9fafb',
              borderRadius: 7,
              overflow: 'hidden',
            }}
          >
            {(story.acceptanceCriteria || []).map((c, i) => (
              <li
                key={i}
                style={{
                  display: 'flex',
                  gap: 8,
                  padding: '7px 11px',
                  borderBottom:
                    i < story.acceptanceCriteria.length - 1
                      ? '1px solid #f3f4f6'
                      : 'none',
                  fontSize: 11.5,
                  color: '#374151',
                  lineHeight: 1.5,
                }}
              >
                <span
                  style={{
                    color: '#22c55e',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  ✓
                </span>
                {c}
              </li>
            ))}
          </ul>
        )}

        {story.techNotes && (
          <div style={{ marginTop: 7 }}>
            <button
              onClick={() => setTnOpen(!tnOpen)}
              style={{
                background: 'none',
                border: 'none',
                padding: '3px 0',
                fontSize: 10.5,
                color: '#9ca3af',
                cursor: 'pointer',
                fontFamily: 'monospace',
              }}
            >
              {tnOpen ? '▲' : '▼'} Tech Notes
            </button>
            {tnOpen && (
              <div
                style={{
                  background: '#fffbeb',
                  borderRadius: 6,
                  padding: '7px 10px',
                  fontSize: 11.5,
                  color: '#78350f',
                  lineHeight: 1.6,
                  marginTop: 3,
                  border: '1px solid #fde68a',
                }}
              >
                💡 {story.techNotes}
              </div>
            )}
          </div>
        )}
      </div>

      <div
        style={{
          padding: '9px 14px',
          borderTop: '1px solid #f3f4f6',
          display: 'flex',
          gap: 6,
          justifyContent: 'flex-end',
          background: '#fafafa',
        }}
      >
        <button
          onClick={() => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(
              new Blob([JSON.stringify(story, null, 2)], {
                type: 'application/json',
              }),
            );
            a.download = `${story.id}.json`;
            a.click();
          }}
          style={{
            background: '#fff',
            border: '1px solid #d1d5db',
            color: '#374151',
            borderRadius: 6,
            padding: '5px 11px',
            fontSize: 11,
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          ↓ JSON
        </button>
        <button
          onClick={() => onSave(story)}
          disabled={saving}
          style={{
            background: saving
              ? '#c7d2fe'
              : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            color: '#fff',
            border: 'none',
            borderRadius: 6,
            padding: '5px 13px',
            fontSize: 11,
            cursor: saving ? 'not-allowed' : 'pointer',
            fontWeight: 700,
            opacity: saving ? 0.75 : 1,
          }}
        >
          {saving ? '⟳ Saving…' : '→ Notion'}
        </button>
      </div>
    </div>
  );
}


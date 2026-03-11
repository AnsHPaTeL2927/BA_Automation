import { useState, useEffect } from 'react';
import './App.css';
import { NOTION_HUB_ID, NOTION_HUB_URL } from './config';
import { NOTION_PAGES, PAGE_CONTENT } from './notionData';
import { SYSTEM_PROMPT } from './prompt';
import { PRI_STYLE, RISK_COLORS } from './styles';
import { ScenarioCard } from './components/ScenarioCard';
import { StoryCard } from './components/StoryCard';
import { FlowDiagram } from './components/FlowDiagram';

function App() {
  const [scenario, setScenario] = useState(null);
  const [provider, setProvider] = useState('gemini'); // 'chatgpt' | 'claude' | 'gemini'
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [notes, setNotes] = useState('');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('stories');
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [notionPages, setNotionPages] = useState(null);
  const [notionPagesLoading, setNotionPagesLoading] = useState(false);
  const [notionPagesError, setNotionPagesError] = useState(null);

  useEffect(() => {
    if (scenario !== 'notion') return;
    setNotionPagesLoading(true);
    setNotionPagesError(null);
    fetch(`/api/notion/pages?parent_id=${NOTION_HUB_ID}`)
      .then((r) => {
        if (r.status === 401) return r.json().then((d) => { throw new Error(d.error || 'Notion not configured'); });
        if (!r.ok) return r.json().then((d) => { throw new Error(d.error || `Failed ${r.status}`); });
        return r.json();
      })
      .then((list) => {
        setNotionPages(Array.isArray(list) ? list : []);
        setNotionPagesError(null);
      })
      .catch((e) => {
        setNotionPages(null);
        setNotionPagesError(e.message || 'Failed to load Notion pages');
      })
      .finally(() => setNotionPagesLoading(false));
  }, [scenario]);

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSelectPage = async (page) => {
    setSelected(page);
    setResult(null);
    setError('');
    if (Array.isArray(notionPages)) {
      try {
        const res = await fetch(`/api/notion/pages/${page.id}/content`);
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          setNotes(`# ${page.title}\n\n(Error: ${d.error || res.status})`);
          return;
        }
        const { content } = await res.json();
        setNotes(content || `# ${page.title}\n\n(No content)`);
        showToast(`Loaded "${page.title}" ✓`);
      } catch {
        setNotes(`# ${page.title}\n\n(Failed to load content)`);
      }
    } else {
      setNotes(PAGE_CONTENT[page.id] || `# ${page.title}\n\n(Content not available)`);
      showToast(`Loaded "${page.title}" ✓`);
    }
  };

  const generateViaProxy = async () => {
    if (!notes.trim()) return;
    setGenerating(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          provider,
          systemPrompt: SYSTEM_PROMPT,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || `Upstream failed (${res.status})`);
      }
      const parsed = data.result;
      setResult(parsed);
      setTab('stories');
      showToast(`✦ Generated ${parsed.stories.length} user stories!`);
    } catch (e) {
      setError(`Generation failed — ${e.message}. Please try again.`);
    }
    setGenerating(false);
  };

  const generate = async () => {
    await generateViaProxy();
  };

  const saveStory = async (story) => {
    setSavingId(story.id);
    try {
      const res = await fetch('/api/notion/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_id: NOTION_HUB_ID,
          title: `${story.id}: ${story.title}`,
          story,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        showToast(data.error || 'Add NOTION_API_KEY to .env and restart', false);
        setSavingId(null);
        return;
      }
      if (!res.ok) {
        showToast(data.error || 'Notion save failed', false);
        setSavingId(null);
        return;
      }
      showToast(`${story.id} saved to Notion ✓`);
      if (data.url) window.open(data.url, '_blank');
    } catch {
      showToast('Notion save failed', false);
    }
    setSavingId(null);
  };

  const saveAll = async () => {
    if (!result) return;
    setSavingId('all');
    for (const s of result.stories) {
      try {
        await saveStory(s);
      } catch {
        // ignore individual failures in batch
      }
    }
    setSavingId(null);
  };

  const exportJSON = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(result, null, 2)], {
        type: 'application/json',
      }),
    );
    a.download = `stories-${Date.now()}.json`;
    a.click();
  };

  const pageList = Array.isArray(notionPages) ? notionPages : NOTION_PAGES;
  const filteredPages = pageList.filter(
    (p) =>
      (p.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.tag || '').toLowerCase().includes(search.toLowerCase()),
  );

  const totalPts =
    result?.stories?.reduce((s, st) => s + st.storyPoints, 0) || 0;
  const highN =
    result?.stories?.filter((s) => s.priority === 'High').length || 0;

  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          'linear-gradient(155deg,#0f0c29,#1a1040,#0c1b2e)',
        fontFamily: "'DM Sans',sans-serif",
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:#4338ca;border-radius:99px}
        @keyframes spin  { to { transform:rotate(360deg) } }
        @keyframes cardIn{ from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeUp{ from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        textarea:focus, input:focus { outline:none; }
        button { font-family:inherit; }
      `}</style>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 9999,
            background: toast.ok ? '#0d1f0d' : '#200d0d',
            border: `1px solid ${
              toast.ok ? '#22c55e' : '#ef4444'
            }`,
            color: toast.ok ? '#4ade80' : '#f87171',
            borderRadius: 10,
            padding: '11px 17px',
            fontSize: 13,
            fontWeight: 600,
            animation: 'fadeUp 0.25s ease',
            boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
          }}
        >
          {toast.ok ? '✓' : '⚠'} {toast.msg}
        </div>
      )}

      <header
        style={{
          background: 'linear-gradient(135deg,#1e1b4b,#312e81)',
          borderBottom: '1px solid rgba(99,102,241,0.3)',
          padding: '14px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background:
                'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 20,
              boxShadow: '0 4px 14px rgba(99,102,241,0.5)',
            }}
          >
            ◈
          </div>
          <div>
            <h1
              style={{
                fontSize: 17,
                color: '#e0e7ff',
                fontWeight: 800,
                letterSpacing: '-0.3px',
              }}
            >
              BA Story Generator
            </h1>
            <p
              style={{
                fontSize: 10,
                color: '#818cf8',
                fontFamily: 'monospace',
                letterSpacing: '0.06em',
              }}
            >
              CLAUDE AI · NOTION SYNC
            </p>
          </div>
        </div>
        <a
          href={NOTION_HUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(99,102,241,0.4)',
            borderRadius: 8,
            padding: '6px 14px',
            fontSize: 11,
            color: '#a78bfa',
            fontFamily: 'monospace',
            textDecoration: 'none',
            display: 'flex',
            gap: 6,
            alignItems: 'center',
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: '#4ade80',
              display: 'inline-block',
              animation: 'pulse 2s infinite',
            }}
          ></span>
          View Notion Hub →
        </a>
      </header>

      <main
        style={{
          flex: 1,
          maxWidth: 1100,
          width: '100%',
          margin: '0 auto',
          padding: '24px 18px 36px',
        }}
      >
        <section style={{ marginBottom: 24 }}>
          <p
            style={{
              color: '#6b7280',
              fontSize: 12,
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              marginBottom: 14,
            }}
          >
            Step 1 — Choose how to provide raw notes
          </p>
          <div style={{ display: 'flex', gap: 14, alignItems: 'stretch' }}>
            <ScenarioCard
              icon="📋"
              title="Scenario 1 — Paste Notes"
              desc="Type or paste your meeting notes, emails, or requirements directly into the editor."
              selected={scenario === 'paste'}
              onClick={() => {
                setScenario('paste');
                setSelected(null);
                setNotes('');
                setResult(null);
              }}
            />
            <ScenarioCard
              icon="🗂️"
              title="Scenario 2 — Pick from Notion"
              desc="Browse all your Notion pages, select one, and auto-load its raw content for generation."
              selected={scenario === 'notion'}
              onClick={() => {
                setScenario('notion');
                setNotes('');
                setResult(null);
              }}
            />
            <div
              style={{
                minWidth: 190,
                background: 'rgba(15,23,42,0.85)',
                border: '1px solid rgba(148,163,184,0.4)',
                borderRadius: 12,
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontFamily: 'monospace',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: '#9ca3af',
                }}
              >
                AI Provider
              </span>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  fontSize: 12,
                  color: '#e5e7eb',
                }}
              >
                {[
                  { id: 'chatgpt', label: 'ChatGPT (OpenAI)' },
                  { id: 'claude', label: 'Claude (Anthropic)' },
                  { id: 'gemini', label: 'Gemini (Google)' },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="provider"
                      value={opt.id}
                      checked={provider === opt.id}
                      onChange={() => setProvider(opt.id)}
                      style={{ cursor: 'pointer' }}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
                <span
                  style={{
                    marginTop: 4,
                    fontSize: 10,
                    color: '#6b7280',
                    fontFamily: 'monospace',
                  }}
                >
                  Currently only Gemini is wired to an API key.
                </span>
              </div>
            </div>
          </div>
        </section>

        {scenario && (
          <section style={{ animation: 'fadeUp 0.35s ease' }}>
            <p
              style={{
                color: '#6b7280',
                fontSize: 12,
                fontFamily: 'monospace',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                marginBottom: 14,
              }}
            >
              Step 2 —{' '}
              {scenario === 'paste'
                ? 'Paste your raw notes'
                : 'Select a Notion page'}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  scenario === 'notion' ? '260px 1fr' : '1fr',
                gap: 16,
                marginBottom: 20,
              }}
            >
              {scenario === 'notion' && (
                <div
                  style={{
                    background: 'rgba(15,12,41,0.9)',
                    border: '1px solid rgba(99,102,241,0.2)',
                    borderRadius: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    maxHeight: 460,
                  }}
                >
                  <div
                    style={{
                      padding: '14px 14px 10px',
                      borderBottom:
                        '1px solid rgba(255,255,255,0.07)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 9,
                      }}
                    >
                      <span
                        style={{
                          color: '#e0e7ff',
                          fontSize: 13,
                          fontWeight: 700,
                        }}
                      >
                        Notion Pages
                      </span>
                      <span
                        style={{
                          background: '#312e81',
                          color: '#a5b4fc',
                          borderRadius: 99,
                          padding: '1px 8px',
                          fontSize: 10,
                          fontFamily: 'monospace',
                        }}
                      >
                        {notionPagesLoading ? '…' : pageList.length}
                      </span>
                    </div>
                    {notionPagesError && (
                      <p
                        style={{
                          fontSize: 11,
                          color: '#f87171',
                          marginBottom: 8,
                          lineHeight: 1.4,
                        }}
                      >
                        {notionPagesError}
                      </p>
                    )}
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search pages…"
                      style={{
                        width: '100%',
                        background: 'rgba(255,255,255,0.05)',
                        border:
                          '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 7,
                        padding: '7px 10px',
                        color: '#c7d2fe',
                        fontSize: 12,
                        fontFamily: 'monospace',
                      }}
                      onFocus={(e) => {
                        e.target.style.border =
                          '1px solid #6366f1';
                      }}
                      onBlur={(e) => {
                        e.target.style.border =
                          '1px solid rgba(255,255,255,0.1)';
                      }}
                    />
                  </div>

                  <div
                    style={{
                      flex: 1,
                      overflowY: 'auto',
                      padding: '8px 8px',
                    }}
                  >
                    {filteredPages.map((page) => {
                      const isSelected = selected?.id === page.id;
                      return (
                        <div
                          key={page.id}
                          onClick={() => handleSelectPage(page)}
                          style={{
                            background: isSelected
                              ? 'linear-gradient(135deg,rgba(99,102,241,0.25),rgba(139,92,246,0.15))'
                              : 'transparent',
                            border: isSelected
                              ? '1px solid rgba(99,102,241,0.6)'
                              : '1px solid transparent',
                            borderRadius: 9,
                            padding: '9px 11px',
                            marginBottom: 4,
                            cursor: 'pointer',
                            transition: 'all 0.12s',
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) {
                              e.currentTarget.style.background =
                                'rgba(255,255,255,0.05)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) {
                              e.currentTarget.style.background =
                                'transparent';
                            }
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              gap: 5,
                            }}
                          >
                            <span
                              style={{
                                color: isSelected
                                  ? '#c7d2fe'
                                  : '#9ca3af',
                                fontSize: 12.5,
                                fontWeight: isSelected ? 700 : 400,
                                lineHeight: 1.4,
                                flex: 1,
                              }}
                            >
                              🗒️ {page.title}
                            </span>
                            {isSelected && (
                              <span
                                style={{
                                  color: '#818cf8',
                                  flexShrink: 0,
                                }}
                              >
                                ✦
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              marginTop: 5,
                            }}
                          >
                            <span
                              style={{
                                background:
                                  'rgba(99,102,241,0.15)',
                                color: '#818cf8',
                                borderRadius: 4,
                                padding: '1px 7px',
                                fontSize: 10,
                                fontFamily: 'monospace',
                              }}
                            >
                              {page.tag}
                            </span>
                            <span
                              style={{
                                color: '#4b5563',
                                fontSize: 10,
                                fontFamily: 'monospace',
                              }}
                            >
                              {page.date ?? '—'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 14,
                  padding: 18,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                  }}
                >
                  <span
                    style={{
                      color: '#e0e7ff',
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    {scenario === 'notion' && selected
                      ? `📄 ${selected.title}`
                      : scenario === 'notion'
                      ? '← Select a page to load its notes'
                      : '📋 Your Notes'}
                  </span>
                  <span
                    style={{
                      color: '#4b5563',
                      fontSize: 10,
                      fontFamily: 'monospace',
                    }}
                  >
                    {notes.length} chars
                  </span>
                </div>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={scenario === 'notion' ? 14 : 10}
                  placeholder={
                    scenario === 'paste'
                      ? 'Paste meeting notes, emails, requirements, or any raw text here…\n\nExample:\n- Users need Google login\n- Dashboard should show recent orders\n- Mobile experience is broken'
                      : 'Select a page from the list to load its content here…'
                  }
                  style={{
                    width: '100%',
                    background: '#0a0818',
                    border: '1px solid #312e81',
                    borderRadius: 10,
                    padding: '12px 14px',
                    color: '#c7d2fe',
                    fontSize: 12.5,
                    fontFamily: 'monospace',
                    lineHeight: 1.75,
                    resize: 'vertical',
                    transition: 'border 0.2s',
                  }}
                  onFocus={(e) => {
                    e.target.style.border = '1px solid #6366f1';
                  }}
                  onBlur={(e) => {
                    e.target.style.border = '1px solid #312e81';
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginBottom: error ? 14 : 0,
              }}
            >
              <button
                onClick={generate}
                disabled={generating || !notes.trim()}
                style={{
                  background: generating
                    ? '#3730a3'
                    : !notes.trim()
                    ? 'rgba(255,255,255,0.06)'
                    : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  color: !notes.trim() ? '#4b5563' : '#fff',
                  border: !notes.trim()
                    ? '1px solid rgba(255,255,255,0.1)'
                    : 'none',
                  borderRadius: 12,
                  padding: '13px 34px',
                  fontSize: 15,
                  fontWeight: 800,
                  cursor:
                    generating || !notes.trim()
                      ? 'not-allowed'
                      : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  letterSpacing: '-0.2px',
                  boxShadow:
                    !notes.trim() || generating
                      ? 'none'
                      : '0 6px 22px rgba(99,102,241,0.45)',
                  transition: 'all 0.2s',
                }}
              >
                {generating ? (
                  <>
                    <span
                      style={{
                        animation: 'spin 1s linear infinite',
                        display: 'inline-block',
                        fontSize: 17,
                      }}
                    >
                      ⟳
                    </span>{' '}
                    Generating Stories…
                  </>
                ) : (
                  '✦ Generate User Stories'
                )}
              </button>
            </div>
          </section>
        )}

        {error && (
          <div
            style={{
              background: '#1f0d0d',
              border: '1px solid #ef4444',
              borderRadius: 10,
              padding: '12px 16px',
              color: '#f87171',
              fontSize: 13,
              marginTop: 14,
              animation: 'fadeUp 0.3s ease',
            }}
          >
            ⚠ {error}
          </div>
        )}

        {result && (
          <section
            style={{ marginTop: 26, animation: 'fadeUp 0.4s ease' }}
          >
            <p
              style={{
                color: '#6b7280',
                fontSize: 12,
                fontFamily: 'monospace',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                marginBottom: 14,
              }}
            >
              Step 3 — Review &amp; Export User Stories
            </p>

            <div
              style={{
                background:
                  'linear-gradient(135deg,rgba(99,102,241,0.15),rgba(139,92,246,0.08))',
                border:
                  '1px solid rgba(99,102,241,0.25)',
                borderRadius: 14,
                padding: '16px 20px',
                marginBottom: 16,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
              }}
            >
              <div>
                <h2
                  style={{
                    color: '#e0e7ff',
                    fontSize: 17,
                    fontWeight: 800,
                    marginBottom: 5,
                  }}
                >
                  {result.projectTitle}
                </h2>
                <p
                  style={{
                    color: '#9ca3af',
                    fontSize: 12.5,
                    lineHeight: 1.65,
                    maxWidth: 540,
                  }}
                >
                  {result.summary}
                </p>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  gap: 6,
                  flexShrink: 0,
                  marginLeft: 16,
                }}
              >
                <span
                  style={{
                    background: `${RISK_COLORS[result.riskLevel]}18`,
                    color: RISK_COLORS[result.riskLevel],
                    border: `1px solid ${RISK_COLORS[result.riskLevel]}44`,
                    borderRadius: 99,
                    padding: '3px 12px',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {result.riskLevel} Risk
                </span>
                <span
                  style={{
                    color: '#6b7280',
                    fontSize: 10,
                    fontFamily: 'monospace',
                  }}
                >
                  {totalPts} total story pts
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4,1fr)',
                gap: 10,
                marginBottom: 16,
              }}
            >
              {[
                {
                  label: 'Stories',
                  value: result.stories.length,
                  icon: '◈',
                  c: '#6366f1',
                },
                {
                  label: 'Total Points',
                  value: totalPts,
                  icon: '◎',
                  c: '#8b5cf6',
                },
                {
                  label: 'High Priority',
                  value: highN,
                  icon: '⬆',
                  c: '#ef4444',
                },
                {
                  label: 'Quick Wins',
                  value: result.stories.filter(
                    (s) => s.storyPoints <= 2,
                  ).length,
                  icon: '✦',
                  c: '#22c55e',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border:
                      '1px solid rgba(255,255,255,0.07)',
                    borderRadius: 11,
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <span style={{ fontSize: 19, color: stat.c }}>
                    {stat.icon}
                  </span>
                  <div>
                    <div
                      style={{
                        fontSize: 21,
                        fontWeight: 800,
                        color: '#e0e7ff',
                        lineHeight: 1,
                      }}
                    >
                      {stat.value}
                    </div>
                    <div
                      style={{
                        fontSize: 9,
                        color: '#6b7280',
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        marginTop: 2,
                      }}
                    >
                      {stat.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                gap: 6,
                marginBottom: 14,
                alignItems: 'center',
              }}
            >
              {[
                {
                  id: 'stories',
                  label: `◈ Stories (${result.stories.length})`,
                },
                { id: 'diagram', label: '◎ Flow Diagram' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  style={{
                    background:
                      tab === t.id
                        ? 'linear-gradient(135deg,#6366f1,#8b5cf6)'
                        : 'rgba(255,255,255,0.05)',
                    border:
                      tab === t.id
                        ? 'none'
                        : '1px solid rgba(255,255,255,0.1)',
                    color:
                      tab === t.id ? '#fff' : '#9ca3af',
                    borderRadius: 8,
                    padding: '8px 18px',
                    fontSize: 12.5,
                    cursor: 'pointer',
                    fontWeight: 700,
                    transition: 'all 0.2s',
                  }}
                >
                  {t.label}
                </button>
              ))}
              <div
                style={{
                  marginLeft: 'auto',
                  display: 'flex',
                  gap: 7,
                }}
              >
                <button
                  onClick={exportJSON}
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border:
                      '1px solid rgba(255,255,255,0.12)',
                    color: '#9ca3af',
                    borderRadius: 8,
                    padding: '8px 14px',
                    fontSize: 12,
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  ↓ Export JSON
                </button>
                <button
                  onClick={saveAll}
                  disabled={!!savingId}
                  style={{
                    background: savingId
                      ? 'rgba(255,255,255,0.04)'
                      : 'rgba(34,197,94,0.1)',
                    border: `1px solid ${
                      savingId
                        ? 'rgba(255,255,255,0.1)'
                        : 'rgba(34,197,94,0.5)'
                    }`,
                    color: savingId
                      ? '#6b7280'
                      : '#4ade80',
                    borderRadius: 8,
                    padding: '8px 16px',
                    fontSize: 12,
                    cursor: savingId
                      ? 'not-allowed'
                      : 'pointer',
                    fontWeight: 700,
                    opacity: savingId ? 0.6 : 1,
                  }}
                >
                  {savingId === 'all'
                    ? '⟳ Saving All…'
                    : '↑ All to Notion'}
                </button>
              </div>
            </div>

            {tab === 'stories' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fill,minmax(290px,1fr))',
                  gap: 13,
                }}
              >
                {result.stories.map((s, i) => (
                  <StoryCard
                    key={s.id}
                    story={s}
                    idx={i}
                    onSave={saveStory}
                    saving={savingId === s.id}
                  />
                ))}
              </div>
            )}

            {tab === 'diagram' && <FlowDiagram result={result} />}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;

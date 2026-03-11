/* eslint-env node */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Make loaded env available to the dev server runtime.
  process.env = { ...process.env, ...env }

  return {
    plugins: [
    react(),
    {
      name: 'local-ai-proxy',
      configureServer(server) {
        const NOTION_VERSION = '2022-06-28'
        const notionHeaders = (token) => ({
          Authorization: `Bearer ${token}`,
          'Notion-Version': NOTION_VERSION,
          'Content-Type': 'application/json',
        })

        // Notion API proxy (Internal Integration token from env)
        server.middlewares.use(async (req, res, next) => {
          const notionToken = process.env.NOTION_API_KEY || process.env.VITE_NOTION_API_KEY
          if (!req.url?.startsWith('/api/notion/')) return next()

          const url = req.url
          try {
            // GET /api/notion/pages?parent_id=...
            if (url.startsWith('/api/notion/pages') && req.method === 'GET' && !url.includes('/content')) {
              if (!notionToken) {
                res.statusCode = 401
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Notion not configured. Add NOTION_API_KEY to .env and share your hub page with the integration.' }))
                return
              }
              const parentId = new URL(url, 'http://localhost').searchParams.get('parent_id') ||
                process.env.NOTION_HUB_ID || '320287ee-7eca-8132-b32e-eda0522c4a78'
              const normalizedId = parentId.replace(/-/g, '')
              let allBlocks = []
              let cursor
              do {
                const q = cursor ? `?start_cursor=${cursor}` : ''
                const r = await fetch(`https://api.notion.com/v1/blocks/${normalizedId}/children${q}`, {
                  headers: notionHeaders(notionToken),
                })
                const data = await r.json()
                if (!r.ok) {
                  res.statusCode = r.status
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ error: data?.message || data?.error?.message || 'Notion API error' }))
                  return
                }
                allBlocks = allBlocks.concat(data.results || [])
                cursor = data.next_cursor
              } while (cursor)
              const pages = allBlocks
                .filter((b) => b.type === 'child_page' || b.type === 'child_database')
                .map((b) => {
                  const titleObj = b.child_page?.title || b.child_database?.title
                  const title = (titleObj || []).map((t) => t.plain_text).join('').trim() || 'Untitled'
                  return { id: b.id, title, tag: b.type === 'child_database' ? 'DB' : 'Page' }
                })
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(pages))
              return
            }

            // GET /api/notion/pages/:id/content
            const contentMatch = url.match(/^\/api\/notion\/pages\/([^/]+)\/content\/?$/)
            if (contentMatch && req.method === 'GET') {
              if (!notionToken) {
                res.statusCode = 401
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Notion not configured.' }))
                return
              }
              const pageId = contentMatch[1].replace(/-/g, '')
              const blocksToText = (blocks) => {
                return (blocks || []).map((b) => {
                  const rt = b[b.type]?.rich_text
                  const text = (rt || []).map((t) => t.plain_text).join('')
                  if (b.type === 'heading_1') return `# ${text}`
                  if (b.type === 'heading_2') return `## ${text}`
                  if (b.type === 'heading_3') return `### ${text}`
                  if (b.type === 'bulleted_list_item') return `- ${text}`
                  if (b.type === 'numbered_list_item') return `• ${text}`
                  return text
                }).filter(Boolean).join('\n\n')
              }
              let allBlocks = []
              let cursor
              do {
                const q = cursor ? `?start_cursor=${cursor}` : ''
                const r = await fetch(`https://api.notion.com/v1/blocks/${pageId}/children${q}`, {
                  headers: notionHeaders(notionToken),
                })
                const data = await r.json()
                if (!r.ok) {
                  res.statusCode = r.status
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ error: data?.message || data?.error?.message || 'Notion API error' }))
                  return
                }
                allBlocks = allBlocks.concat(data.results || [])
                cursor = data.next_cursor
              } while (cursor)
              const content = blocksToText(allBlocks)
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ content: content || '(No content)' }))
              return
            }

            // POST /api/notion/pages — create page with story
            if (url === '/api/notion/pages' && req.method === 'POST') {
              if (!notionToken) {
                res.statusCode = 401
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Notion not configured. Add NOTION_API_KEY to .env' }))
                return
              }
              let body = ''
              req.on('data', (chunk) => { body += chunk })
              await new Promise((resolve) => req.on('end', resolve))
              const payload = JSON.parse(body || '{}')
              const parentId = (payload.parent_id || process.env.NOTION_HUB_ID || '320287ee-7eca-8132-b32e-eda0522c4a78').replace(/-/g, '')
              const title = payload.title || 'Untitled'
              const story = payload.story || {}
              const line = (t) => ({ object: 'block', type: 'paragraph', paragraph: { rich_text: [{ type: 'text', text: { content: t } }] } })
              const bodyText = [
                `As a ${story.role}, I want ${story.goal} so that ${story.benefit}.`,
                `Priority: ${story.priority} | Story Points: ${story.storyPoints}`,
                'Acceptance Criteria:',
                ...(story.acceptanceCriteria || []).map((c) => `• ${c}`),
                `Tags: ${(story.tags || []).join(', ')}`,
              ].join('\n\n')
              const createRes = await fetch('https://api.notion.com/v1/pages', {
                method: 'POST',
                headers: notionHeaders(notionToken),
                body: JSON.stringify({
                  parent: { page_id: parentId },
                  properties: { title: { title: [{ text: { content: title } }] } },
                }),
              })
              const createData = await createRes.json()
              if (!createRes.ok) {
                res.statusCode = createRes.status
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: createData?.message || createData?.error?.message || 'Notion create failed' }))
                return
              }
              const newPageId = createData.id?.replace(/-/g, '')
              const patchRes = await fetch(`https://api.notion.com/v1/blocks/${newPageId}/children`, {
                method: 'PATCH',
                headers: notionHeaders(notionToken),
                body: JSON.stringify({ children: [line(bodyText)] }),
              })
              if (!patchRes.ok) {
                // Page was created; block append failed (e.g. permissions). Still return success.
              }
              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ id: createData.id, url: createData.url || null }))
              return
            }

          } catch (e) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: e?.message || 'Notion proxy error' }))
            return
          }
          next()
        })

        server.middlewares.use(async (req, res, next) => {
          if (req.url !== '/api/generate' || req.method !== 'POST') return next()

          try {
            let body = ''
            req.on('data', (chunk) => {
              body += chunk
            })
            req.on('end', async () => {
              let payload
              try {
                payload = JSON.parse(body || '{}')
              } catch {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ ok: false, error: 'Invalid JSON body' }))
                return
              }

              const provider = payload?.provider
              const systemPrompt = payload?.systemPrompt || ''
              const notes = payload?.notes || ''

              try {
                if (!provider) throw new Error('Missing provider')
                if (!notes.trim()) throw new Error('Missing notes')

                let upstreamRes
                let upstreamJson

                if (provider === 'gemini') {
                  const key = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY
                  if (!key) throw new Error('Missing GEMINI_API_KEY')
                  const endpoint =
                    'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=' +
                    key
                  upstreamRes = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      contents: [
                        {
                          role: 'user',
                          parts: [
                            {
                              text:
                                systemPrompt +
                                '\n\nConvert these meeting notes into production-quality user stories:\n\n' +
                                notes,
                            },
                          ],
                        },
                      ],
                    }),
                  })
                  upstreamJson = await upstreamRes.json()
                  if (!upstreamRes.ok) {
                    const msg =
                      upstreamJson?.error?.message ||
                      upstreamJson?.message ||
                      'Upstream error'
                    throw new Error(`Gemini upstream failed (${upstreamRes.status}): ${msg}`)
                  }
                  const raw =
                    upstreamJson?.candidates?.[0]?.content?.parts
                      ?.map((p) => p.text || '')
                      .join('') || ''
                  const clean = raw.replace(/```json|```/g, '').trim()
                  if (!clean) {
                    throw new Error('Gemini returned empty text')
                  }
                  const parsed = JSON.parse(clean)
                  res.statusCode = 200
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ ok: true, result: parsed }))
                  return
                }

                if (provider === 'claude') {
                  const key = process.env.ANTHROPIC_API_KEY || process.env.VITE_ANTHROPIC_API_KEY
                  if (!key) throw new Error('Missing ANTHROPIC_API_KEY')
                  upstreamRes = await fetch('https://api.anthropic.com/v1/messages', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'x-api-key': key,
                      'anthropic-version': '2023-06-01',
                    },
                    body: JSON.stringify({
                      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
                      max_tokens: 8000,
                      system: systemPrompt,
                      messages: [
                        {
                          role: 'user',
                          content: [
                            {
                              type: 'text',
                              text: `Convert these meeting notes into production-quality user stories:\n\n${notes}`,
                            },
                          ],
                        },
                      ],
                    }),
                  })
                  upstreamJson = await upstreamRes.json()
                  if (!upstreamRes.ok) {
                    const msg =
                      upstreamJson?.error?.message ||
                      upstreamJson?.message ||
                      'Upstream error'
                    throw new Error(`Claude upstream failed (${upstreamRes.status}): ${msg}`)
                  }
                  const raw = (upstreamJson.content || []).map((b) => b.text || '').join('')
                  const clean = raw.replace(/```json|```/g, '').trim()
                  if (!clean) {
                    throw new Error('Claude returned empty text')
                  }
                  const parsed = JSON.parse(clean)
                  res.statusCode = 200
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ ok: true, result: parsed }))
                  return
                }

                if (provider === 'chatgpt') {
                  const key = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY
                  if (!key) throw new Error('Missing OPENAI_API_KEY')
                  upstreamRes = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      Authorization: `Bearer ${key}`,
                    },
                    body: JSON.stringify({
                      model: 'gpt-4.1-mini',
                      messages: [
                        { role: 'system', content: systemPrompt },
                        {
                          role: 'user',
                          content: `Convert these meeting notes into production-quality user stories:\n\n${notes}`,
                        },
                      ],
                      max_tokens: 8000,
                    }),
                  })
                  upstreamJson = await upstreamRes.json()
                  if (!upstreamRes.ok) {
                    const msg =
                      upstreamJson?.error?.message ||
                      upstreamJson?.message ||
                      'Upstream error'
                    throw new Error(`OpenAI upstream failed (${upstreamRes.status}): ${msg}`)
                  }
                  const raw = upstreamJson?.choices?.[0]?.message?.content?.toString() || ''
                  const clean = raw.replace(/```json|```/g, '').trim()
                  if (!clean) {
                    throw new Error('OpenAI returned empty text')
                  }
                  const parsed = JSON.parse(clean)
                  res.statusCode = 200
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ ok: true, result: parsed }))
                  return
                }

                throw new Error(`Unknown provider: ${provider}`)
              } catch (e) {
                res.statusCode = 500
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ ok: false, error: e?.message || 'Unknown error' }))
              }
            })
            } catch {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ ok: false, error: 'Proxy failure' }))
          }
        })
      },
    },
    ],
  }
})

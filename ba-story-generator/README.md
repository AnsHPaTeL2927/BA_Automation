# BA Story Generator

React + Vite app that turns meeting notes into user stories (Gemini/Claude/ChatGPT) and can list/save pages in Notion.

## Notion (Internal Integration)

1. In Notion: **Settings & members → Connections → Develop or manage integrations → New integration** (type: Internal).
2. Copy the **Integration token**.
3. In the app folder, create or edit `.env` and add:
   ```bash
   NOTION_API_KEY=your_integration_token_here
   ```
4. **Share your hub page with the integration:** open the Notion page that should contain the listed sub-pages and the new story pages, click **⋯ → Add connections**, and select your integration.
5. Set the hub page ID in `src/config.js` as `NOTION_HUB_ID` (the page ID is in the page URL: `notion.so/WorkspaceName-HUB_ID?v=...`). The repo default is an example; replace with your page ID.
6. Restart the dev server (`npm run dev`). When you choose **Scenario 2 — Pick from Notion**, the app will list child pages from your hub and load their content; **Save to Notion** will create new pages under the same hub.

---

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

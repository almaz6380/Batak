// Cloudflare Pages (kahvehane-batak.pages.dev) reicht alles an den Worker „kahvebatak“ (server/) weiter:
// der liefert die App aus (eingepackt mit werkzeug/app-in-worker.js) und betreibt den Online-Server unter /api/.
export default { fetch: (req, env) => env.API.fetch(req) };

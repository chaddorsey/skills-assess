// Plan 032, unit CF4 (docs/completion/032-CF.md): `/` with NO query goes to the simulations page (/alpha/sims/).
// Done here, not in public/_redirects, because a `_redirects` rule for `/` would also catch `/?sim=...` (redirect
// sources match the path only), and `/` with a query is the activity page itself. `/?anything` is passed on
// unchanged to the static index.html.
export const onRequest = (context: { request: Request; next: () => Promise<Response> }): Promise<Response> | Response => {
  const url = new URL(context.request.url);
  if (url.search === "") return new Response(null, { status: 302, headers: { Location: "/alpha/sims/", "Cache-Control": "no-store" } });
  return context.next();
};

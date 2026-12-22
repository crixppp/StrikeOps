interface Env {
  API: Fetcher;
}
export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.API)
    return Response.json(
      { error: "API service binding is unavailable." },
      { status: 503 },
    );
  return env.API.fetch(request);
};

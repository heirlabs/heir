/**
 * WebMCP: expose site tools to AI agents via the browser when Chrome's
 * navigator.modelContext API is available (experimental EPP).
 * @see https://webmachinelearning.github.io/webmcp/
 * @see https://developer.chrome.com/blog/webmcp-epp
 */

export function initWebMcp() {
  if (typeof window === 'undefined' || !navigator.modelContext) {
    return () => {};
  }

  const mc = navigator.modelContext;
  const controller = new AbortController();

  const tools = [
    {
      name: 'heir_navigate',
      description:
        'Navigate the HEIR single-page app to a path (e.g. /builder, /dashboard, /pricing).',
      inputSchema: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description: 'App path beginning with /',
          },
        },
        required: ['path'],
      },
      execute: async ({ path }) => {
        const p = path.startsWith('/') ? path : `/${path}`;
        window.location.assign(p);
        return { ok: true, path: p };
      },
    },
    {
      name: 'heir_open_api_docs',
      description: 'Open the HEIR HTTP API documentation (Swagger UI) in a new browser tab.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => {
        window.open('https://api.heir.es/api/docs', '_blank', 'noopener,noreferrer');
        return { ok: true, url: 'https://api.heir.es/api/docs' };
      },
    },
    {
      name: 'heir_get_api_catalog',
      description: 'Return HEIR API discovery metadata (RFC 9727 catalog URL and OpenAPI spec URL).',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => ({
        catalog: 'https://www.heir.es/.well-known/api-catalog',
        openapi: 'https://api.heir.es/api/docs/openapi.json',
        docs: 'https://api.heir.es/api/docs',
      }),
    },
  ];

  try {
    if (typeof mc.provideContext === 'function') {
      try {
        mc.provideContext({ tools }, { signal: controller.signal });
      } catch {
        mc.provideContext({ tools });
      }
    } else if (typeof mc.registerTool === 'function') {
      for (const tool of tools) {
        try {
          mc.registerTool(tool, { signal: controller.signal });
        } catch {
          mc.registerTool(tool);
        }
      }
    }
  } catch {
    /* API surface varies between Chrome build versions */
  }

  return () => controller.abort();
}

/**
 * Synchronous WebMCP bootstrap for agent scanners (no bundler / no React).
 * Mirrors tool definitions in src/utils/webmcpInit.js.
 * @see https://webmachinelearning.github.io/webmcp/
 */
(function heirWebMcpBootstrap() {
  'use strict';

  function buildTools() {
    return [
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
        execute: async function heirNavigateExecute(_ref) {
          var path = _ref && _ref.path;
          var p = path && String(path).startsWith('/') ? String(path) : '/' + String(path || '');
          window.location.assign(p);
          return { ok: true, path: p };
        },
      },
      {
        name: 'heir_open_api_docs',
        description: 'Open the HEIR HTTP API documentation (Swagger UI) in a new browser tab.',
        inputSchema: { type: 'object', properties: {} },
        execute: async function heirOpenApiDocsExecute() {
          window.open('https://api.heir.es/api/docs', '_blank', 'noopener,noreferrer');
          return { ok: true, url: 'https://api.heir.es/api/docs' };
        },
      },
      {
        name: 'heir_get_api_catalog',
        description:
          'Return HEIR API discovery metadata (RFC 9727 catalog URL and OpenAPI spec URL).',
        inputSchema: { type: 'object', properties: {} },
        execute: async function heirGetApiCatalogExecute() {
          return {
            catalog: 'https://www.heir.es/.well-known/api-catalog',
            openapi: 'https://api.heir.es/api/docs/openapi.json',
            docs: 'https://api.heir.es/api/docs',
          };
        },
      },
    ];
  }

  function tryRegister() {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return false;
    }
    var mc = navigator.modelContext;
    if (!mc) {
      return false;
    }
    var tools = window.__heirWebMcpTools || (window.__heirWebMcpTools = buildTools());
    try {
      if (typeof mc.provideContext === 'function') {
        try {
          mc.provideContext({ tools: tools });
        } catch (_e) {
          mc.provideContext({ tools: tools });
        }
      } else if (typeof mc.registerTool === 'function') {
        for (var i = 0; i < tools.length; i += 1) {
          try {
            mc.registerTool(tools[i]);
          } catch (_e2) {
            mc.registerTool(tools[i]);
          }
        }
      } else {
        return false;
      }
      window.__heirWebMcpRegistered = true;
      return true;
    } catch (_err) {
      return false;
    }
  }

  if (tryRegister()) {
    return;
  }
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      function heirWebMcpDomRetry() {
        tryRegister();
      },
      { once: true },
    );
  }
})();

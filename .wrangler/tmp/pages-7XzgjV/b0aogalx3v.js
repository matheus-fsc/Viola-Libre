// <define:__ROUTES__>
var define_ROUTES_default = {
  version: 1,
  include: ["/*"],
  exclude: [
    "/assets/*",
    "/source/*",
    "/sw.js",
    "/robots.txt",
    "/sitemap.xml",
    "/sitemap-1.xml",
    "/sitemap-2.xml",
    "/sitemap-3.xml",
    "/sitemap-4.xml",
    "/sitemap-5.xml",
    "/llms.txt",
    "/BingSiteAuth.xml",
    "/jslicense.html",
    "/site.webmanifest",
    "/icons.svg",
    "/favicon.ico",
    "/favicon-16x16.png",
    "/favicon-32x32.png",
    "/apple-touch-icon.png",
    "/android-chrome-192x192.png",
    "/android-chrome-512x512.png"
  ]
};

// ../../.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/pages-dev-pipeline.ts
import worker from "/home/math/Dev/wt-site-seo/.wrangler/tmp/pages-7XzgjV/functionsWorker-0.7208278169649.mjs";
import { isRoutingRuleMatch } from "/home/math/.npm/_npx/d77349f55c2be1c0/node_modules/wrangler/templates/pages-dev-util.ts";
export * from "/home/math/Dev/wt-site-seo/.wrangler/tmp/pages-7XzgjV/functionsWorker-0.7208278169649.mjs";
var routes = define_ROUTES_default;
var pages_dev_pipeline_default = {
  fetch(request, env, context) {
    const { pathname } = new URL(request.url);
    for (const exclude of routes.exclude) {
      if (isRoutingRuleMatch(pathname, exclude)) {
        return env.ASSETS.fetch(request);
      }
    }
    for (const include of routes.include) {
      if (isRoutingRuleMatch(pathname, include)) {
        const workerAsHandler = worker;
        if (workerAsHandler.fetch === void 0) {
          throw new TypeError("Entry point missing `fetch` handler");
        }
        return workerAsHandler.fetch(request, env, context);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
export {
  pages_dev_pipeline_default as default
};
//# sourceMappingURL=b0aogalx3v.js.map

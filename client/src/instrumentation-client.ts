// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

const SENSITIVE_KEYS = [
  "filename",
  "fileName",
  "filePath",
  "path",
  "file",
  "blob",
  "buffer",
  "arrayBuffer",
  "content",
  "raw",
  "rawData",
  "parsedData",
  "records",
  "rows",
  "values",
  "headers",
  "cookies",
  "authorization",
  "token",
  "query",
  "sql",
  "coordinates",
  "geometry",
  "email",
  "subject",
  "messageBody",
  "accountId",
  "transaction",
  "amount",
  "balance"
];

function sanitizeObject(obj: any, depth = 0): any {
  if (depth > 5 || !obj || typeof obj !== "object") return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item, depth + 1));
  }

  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.includes(key) || SENSITIVE_KEYS.includes(key.toLowerCase())) {
      sanitized[key] = "[REDACTED]";
    } else {
      sanitized[key] = sanitizeObject(value, depth + 1);
    }
  }
  return sanitized;
}

Sentry.init({
  dsn: "https://7a14c5fb9a98ecbd5c492ddcebe6d5ef@o4511664489431040.ingest.us.sentry.io/4511664621879296",
  tracesSampleRate: 1,
  sendDefaultPii: false,
  
  beforeSend(event) {
    if (event.request) {
      if (event.request.cookies) delete event.request.cookies;
      if (event.request.headers?.authorization) delete event.request.headers.authorization;
      if (event.request.url) {
        try {
          const urlObj = new URL(event.request.url);
          urlObj.search = "";
          urlObj.hash = "";
          event.request.url = urlObj.toString();
        } catch {
          // ignore invalid url
        }
      }
    }
    
    // Scrub sensitive context or extra data
    if (event.extra) {
      event.extra = sanitizeObject(event.extra);
    }
    if (event.contexts) {
      event.contexts = sanitizeObject(event.contexts);
    }

    return event;
  },

  beforeBreadcrumb(breadcrumb, hint) {
    // Drop navigation breadcrumbs with private queries
    if (breadcrumb.category === "navigation" && breadcrumb.data?.to) {
      try {
        const urlStr = breadcrumb.data.to as string;
        if (urlStr.includes("?")) {
           breadcrumb.data.to = urlStr.split("?")[0];
        }
      } catch {}
    }
    
    // Drop console logs containing potentially sensitive parsing output
    if (breadcrumb.category === "console") {
       return null;
    }
    
    return breadcrumb;
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

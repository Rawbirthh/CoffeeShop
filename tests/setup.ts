import "@testing-library/jest-dom/vitest";

// Test-only dummy environment. These values exist so pure unit tests
// (auth, validation) can run without your real .env or database.
// They are never used by the app itself.
process.env.JWT_SECRET ??= "test-only-dummy-secret-at-least-32-bytes";
process.env.JWT_ISSUER ??= "coffeeshop";
process.env.JWT_AUDIENCE ??= "coffeeshop-admin";
process.env.DATABASE_URL ??= "mysql://root:@127.0.0.1:3309/coffeeshop_test";

// jsdom does not implement IntersectionObserver; motion's whileInView uses it.
class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

globalThis.IntersectionObserver ??= MockIntersectionObserver as unknown as typeof IntersectionObserver;

// motion/react reduced-motion checks may use matchMedia in jsdom.
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  window.matchMedia = ((query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return false;
      },
    }) as MediaQueryList) as typeof window.matchMedia;
}

import "@testing-library/jest-dom/vitest";

// Test-only dummy environment. These values exist so pure unit tests
// (auth, validation) can run without your real .env or database.
// They are never used by the app itself.
process.env.JWT_SECRET ??= "test-only-dummy-secret-at-least-32-bytes";
process.env.JWT_ISSUER ??= "coffeeshop";
process.env.JWT_AUDIENCE ??= "coffeeshop-admin";
process.env.DATABASE_URL ??= "mysql://root:@127.0.0.1:3309/coffeeshop_test";

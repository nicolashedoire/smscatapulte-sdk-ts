# Changelog

## 0.1.1

- Encode SMS IDs as a single URL segment and reject empty or navigation-only IDs.
- Validate base URLs and timeouts before sending requests; normalize trailing slashes.
- Preserve detailed API errors and distinguish malformed responses from network errors.
- Derive the SDK User-Agent version from package.json at build time.
- Resolve the matching TypeScript declarations for ESM and CommonJS consumers.
- Add ESM/CommonJS regression coverage and usage documentation.

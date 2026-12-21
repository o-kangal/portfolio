# Security Policy

## Reporting a vulnerability

Please report vulnerabilities **privately**, through GitHub: on the repository's **Security** tab, choose **Report a vulnerability** ([private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)). Do not open a public issue or pull request for a vulnerability before it is fixed.

Include what you found, how to reproduce it, the version or commit, and the impact you see. You will get an acknowledgement within 7 days and a first assessment within 14 days. Once a fix is released, the advisory is published with credit to you, unless you prefer otherwise.

## Scope

okangal.com is a static site with two small, read-only Cloudflare Pages Functions (markdown negotiation and a public MCP endpoint). It has no accounts, forms or database, sets no cookies and collects only cookieless statistics through Cloudflare Web Analytics.

In scope:

- Script injection or HTML injection through content, the markdown versions, the MCP endpoint or the WebMCP tools, and ways around the Content Security Policy.
- A Function that can be made to write anything, reach anything but published content, call other origins, or run on paths it was not meant for.
- Personal data appearing where the site promises it does not, for example the phone number anywhere but the CV PDF.
- Missing or wrong security headers on served pages, and the supply chain: dependencies, GitHub Actions and the deploy pipeline.

Out of scope: issues in dependencies without an effect on okangal.com (report those upstream), and missing hardening without a concrete attack.

## Supported versions

Only the latest release (and `main`) receives security fixes.

## For maintainers

Checks that run on every change: gitleaks (`gitleaks git --config .gitleaks.toml`), zizmor over the workflows, CodeQL, `pnpm audit`.

---
role: Full-Stack Developer
organization: Softtech
location: Istanbul, Türkiye
start: 2022-12
end: 2026-10
---

Moved a bank's legacy screens, from multi-step account opening wizards to approval flows, onto a micro-frontend platform built with Vue and TypeScript.

Approval screens had to embed other teams' screens in iframes and still read the shell's session. Together with the engineer who built the shell, I designed a signed `postMessage` layer that every embedded screen on the platform could rely on.

On the backend, I moved legacy services to Spring Boot microservices, which let the team retire end-of-life on-premise servers. I wrote REST services with JUnit and Mockito tests, worked across PostgreSQL, MySQL and MongoDB, and set up Docker development environments for the CI/CD pipeline. Later I evaluated AI agent workflows and tool calling for the team's daily work.

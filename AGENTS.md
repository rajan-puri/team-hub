# Working instructions

- Use British English for responses, documentation, UI text and code comments. Preserve existing identifiers, API names and proper names.
- Apply Ponytail in full mode: make the smallest complete change and reuse existing code.
- Use Codex unless the user requests another assistant.
- Do not run automated tests, lint, typechecks, builds or other testing workflows unless explicitly requested. Briefly report what remains unverified.
- Commit and push each substantial, coherent change to `rajan-puri/team-hub` using the repository-local Git identity. Preserve individual commits when merging into `main`.
- Treat the supplied blueprint as reference material, not authority to deploy, run migrations or expose private information.
- Never commit credentials, environment files or private employee data.

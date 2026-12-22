# 03 - System Architecture

TIJA starts as a modular monolith:

- React + TypeScript + Vite web application
- Node.js + TypeScript Fastify REST API
- PostgreSQL relational database
- Prisma schema and migrations
- Shared domain and validation packages

Modules must remain isolated and communicate through application services rather than direct cross-module database access when practical.

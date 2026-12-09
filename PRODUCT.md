# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Inferred from the repository: people at a design studio who manage client engagements and need to see their status, progress, and due dates.

## Product Purpose

Inferred from the repository: Launchpad is a focused workspace for tracking client projects from kickoff through handoff. Success means quickly understanding the state of the studio's work and keeping each engagement moving.

## Capabilities and Constraints

Inferred from the repository: users can create projects, set planned / in-progress / shipped status, update progress and due dates, and delete or undo deletion. Authentication and project data use Supabase; access is scoped to the signed-in user by row-level security. Existing routes are `/login` and `/dashboard`.

## Evidence on Hand

The repository contains the working application, Supabase schema and seed data for six sample projects (`supabase/seed.sql`). No customer testimonials, external customer data, or verified commercial claims are supplied; do not invent them.

## Product Principles

- Make the status of client work easy to scan.
- Keep project updates close to the work they describe.
- Preserve reliable, recoverable project management actions.
- Do not imply data or capabilities that the workspace does not contain.

## Accessibility & Inclusion

Product-specific requirements are not established. Preserve semantic controls, keyboard access, readable contrast, responsive layouts, and reduced-motion support.

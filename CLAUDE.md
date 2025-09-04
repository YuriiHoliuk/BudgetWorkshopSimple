# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development
```bash
npm run dev          # Start development server at port 5000
npm run build        # Build for production (Vite + esbuild)
npm start            # Run production server
npm run check        # Run TypeScript type checking
npm run db:push      # Push database schema changes with Drizzle
```

## Architecture

### Stack
- **Frontend**: React with TypeScript, Vite, TailwindCSS, shadcn/ui components
- **Backend**: Express.js with TypeScript, server-side rendering in development
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: Wouter (client), Express (API)
- **State Management**: TanStack Query for server state

### Project Structure
- `/client/src/` - React frontend application
  - `components/` - React components including shadcn/ui components
  - `pages/` - Route components
  - `hooks/` - Custom React hooks
  - `lib/` - Utilities and configuration
- `/server/` - Express backend
  - `index.ts` - Server entry point
  - `routes.ts` - API routes definition
  - `storage.ts` - Database abstraction layer
  - `db.ts` - Database connection
- `/shared/` - Shared code between client and server
  - `schema.ts` - Database schema and Zod validation schemas

### Key Features
- Budget management with allocation tracking
- Income tracking with allocation to budgets
- Transaction recording (expenses/income)
- Dashboard statistics and overview
- Real-time budget health monitoring

### API Endpoints
- `GET/POST /api/budgets` - Budget CRUD operations
- `PATCH /api/budgets/:id/allocate` - Update budget allocation
- `GET/POST /api/transactions` - Transaction management
- `GET/POST /api/incomes` - Income tracking
- `GET /api/dashboard/stats` - Dashboard statistics

### Database Schema
- `budgets` - Budget categories with limits and tracking
- `transactions` - Expense and income transactions
- `incomes` - Income records with allocation tracking

### Path Aliases
- `@/` → `./client/src/`
- `@shared/` → `./shared/`
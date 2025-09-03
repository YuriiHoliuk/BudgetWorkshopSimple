# Replit.md - Budget Tracker Application

## Overview

This is a full-stack budget tracking web application built with React and Express.js. The application allows users to manage their personal finances by creating budgets, tracking expenses, and monitoring income allocation. Users can create different types of budgets (monthly, yearly, one-time), add income sources, track expenses against budgets, and view comprehensive financial dashboards with real-time statistics.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Library**: Radix UI primitives with shadcn/ui components for consistent design system
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Design System**: Pre-built component library with consistent styling and behavior patterns

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL support
- **Schema Validation**: Zod schemas for request/response validation
- **Storage Layer**: Abstracted storage interface with in-memory implementation for development
- **API Design**: RESTful endpoints following standard HTTP conventions
- **Development Server**: Hot module replacement via Vite integration

### Database Schema
- **Budgets Table**: Stores budget information with name, type (monthly/yearly/one-time), spending limits, allocated amounts, and spent tracking
- **Transactions Table**: Records all financial transactions linked to specific budgets with amount, description, and date
- **Incomes Table**: Tracks income sources with allocation tracking for budget distribution
- **Relationships**: Foreign key relationships between transactions and budgets for data integrity

### Data Storage Strategy
The application uses a layered storage approach:
- **Interface Layer**: IStorage interface defining all data operations
- **Implementation Layer**: MemStorage class for in-memory development storage
- **Production Ready**: Configured for PostgreSQL via Neon Database with Drizzle ORM
- **Migration Support**: Database migrations handled through Drizzle Kit

### API Structure
RESTful API endpoints organized by resource:
- **Budget Management**: CRUD operations for budget creation, updates, and allocation
- **Transaction Tracking**: Expense and income transaction management
- **Income Sources**: Income creation and allocation tracking
- **Dashboard Statistics**: Aggregated financial data for overview displays

### Component Architecture
- **Page Components**: Top-level route components (Dashboard, NotFound)
- **Feature Components**: Business logic components (BudgetCard, ExpenseModal, AllocationModal)
- **UI Components**: Reusable design system components from shadcn/ui
- **Layout Components**: Structural components for consistent page layouts

### State Management Strategy
- **Server State**: TanStack Query for API data fetching, caching, and synchronization
- **Local State**: React useState for component-level state management
- **Form State**: React Hook Form for complex form handling with validation
- **Global State**: Minimal global state, primarily handled through React Query cache

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL database connectivity for production deployment
- **drizzle-orm & drizzle-kit**: Type-safe database ORM and migration tooling
- **@tanstack/react-query**: Server state management and data fetching
- **react-hook-form & @hookform/resolvers**: Form handling with validation integration
- **zod & drizzle-zod**: Runtime type validation and schema generation

### UI and Styling Dependencies
- **@radix-ui/***: Comprehensive set of unstyled, accessible UI primitives
- **tailwindcss**: Utility-first CSS framework for responsive design
- **class-variance-authority**: Utility for creating variant-based component APIs
- **clsx**: Conditional className utility for dynamic styling

### Development and Build Tools
- **vite**: Fast development server and production build tool
- **typescript**: Static type checking for enhanced developer experience
- **@replit/vite-plugin-***: Replit-specific development enhancements
- **wouter**: Lightweight routing library for single-page application navigation

### Utility Libraries
- **date-fns**: Date manipulation and formatting utilities
- **nanoid**: Unique ID generation for client-side operations
- **cmdk**: Command palette component for enhanced user interactions
- **embla-carousel-react**: Carousel component for enhanced UI interactions
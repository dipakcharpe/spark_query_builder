# Query Builder Application

## Overview

This is a full-stack web application for building and generating PySpark queries through a user-friendly interface. The application allows users to connect to various data sources (databases, files, cloud services), select columns, apply transformations, and generate production-ready PySpark code. It features a step-by-step wizard interface that guides users through the query building process.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built as a React Single Page Application (SPA) using:
- **React 18** with TypeScript for type safety and modern React patterns
- **Vite** as the build tool for fast development and optimized production builds
- **Wouter** for lightweight client-side routing instead of React Router
- **TanStack Query** for server state management, caching, and API interactions
- **Tailwind CSS** with **shadcn/ui** component library for consistent, accessible UI components
- **React Hook Form** with Zod validation for form handling and data validation

The application follows a component-based architecture with:
- Step-based wizard interface for query building
- Reusable UI components from shadcn/ui
- Custom hooks for business logic
- Centralized API client with error handling

### Backend Architecture
The backend is an Express.js REST API server with:
- **Express.js** for HTTP server and routing
- **TypeScript** for type safety across the entire stack
- **In-memory storage** for development (designed to be easily replaced with database storage)
- RESTful API endpoints following standard HTTP conventions
- Middleware for logging, error handling, and request processing

The server architecture includes:
- Route handlers for CRUD operations on query projects
- Storage abstraction layer for easy database integration
- Request validation using Zod schemas
- Comprehensive error handling and logging

### Data Storage Solutions
Currently uses an in-memory storage implementation with:
- **Drizzle ORM** configured for PostgreSQL (ready for database integration)
- **Neon Database** serverless PostgreSQL setup
- Type-safe database schemas using Drizzle and Zod
- Migration support through Drizzle Kit

The storage layer is abstracted through an interface, making it easy to switch from memory storage to actual database persistence.

### Development and Build Pipeline
- **Vite** for frontend development with HMR and optimized builds
- **TypeScript** compilation and type checking
- **ESBuild** for backend bundling in production
- **PostCSS** with Tailwind for CSS processing
- Development server with API proxy configuration

### Query Generation Engine
The application includes a sophisticated PySpark code generation system that:
- Supports multiple data source types (databases, files, cloud services)
- Generates connection-specific Spark configurations
- Handles column selection and aliasing
- Applies user-defined transformations (filters, joins, aggregations)
- Produces production-ready, formatted PySpark code

## External Dependencies

### Database and ORM
- **@neondatabase/serverless** - Serverless PostgreSQL database connection
- **drizzle-orm** - Type-safe ORM for database operations
- **drizzle-zod** - Integration between Drizzle and Zod for schema validation
- **connect-pg-simple** - PostgreSQL session store for Express

### UI and Frontend Libraries
- **@radix-ui/react-*** - Primitive components for building accessible UI
- **@tanstack/react-query** - Server state management and caching
- **@hookform/resolvers** - Validation resolvers for React Hook Form
- **class-variance-authority** - Utility for managing component variants
- **cmdk** - Command palette and search functionality
- **embla-carousel-react** - Carousel/slider components
- **date-fns** - Date manipulation and formatting

### Development and Build Tools
- **@vitejs/plugin-react** - Vite plugin for React support
- **@replit/vite-plugin-runtime-error-modal** - Development error overlay
- **@replit/vite-plugin-cartographer** - Replit-specific development tools
- **tsx** - TypeScript execution for development server
- **esbuild** - Fast JavaScript bundler for production builds

### Styling and Icons
- **tailwindcss** - Utility-first CSS framework
- **lucide-react** - Icon library
- **clsx** and **tailwind-merge** - Conditional class name utilities

### Utilities and Validation
- **zod** - Schema validation and type inference
- **nanoid** - Unique ID generation
- **wouter** - Lightweight routing library
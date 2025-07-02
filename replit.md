# replit.md

## Overview

This is a D&D AR Quest application - an immersive augmented reality GPS-based game that brings Dungeons & Dragons 3.5 edition to the real world. Players create characters, explore locations, fight monsters, craft items, and build guilds using real-world GPS coordinates. The application combines classic D&D mechanics with modern location-based gameplay.

## System Architecture

The application follows a monorepo structure with a full-stack TypeScript implementation:

### Frontend Architecture
- **Framework**: React with TypeScript using Vite for development and building
- **Styling**: TailwindCSS with custom RPG-themed design system
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **State Management**: TanStack Query (React Query) for server state
- **Routing**: Wouter for client-side routing
- **Form Handling**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ESM modules
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Authentication**: Replit Auth with OpenID Connect
- **Session Management**: Express sessions with PostgreSQL storage
- **Real-time Communication**: WebSocket server for live multiplayer features

### Database Architecture
- **Database**: PostgreSQL (configured for Neon serverless)
- **ORM**: Drizzle ORM with type-safe schema definitions
- **Migrations**: Managed through Drizzle Kit
- **Schema Location**: Shared schema definitions in `/shared/schema.ts`

## Key Components

### Authentication System
- Uses Replit's OpenID Connect authentication
- Session-based authentication with PostgreSQL session store
- Middleware for protecting API routes
- User profile management with first/last name and profile images

### Game Engine
- **Character System**: Full D&D 3.5 character creation with races, classes, and abilities
- **Location System**: GPS-based real-world coordinate tracking
- **Combat System**: Turn-based combat with D&D 3.5 rules implementation
- **Crafting System**: Multi-skill crafting (smithing, alchemy, cooking, tailoring, enchanting)
- **Quest System**: Dynamic quest generation and progress tracking
- **Guild System**: Player organizations with member management
- **Party System**: Group formation for cooperative gameplay

### Real-time Features
- WebSocket connections for live multiplayer interaction
- Location updates and player movement tracking
- Chat systems for parties and guilds
- Combat action broadcasting

### Mobile-First Design
- Responsive design optimized for mobile devices
- Touch-friendly interface elements
- GPS integration for location tracking
- Camera integration for AR features

## Data Flow

1. **Authentication Flow**: Users authenticate through Replit Auth, creating/updating user records
2. **Character Selection**: Players select or create D&D characters with full stat management
3. **Location Tracking**: GPS coordinates are tracked and used to spawn entities and enable interactions
4. **Game Loop**: Players interact with nearby monsters, resources, and other players
5. **Real-time Updates**: WebSocket connections handle live updates for multiplayer interactions
6. **Data Persistence**: All game state persists to PostgreSQL through Drizzle ORM

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL connection for Neon database
- **drizzle-orm**: Type-safe database ORM
- **@tanstack/react-query**: Server state management
- **@radix-ui/**: Accessible UI primitive components
- **react-hook-form**: Form validation and handling
- **zod**: Runtime type validation
- **express**: Node.js web framework
- **passport**: Authentication middleware

### Development Dependencies
- **vite**: Frontend build tool and dev server
- **typescript**: Type safety across the application
- **tailwindcss**: Utility-first CSS framework
- **drizzle-kit**: Database migration management

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Development error handling
- **@replit/vite-plugin-cartographer**: Replit development integration

## Deployment Strategy

### Development Environment
- Vite development server for frontend with HMR
- tsx for running TypeScript server files
- Development-specific error overlays and debugging tools

### Production Build
- Frontend: Vite builds optimized bundle to `dist/public`
- Backend: esbuild compiles server to ESM bundle in `dist/`
- Single production server serves both API and static files

### Database Management
- Database schema managed through Drizzle migrations
- Environment-based configuration for database connections
- Automatic table creation for session storage

### Environment Configuration
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Express session encryption key
- `REPLIT_DOMAINS`: Allowed domains for Replit Auth
- `ISSUER_URL`: OpenID Connect issuer endpoint

## Changelog

```
Changelog:
- July 02, 2025. Initial setup
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```
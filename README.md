# QuickBook Connect

A full-stack web application for finding and booking reliable local service providers in Pakistan. Built as a Final Year Project.

**Developed by:** Amna Sabahat

## Overview

QuickBook Connect is a platform that bridges the gap between customers and local service providers. Users can browse services, book appointments, and manage their bookings — while service providers can list their offerings and manage client requests through a dedicated dashboard.

## Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS
- **UI Components:** shadcn/ui (Radix UI primitives)
- **Routing:** React Router DOM v6
- **State Management:** TanStack React Query
- **Backend & Database:** Supabase (PostgreSQL, Auth, Storage)
- **Build Tool:** Vite
- **Form Handling:** React Hook Form + Zod validation
- **Charts:** Recharts
- **Animations:** Framer Motion

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm

### Installation

```bash
# Clone the repository
git clone <repository-url>

# Navigate to the project directory
cd quickbook-connect

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be running at `http://localhost:8080`.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests |

## Project Structure

```
quickbook-connect/
├── public/               # Static assets
├── src/
│   ├── components/       # Reusable UI components
│   │   ├── layout/       # Header, Footer, Layout
│   │   ├── services/     # Service-related components
│   │   └── ui/           # shadcn/ui components
│   ├── contexts/         # React context providers
│   ├── hooks/            # Custom React hooks
│   ├── integrations/     # Third-party integrations (Supabase)
│   ├── lib/              # Utility functions
│   ├── pages/            # Page components
│   └── test/             # Test setup and utilities
├── supabase/             # Database migrations and config
└── [config files]
```

## Features

- User authentication (sign up, sign in, password reset)
- Browse and search local service providers
- Service provider profiles and listings
- Booking management system
- Provider dashboard for managing services
- Responsive design for mobile and desktop
- Category-based service filtering

## Environment Variables

Create a `.env` file in the root directory with the following:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## License

This project is part of an academic Final Year Project.

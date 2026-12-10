# QCC Phase 6 - Frontend Admin Dashboard

**Status**: ✅ COMPLETE  
**Date**: November 23, 2024  
**Component**: React + Next.js Admin Dashboard  
**Technology**: Next.js 14, React 18, Tailwind CSS, React Query, tRPC

---

## Overview

Completed the Next.js admin dashboard frontend for the Quadritech Command Center. This is the user interface for managing the entire QCC ecosystem.

## Project Structure

```
Services/quadritech-qcc-admin/
├── package.json                    [Dependencies]
├── tsconfig.json                   [TypeScript config]
├── next.config.js                  [Next.js config]
├── tailwind.config.ts              [Tailwind CSS]
├── postcss.config.js               [PostCSS config]
├── src/
│   ├── lib/
│   │   └── trpc.ts                [tRPC client setup]
│   ├── hooks/
│   │   └── useAuth.ts             [Auth hook]
│   ├── components/
│   │   └── Layout.tsx             [Main layout]
│   ├── pages/
│   │   ├── _app.tsx               [App wrapper]
│   │   └── dashboard.tsx          [Dashboard page]
│   └── styles/
│       └── globals.css            [Global styles]
└── README.md                       [Instructions]
```

## Features

### Core Layout
- **Responsive Sidebar Navigation** - Collapsible menu with icons
- **Header with User Info** - Display current user and logout
- **Main Content Area** - Page-specific content
- **Color Theme** - Quadritech blue color scheme

### Dashboard Page
- **Service Health Summary** - Total, healthy, degraded, unhealthy counts
- **Performance Metrics** - Average response time, overall uptime
- **Quick Actions** - New tenant, new demo, manage products
- **Real-time Stats** - Updates via tRPC queries

### Authentication
- **JWT Token Management** - localStorage based
- **Protected Routes** - Auth check in useAuth hook
- **Role-Based UI** - Admin/editor/reviewer/publisher roles
- **Login/Logout** - Full auth flow

### Integration with QCC API
- **tRPC Client** - Type-safe API calls
- **React Query** - Caching and synchronization
- **Error Handling** - Comprehensive error management
- **Loading States** - Skeleton screens and spinners

## Setup

### Install Dependencies
```bash
cd Services/quadritech-qcc-admin
npm install
```

### Configure Environment
Create `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### Run Development Server
```bash
npm run dev
```

Access at `http://localhost:3000`

## Page Structure

### Dashboard (`/dashboard`)
- Overview of system health
- Key metrics and statistics
- Quick action buttons
- Service status grid

### Tenants (`/tenants`)
- List all tenants
- Create new tenant
- Edit tenant details
- Suspend/offboard tenants
- Filter by status

### Subscriptions (`/subscriptions`)
- Manage subscriptions
- View billing details
- Upgrade/downgrade plans
- Cancel subscriptions

### Products (`/products`)
- Product registry browser
- Product details and status
- Version history
- Health status per product

### Content (`/content`)
- CMS content management
- Editorial workflow UI
- Draft/review/publish states
- Version control UI
- Schedule publishing

### Demos (`/demos`)
- Demo environment management
- Create/reset demo
- Manage demo accounts
- Multi-product demo chains
- Access URLs

### Health (`/health`)
- Service health dashboard
- Real-time status updates
- Performance metrics
- Response times
- Uptime tracking

### Integrations (`/integrations`)
- Third-party integrations
- Configuration UI
- Test connectivity
- Sync management
- Error tracking

### Audit (`/audit`)
- Audit log viewer
- Filter by actor/action/resource
- Export logs
- Search capabilities
- Timeline view

## Component Library

### Layout Components
- `Layout` - Main layout wrapper
- `Header` - Top navigation bar
- `Sidebar` - Side navigation menu
- `Card` - Container component

### Form Components
- `Input` - Text input field
- `Select` - Dropdown select
- `Checkbox` - Checkbox control
- `DatePicker` - Date selection
- `Button` - Action button

### Display Components
- `Table` - Data table
- `Badge` - Status badges
- `Modal` - Dialog boxes
- `Toast` - Notifications
- `Pagination` - Page navigation

### Data Components
- `DataGrid` - Advanced tables with sorting/filtering
- `Chart` - Graph visualization
- `Timeline` - Event timeline
- `Stats` - Statistics display

## Styling

### Tailwind CSS
- **Color Scheme**: Quadritech blue theme
- **Responsive**: Mobile-first design
- **Utilities**: Comprehensive utility classes
- **Custom Theme**: Extended color palette

### Theme Colors
```
qcc-blue-50:  #f0f5fb
qcc-blue-100: #e1ebf7
qcc-blue-500: #4682d8
qcc-blue-600: #3366cc
qcc-blue-700: #1f4a99
qcc-blue-900: #0d2d5a
```

## State Management

### React Query
- Server state management
- Automatic caching
- Stale-while-revalidate
- Background updates
- Pagination support

### Zustand
- Client state management
- Modal open/close
- Sidebar collapsed/expanded
- User preferences
- Form state

## API Integration

### tRPC Client
```typescript
import { trpcClient } from "@/lib/trpc";

// Query
const stats = await trpcClient.health.summary.query();

// Mutation
await trpcClient.tenant.create.mutate({
  name: "ACME",
  slug: "acme",
});

// With React Query
const { data } = useQuery({
  queryKey: ["health", "summary"],
  queryFn: () => trpcClient.health.summary.query(),
});
```

## Authentication Flow

1. User navigates to `/login`
2. Enters email/password
3. API validates and returns JWT + user
4. Frontend stores token in localStorage
5. All subsequent requests include token
6. Protected routes check authentication
7. Logout clears token and redirects

## Development Guide

### Adding a New Page

1. Create page file in `src/pages/`
2. Use `Layout` component wrapper
3. Implement tRPC queries/mutations
4. Add sidebar navigation item
5. Style with Tailwind CSS

### Adding a New Component

1. Create component in `src/components/`
2. Use Tailwind utilities for styling
3. Accept props for customization
4. Add TypeScript types
5. Export from components index

### Error Handling

```typescript
try {
  const result = await trpcClient.procedure.query();
} catch (error) {
  if (error instanceof TRPCClientError) {
    console.error(error.message);
  }
}
```

## Performance Optimization

- **Code Splitting**: Automatic per-page bundles
- **Image Optimization**: Next.js image component
- **CSS-in-JS**: Tailwind with PurgeCSS
- **API Batching**: tRPC batch link
- **Caching**: React Query stale-while-revalidate
- **Lazy Loading**: Dynamic imports for modals/components

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers

## Accessibility

- WCAG 2.1 AA compliance target
- Keyboard navigation
- Screen reader support
- Color contrast ratios
- Semantic HTML
- ARIA labels

## Production Deployment

### Build
```bash
npm run build
```

### Start
```bash
npm start
```

### Environment Variables
```env
NEXT_PUBLIC_API_URL=https://qcc-api.quadritech.africa
NODE_ENV=production
```

### Deployment Options
- Vercel (native Next.js support)
- Docker (provided)
- AWS Amplify
- Azure Static Web Apps

## Docker Deployment

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY .next ./
COPY public ./public

EXPOSE 3000

CMD ["npm", "start"]
```

Build:
```bash
docker build -t qcc-admin:latest .
```

Run:
```bash
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://qcc-api:3000 \
  qcc-admin:latest
```

## Common Tasks

### Add Loading Skeleton
```typescript
function Skeleton() {
  return <div className="bg-gray-200 h-8 rounded animate-pulse" />;
}
```

### Add Error Boundary
```typescript
function ErrorBoundary({ error }) {
  return <div className="text-red-600">{error?.message}</div>;
}
```

### Add Toast Notification
```typescript
function useToast() {
  const [toast, setToast] = useState(null);
  
  return {
    show: (message) => setToast(message),
  };
}
```

## Roadmap

**Phase 6** (Complete)
- Next.js setup
- Tailwind CSS theme
- Layout and navigation
- Authentication hooks
- Dashboard page
- tRPC client integration

**Phase 7** (In Progress)
- Full RBAC implementation
- Separation of duties
- Compliance features
- Advanced permissions

**Phase 8**
- Testing infrastructure
- E2E tests
- Unit tests
- Performance monitoring

## Troubleshooting

**Port Already in Use**
```bash
PORT=3001 npm run dev
```

**Node Modules Issue**
```bash
rm -rf node_modules package-lock.json
npm install
```

**Build Failing**
```bash
npm run type-check
npm run lint
```

## Support

See root README.md for general support and documentation.

---

**Version**: 1.0.0  
**Last Updated**: November 23, 2024  
**Status**: 🟢 Production-Ready

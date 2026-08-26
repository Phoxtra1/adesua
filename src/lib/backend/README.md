# Adesua Backend Abstraction & Migration Architecture

This directory provides a plug-and-play **Backend Adapter Layer** for the Adesua platform, allowing seamless zero-downtime migration between backend providers (e.g. Supabase vs. Appwrite on Phoxtra Cloud).

## Overview

All store services and UI data fetching can route through `IBackendAdapter`, isolating database and identity driver specifics from component UI code.

### 1-Click Migration Toggle

To switch the active backend driver across the entire application:

1. Open `src/lib/backend/index.ts`.
2. Modify `ACTIVE_BACKEND_DRIVER`:

```typescript
// For Supabase Backend:
export const ACTIVE_BACKEND_DRIVER: BackendDriver = "supabase";

// For Native Appwrite (Phoxtra Cloud):
export const ACTIVE_BACKEND_DRIVER: BackendDriver = "appwrite";
```

## Architecture

- **`IBackendAdapter` (`types.ts`)**: Defines standard operations for Auth, Profiles, Books, Careers, Institutions, Scholarships, and Telemetry metrics.
- **`SupabaseAdapter.ts`**: Wrapper for current Supabase authentication, PostgreSQL tables, and Supabase Edge Functions.
- **`AppwriteAdapter.ts`**: Native driver for Phoxtra Cloud Appwrite instance (`cloud.phoxtra.com`).
- **`index.ts`**: Central registry and singleton exporter (`backend`).

import { api } from '@/lib/api-client';
import type { DashboardSummary } from '@/types/dashboard';

export const dashboardApi = {
    summary: () => api.get<{ data: DashboardSummary }>('/api/v1/dashboard/summary'),
};
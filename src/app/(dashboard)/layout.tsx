'use client';

import { DashboardLayout } from '@/components/layout';
import { ReactNode } from 'react';

export default function DashboardLayoutWrapper({ children }: { children: ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
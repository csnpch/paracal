import { useId, type ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

export type SaveRotation = (updates: import('../../services/api').DailyRotationUpdate) => Promise<void>;

/** One card per concern on the Daily Rotation tab. */
export function SettingsCard({ title, description, children }: { title: string; description?: ReactNode; children: ReactNode }) {
  const headingId = useId();
  return <Card role="region" aria-labelledby={headingId} className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600">
    <CardHeader className="pb-4"><CardTitle id={headingId} className="text-lg">{title}</CardTitle>
      {description && <p className="text-sm text-gray-500 dark:text-gray-300">{description}</p>}</CardHeader>
    <CardContent className="space-y-4">{children}</CardContent>
  </Card>;
}

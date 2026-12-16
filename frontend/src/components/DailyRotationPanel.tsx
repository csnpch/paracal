import type { DailyRotationSettings } from '../services/api';
import { CurrentLeaderCard } from './daily-rotation/CurrentLeaderCard';
import { NotificationCard } from './daily-rotation/NotificationCard';
import { PauseCard } from './daily-rotation/PauseCard';
import { QueueCard } from './daily-rotation/QueueCard';
import type { SaveRotation } from './daily-rotation/SettingsCard';

/** Left column: who leads. Right column: when meetings pause and how Teams is told. */
export function DailyRotationPanel(props: { settings: DailyRotationSettings; onSave: SaveRotation; saving: boolean }) {
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
    <div className="space-y-4"><CurrentLeaderCard {...props} /><QueueCard {...props} /></div>
    <div className="space-y-4"><PauseCard {...props} /><NotificationCard {...props} /></div>
  </div>;
}

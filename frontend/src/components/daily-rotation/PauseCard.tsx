import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { DailyRotationSettings } from '../../services/api';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { SettingsCard, type SaveRotation } from './SettingsCard';

export function PauseCard({ settings, onSave, saving }: { settings: DailyRotationSettings; onSave: SaveRotation; saving: boolean }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const periods = settings.pausedPeriods ?? [];
  const saved = periods.map(p => `${p.startDate}/${p.endDate}`).join();
  useEffect(() => { setStartDate(''); setEndDate(''); }, [saved]);
  // Finished periods stay stored but are no longer worth showing.
  const upcoming = periods.filter(p => p.endDate >= settings.currentWeekStart);
  const reversed = !!startDate && !!endDate && endDate < startDate;
  return <SettingsCard title="พัก daily meeting" description="ช่วงที่พักจะไม่แจ้งเตือนและไม่นับคิว คนถัดไปจะได้นำเมื่อกลับมา">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-2"><Label htmlFor="pause-start">ตั้งแต่วันที่</Label>
        <Input id="pause-start" type="date" value={startDate} min={settings.currentWeekStart} disabled={saving} onChange={e => setStartDate(e.target.value)} /></div>
      <div className="space-y-2"><Label htmlFor="pause-end">ถึงวันที่</Label>
        <Input id="pause-end" type="date" value={endDate} min={startDate || settings.currentWeekStart} disabled={saving} onChange={e => setEndDate(e.target.value)} /></div>
    </div>
    {reversed && <p role="alert" className="text-sm text-amber-600 dark:text-amber-300">วันสิ้นสุดต้องไม่ก่อนวันเริ่ม</p>}
    <Button className="w-full" variant="outline" disabled={saving || !startDate || !endDate || reversed}
      onClick={() => void onSave({ pausedPeriods: [...periods, { startDate, endDate }] })}>เพิ่มช่วงพัก</Button>
    {upcoming.length > 0 && <ul className="space-y-2 text-sm border-t border-gray-200 dark:border-gray-600 pt-4">
      {upcoming.map(period => {
        const label = `${period.startDate} – ${period.endDate}`;
        return <li key={label} className="flex items-center justify-between gap-3"><span className="tabular-nums">{label}</span>
          <Button size="sm" variant="ghost" aria-label={`ลบช่วงพัก ${label}`} disabled={saving} onClick={() => void onSave({ pausedPeriods: periods.filter(p => p !== period) })}><Trash2 className="h-4 w-4 text-red-500" /></Button>
        </li>;
      })}
    </ul>}
  </SettingsCard>;
}

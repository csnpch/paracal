import { useEffect, useState } from 'react';
import type { DailyRotationSettings } from '../../services/api';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { SettingsCard, type SaveRotation } from './SettingsCard';

export function CurrentLeaderCard({ settings, onSave, saving }: { settings: DailyRotationSettings; onSave: SaveRotation; saving: boolean }) {
  const saved = settings.currentLeaderEmployeeId?.toString() ?? '';
  const [leader, setLeader] = useState(saved);
  useEffect(() => { setLeader(saved); }, [saved, settings.currentWeekStart]);
  const skipped = settings.skippedEmployeeIds ?? [];
  const selected = settings.employees.find(e => e.id === Number(leader));
  const selectedName = selected?.name ?? settings.preview.find(a => a.employeeId === Number(leader))?.employeeName;
  const next = settings.preview[0];
  return <SettingsCard title="ผู้นำสัปดาห์นี้" description={`สัปดาห์เริ่มวันที่ ${settings.currentWeekStart}`}>
    {next && next.weekStart !== settings.currentWeekStart && <p className="text-sm text-amber-600 dark:text-amber-300">สัปดาห์นี้ไม่มี daily meeting • ครั้งถัดไป {next.date}</p>}
    <div className="space-y-2">
      <Label htmlFor="current-leader">เลือกผู้นำสัปดาห์นี้</Label>
      <div className="flex flex-wrap gap-2">
        <Select value={leader} onValueChange={setLeader} disabled={saving || settings.employees.every(e => skipped.includes(e.id))}>
          <SelectTrigger id="current-leader" aria-describedby="current-leader-help" className="flex-1 min-w-[12rem]"><SelectValue placeholder="เลือกผู้นำ">{selectedName}</SelectValue></SelectTrigger>
          <SelectContent>{settings.employeeOrder.map(id => {
            const employee = settings.employees.find(e => e.id === id);
            return employee && !skipped.includes(id) && <SelectItem key={id} value={id.toString()}>{employee.name}</SelectItem>;
          })}</SelectContent>
        </Select>
        {leader !== saved && selected && !skipped.includes(selected.id) && <Button disabled={saving} onClick={() => void onSave({ currentLeaderEmployeeId: selected.id })}>บันทึกผู้นำสัปดาห์นี้</Button>}
      </div>
    </div>
    <p id="current-leader-help" className="text-sm text-gray-500 dark:text-gray-300">เปลี่ยนเมื่อคนที่นำจริงไม่ตรง คิวถัดไปจะต่อจากคนที่เลือก และจะไม่แจ้งเตือนซ้ำ</p>
    <section aria-label="ผู้นำรายสัปดาห์" className="border-t border-gray-200 dark:border-gray-600 pt-4">
      <p className="font-medium mb-2">กำหนดการถัดไป</p>
      <ul className="space-y-2 text-sm">{settings.preview.slice(0, 4).map(a => <li key={a.weekStart} className="flex justify-between gap-3"><span className="tabular-nums">{a.date}</span><span className="text-right">{a.employeeName}</span></li>)}</ul>
    </section>
  </SettingsCard>;
}

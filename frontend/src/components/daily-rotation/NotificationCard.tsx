import { useEffect, useState } from 'react';
import type { DailyRotationSettings } from '../../services/api';
import { StatusSwitch } from '../StatusSwitch';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { SettingsCard, type SaveRotation } from './SettingsCard';

export function NotificationCard({ settings, onSave, saving }: { settings: DailyRotationSettings; onSave: SaveRotation; saving: boolean }) {
  const [time, setTime] = useState(settings.notificationTime);
  useEffect(() => { setTime(settings.notificationTime); }, [settings.notificationTime]);
  return <SettingsCard title="การแจ้งเตือน Teams" description="แจ้งครั้งเดียวในวันทำงานแรกของสัปดาห์ ไปยัง webhook ที่เปิดรับในแท็บ Notifications">
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor="leader-notification-global">เปิดการแจ้งเตือนผู้นำ</Label>
      <StatusSwitch id="leader-notification-global" checked={settings.notificationEnabled} disabled={saving}
        onCheckedChange={notificationEnabled => void onSave({ notificationEnabled })} />
    </div>
    <p className="text-sm text-gray-500 dark:text-gray-300">มีผลทันที ปิดแค่ข้อความ คิวยังเดินตามปกติ ถ้าไม่มี daily ให้ใช้ “พัก daily meeting”</p>
    <div className="space-y-2">
      <Label htmlFor="leader-notification-time">เวลาแจ้งเตือนผู้นำ daily meeting</Label>
      <div className="flex gap-2">
        <Input id="leader-notification-time" type="time" value={time} disabled={saving} className="w-36" onChange={e => setTime(e.target.value)} />
        {time && time !== settings.notificationTime && <Button disabled={saving} onClick={() => void onSave({ notificationTime: time })}>บันทึกเวลา</Button>}
      </div>
    </div>
  </SettingsCard>;
}

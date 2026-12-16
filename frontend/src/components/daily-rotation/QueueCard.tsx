import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import type { DailyRotationSettings } from '../../services/api';
import { Button } from '../ui/button';
import { SettingsCard, type SaveRotation } from './SettingsCard';

export function QueueCard({ settings, onSave, saving }: { settings: DailyRotationSettings; onSave: SaveRotation; saving: boolean }) {
  const [order, setOrder] = useState(settings.employeeOrder);
  const [dragged, setDragged] = useState<number | null>(null);
  // Compared by value: saving another setting must not drop an unsaved reorder.
  const savedOrder = settings.employeeOrder.join();
  useEffect(() => { setOrder(savedOrder ? savedOrder.split(',').map(Number) : []); }, [savedOrder]);
  const skipped = settings.skippedEmployeeIds ?? [];
  const move = (from: number, to: number) => {
    if (saving || from < 0 || to < 0 || to >= order.length) return;
    setOrder(current => { const next = [...current]; const [member] = next.splice(from, 1); next.splice(to, 0, member); return next; });
  };
  return <SettingsCard title="ลำดับผู้นำ" description="ลากหรือกดลูกศรเพื่อสลับลำดับ กด “ข้าม” เพื่อพักคนนั้นออกจากรอบ ผู้ใช้ใหม่ต่อท้ายอัตโนมัติ">
    {order.length === 0 && <p>ยังไม่มีผู้ใช้ในระบบ</p>}
    {order.length > 0 && order.every(id => skipped.includes(id)) && <p className="text-sm text-amber-600 dark:text-amber-300">ข้ามผู้ใช้ทุกคนอยู่ จึงยังไม่มีผู้นำในรอบนี้</p>}
    <ol className="space-y-2">
      {order.map((id, index) => {
        const name = settings.employees.find(e => e.id === id)?.name ?? `${id}`;
        const isSkipped = skipped.includes(id);
        return <li key={id} draggable={!saving} onDragStart={() => setDragged(id)} onDragEnd={() => setDragged(null)}
          onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (dragged !== null) move(order.indexOf(dragged), index); setDragged(null); }}
          className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-600 px-3 py-2">
          <GripVertical className="h-4 w-4 text-gray-400 cursor-grab" /><span className="text-gray-400 w-5">{index + 1}</span>
          <span className="flex-1 min-w-0 break-words">{name}{isSkipped && <span className="ml-2 text-xs text-amber-600 dark:text-amber-300">ข้ามอยู่</span>}</span>
          <div className="flex w-full sm:w-auto items-center justify-end gap-1">
            <Button size="sm" variant="ghost" aria-pressed={isSkipped} aria-label={`${isSkipped ? 'กลับเข้ารอบ' : 'ข้าม'} ${name}`} disabled={saving}
              onClick={() => void onSave({ skippedEmployeeIds: isSkipped ? skipped.filter(value => value !== id) : [...skipped, id] })}>{isSkipped ? 'กลับเข้ารอบ' : 'ข้าม'}</Button>
            <Button size="sm" variant="ghost" aria-label={`เลื่อน ${name} ขึ้น`} disabled={saving || index === 0} onClick={() => move(index, index - 1)}><ArrowUp className="h-4 w-4" /></Button>
            <Button size="sm" variant="ghost" aria-label={`เลื่อน ${name} ลง`} disabled={saving || index === order.length - 1} onClick={() => move(index, index + 1)}><ArrowDown className="h-4 w-4" /></Button>
          </div>
        </li>;
      })}
    </ol>
    {order.join() !== savedOrder && <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-amber-600 dark:text-amber-300">ยังไม่ได้บันทึก • ลำดับใหม่มีผลสัปดาห์ถัดไป</p>
      <Button disabled={saving} onClick={() => void onSave({ employeeOrder: order })}>บันทึกลำดับ</Button>
    </div>}
  </SettingsCard>;
}

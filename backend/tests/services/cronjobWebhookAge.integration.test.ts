import { beforeAll, beforeEach, afterAll, test, expect } from 'bun:test';
import { createMergeDatabase } from '../helpers/mergeDatabase';
import { CronjobService } from '../../src/services/cronjobService';

let fixture: Awaited<ReturnType<typeof createMergeDatabase>>;
let service: CronjobService;
const migration = (name: string) => Bun.file(new URL(`../../prisma/migrations/${name}/migration.sql`, import.meta.url)).text();

beforeAll(async () => {
  fixture = await createMergeDatabase();
  await fixture.prisma.$executeRawUnsafe(`CREATE TABLE cronjob_config (id SERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, enabled BOOLEAN NOT NULL DEFAULT true, daily_leader_enabled BOOLEAN NOT NULL DEFAULT false, schedule_time TEXT NOT NULL, webhook_url TEXT NOT NULL, notification_days INTEGER NOT NULL DEFAULT 1, notification_type TEXT NOT NULL DEFAULT 'daily', weekly_days TEXT, weekly_scope TEXT DEFAULT 'current', created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
  await fixture.prisma.$executeRawUnsafe(`INSERT INTO cronjob_config (name, schedule_time, webhook_url, updated_at) VALUES ('Legacy', '09:00', 'https://old.example/hook', '2026-10-01T03:00:00Z')`);
  for (const sql of (await migration('20261210090000_webhook_url_updated_at')).split(';').map(s => s.trim()).filter(Boolean)) await fixture.prisma.$executeRawUnsafe(sql);
});
beforeEach(() => {
  service = new CronjobService();
  Object.defineProperty(service, 'prisma', { get: () => fixture.prisma });
});
afterAll(async () => { await fixture?.close(); });

const baseConfig = { enabled: true, schedule_time: '09:00', notification_days: 1, notification_type: 'daily' as const };

test('migration backfills existing rows from updated_at', async () => {
  const legacy = (await service.getAllConfigs()).find(c => c.name === 'Legacy')!;
  expect(legacy.webhook_url_updated_at).toBe('2026-10-01T03:00:00.000Z');
});

test('a new config starts counting from its creation', async () => {
  const before = Date.now();
  const created = await service.createConfig({ ...baseConfig, name: 'New', webhook_url: 'https://new.example/hook' });
  expect(Date.parse(created.webhook_url_updated_at)).toBeGreaterThanOrEqual(before - 1000);
});

test('the timestamp resets only when the webhook URL actually changes', async () => {
  const created = await service.createConfig({ ...baseConfig, name: 'Reset', webhook_url: 'https://a.example/hook' });
  await fixture.prisma.cronjobConfig.update({ where: { id: created.id }, data: { webhookUrlUpdatedAt: new Date('2026-01-01T00:00:00Z') } });

  const toggled = await service.updateConfig(created.id, { enabled: false, name: 'Reset renamed' });
  expect(toggled!.webhook_url_updated_at).toBe('2026-01-01T00:00:00.000Z');

  const sameUrl = await service.updateConfig(created.id, { webhook_url: 'https://a.example/hook' });
  expect(sameUrl!.webhook_url_updated_at).toBe('2026-01-01T00:00:00.000Z');

  const before = Date.now();
  const changed = await service.updateConfig(created.id, { webhook_url: 'https://b.example/hook' });
  expect(Date.parse(changed!.webhook_url_updated_at)).toBeGreaterThanOrEqual(before - 1000);
});

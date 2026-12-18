import type { Event } from '../types';
import { LEAVE_TYPE_LABELS } from '../../../shared/constants';
import type { LeaveType } from '../../../shared/types';
import config from '../config';
import axios from 'axios';
import moment from 'moment';
import Logger from '../utils/logger';

// ─── Types ───────────────────────────────────────────────────

export interface TeamsNotificationPayload {
  type: 'message';
  attachments: Array<{
    contentType: 'application/vnd.microsoft.card.adaptive';
    contentUrl: null;
    content: {
      '$schema': string;
      type: 'AdaptiveCard';
      version: string;
      body: Array<Record<string, any>>;
      actions?: Array<{ type: 'Action.OpenUrl'; title: string; url: string }>;
    };
  }>;
}

// ─── Helpers ─────────────────────────────────────────────────

function getLeaveTypeInThai(leaveType: string): string {
  return LEAVE_TYPE_LABELS[leaveType as LeaveType] || leaveType;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('th-TH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Bangkok',
  }).format(date);
}

function isValidWebhookResponse(webhookUrl: string, responseText: string, status: number): boolean {
  const validDomains = [
    'hooks.slack.com', 'outlook.office.com', 'hooks.teams.microsoft.com',
    'discord.com', 'discordapp.com', 'hooks.zapier.com', 'logic.azure.com', 'httpbin.org',
    'powerplatform.com',
  ];

  const urlDomain = new URL(webhookUrl).hostname;
  if (validDomains.some((d) => urlDomain.includes(d))) return true;

  if (status === 200) {
    const lower = responseText.toLowerCase();
    const invalidIndicators = ['<html', '<!doctype', '<head>', '<body>', '<title>', 'google', 'search', 'javascript', '<script', '<style'];
    if (invalidIndicators.some((i) => lower.includes(i))) return false;

    const validIndicators = ['success', 'accepted', 'received', 'ok', 'webhook', 'notification', 'message sent', 'delivered'];
    const hasValid = validIndicators.some((i) => lower.includes(i));
    const isShort = responseText.length < 100 && !lower.includes('<');
    return hasValid || isShort;
  }

  return false;
}

// ─── Event Grouping Helpers ──────────────────────────────────

const LIST_GROUP_SEPARATOR = '\n------------------------------------------\n\n';

/**
 * Half-day labels of one event. A multi-day leave labels its first and last date separately;
 * a single-day leave has one label, kept in `start`.
 */
function getDurationLabels(event: Event): { start: string; end: string } {
  const duration = event.leaveDuration;
  if (event.startDate !== event.endDate) {
    return {
      start: duration === 'afternoon_morning' || duration === 'afternoon_full' ? ' (🌥️ เริ่มครึ่งบ่าย)' : '',
      end: duration === 'afternoon_morning' || duration === 'full_morning' ? ' (🌤️ จบครึ่งเช้า)' : '',
    };
  }
  if (duration === 'morning') return { start: ' (🌤️ ครึ่งเช้า)', end: '' };
  if (duration === 'afternoon') return { start: ' (🌥️ ครึ่งบ่าย)', end: '' };
  return { start: '', end: '' };
}

/**
 * One list entry: name on the first line; the "ช่วงวันที่: ..." part on its own line below,
 * with each half-day label right after its date. A note written before the range stays on
 * the name line after " - ".
 */
function buildEventListItem(event: Event): string {
  const name = event.employeeName || 'ไม่ระบุชื่อ';
  const { start, end } = getDurationLabels(event);
  const description = event.description?.trim() || '';

  const rangeIndex = description.indexOf('ช่วงวันที่');
  const note = (rangeIndex === -1 ? description : description.slice(0, rangeIndex)).replace(/[\s-]+$/, '');
  const range = rangeIndex === -1 ? '' : description.slice(rangeIndex);
  const noteText = note ? ` - ${note}` : '';

  if (!range) return `  - ${name}${start}${end}${noteText}\n`;

  const labelledRange = range.replace(
    /(\d{2}\/\d{2}\/\d{4})\s*-\s*(\d{2}\/\d{2}\/\d{4})/,
    (_match, startDate, endDate) => `${startDate}${start} - ${endDate}${end}`,
  );
  // Two trailing spaces + newline = markdown hard line break inside the list item.
  return `  - ${name}${noteText}  \n    ${labelledRange}\n`;
}

function buildEventListByType(events: Event[]): string {
  // Earliest start date first (also decides the group order); equal dates keep the incoming name order.
  const sortedEvents = [...events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const eventsByType = sortedEvents.reduce((acc, event) => {
    const thaiType = getLeaveTypeInThai(event.leaveType || 'other');
    if (!acc[thaiType]) acc[thaiType] = [];
    acc[thaiType].push(event);
    return acc;
  }, {} as Record<string, Event[]>);

  return Object.entries(eventsByType)
    .map(([type, typeEvents]) => `- **${type}** (${typeEvents.length} คน):\n\n${typeEvents.map(buildEventListItem).join('\n')}`)
    .join(LIST_GROUP_SEPARATOR);
}

function buildEventListByDate(events: Event[]): string {
  const eventsByDate = events.reduce((acc, event) => {
    const eventDate = event.startDate || event.date;
    if (!eventDate) return acc;
    if (!acc[eventDate]) acc[eventDate] = {};
    const thaiType = getLeaveTypeInThai(event.leaveType || 'other');
    if (!acc[eventDate]![thaiType]) acc[eventDate]![thaiType] = [];
    acc[eventDate]![thaiType]!.push(event);
    return acc;
  }, {} as Record<string, Record<string, Event[]>>);

  let text = '';
  Object.entries(eventsByDate).sort().forEach(([date, dateEvents]) => {
    const dateFormatted = formatDate(date);
    const dayEvents = Object.values(dateEvents).flat();
    text += `\n**📅 ${dateFormatted}** (${dayEvents.length} เหตุการณ์):\n`;

    Object.entries(dateEvents).forEach(([type, typeEvents]) => {
      text += `- **${type}** (${typeEvents.length} คน):\n`;
      typeEvents.forEach((event) => {
        const name = event.employeeName || 'ไม่ระบุชื่อ';
        
        let isMorningOnThisDate = event.leaveDuration === 'morning';
        let isAfternoonOnThisDate = event.leaveDuration === 'afternoon';
        
        if (event.startDate !== event.endDate) {
          if ((event.leaveDuration === 'full_morning' || event.leaveDuration === 'afternoon_morning') && date === event.endDate) {
            isMorningOnThisDate = true;
          }
          if ((event.leaveDuration === 'afternoon_full' || event.leaveDuration === 'afternoon_morning') && date === event.startDate) {
            isAfternoonOnThisDate = true;
          }
        }

        const durationLabel = isMorningOnThisDate ? '🌤️ ' : isAfternoonOnThisDate ? '🌥️ ' : '';
        const postfix = isMorningOnThisDate ? ' (ครึ่งเช้า)' : isAfternoonOnThisDate ? ' (ครึ่งบ่าย)' : '';
        
        text += event.description?.trim() ? `  - ${durationLabel}${name}${postfix} - ${event.description}\n` : `  - ${durationLabel}${name}${postfix}\n`;
      });
    });
  });
  return text;
}

// ─── Adaptive Card Builder ───────────────────────────────────

function createAdaptiveCard(headerText: string, summaryText: string, eventListText: string, customMessage?: string): TeamsNotificationPayload {
  const appName = config.appName;

  const bodyItems: Array<Record<string, any>> = [
    { type: 'TextBlock', size: 'Medium', weight: 'Bolder', text: `✳ **${appName}**` },
  ];

  if (customMessage) {
    bodyItems.push({
      type: 'TextBlock',
      spacing: 'Medium',
      text: `📢 ${customMessage}`,
      wrap: true,
      color: 'attention',
      weight: 'Bolder'
    });
  } else if (!eventListText) {
    // No events card
    const items: Array<Record<string, any>> = [
      { type: 'TextBlock', spacing: 'None', text: headerText, wrap: true, color: 'good', weight: 'Bolder' },
      { type: 'TextBlock', spacing: 'None', text: summaryText, wrap: true, color: 'accent' }
    ];

    bodyItems.push({
      type: 'ColumnSet',
      columns: [{
        type: 'Column', width: 'stretch',
        items,
      }],
    });
  } else {
    // Has events card
    const items: Array<Record<string, any>> = [
      { type: 'TextBlock', spacing: 'None', text: headerText, wrap: true, color: 'default', weight: 'Bolder' },
      { type: 'TextBlock', spacing: 'None', text: summaryText.trim(), wrap: true, color: 'default' },
      { type: 'TextBlock', spacing: 'None', text: eventListText.trim(), wrap: true, color: 'default' }
    ];

    bodyItems.push({
      type: 'ColumnSet',
      columns: [{
        type: 'Column', width: 'stretch',
        items,
      }],
    });
  }

  return createMessageCard(bodyItems);
}

function createMessageCard(bodyItems: Array<Record<string, any>>): TeamsNotificationPayload {
  const appName = config.appName;
  const appUrl = config.appUrl;
  return {
    type: 'message',
    attachments: [{
      contentType: 'application/vnd.microsoft.card.adaptive',
      contentUrl: null,
      content: {
        '$schema': 'http://adaptivecards.io/schemas/adaptive-card.json',
        type: 'AdaptiveCard',
        version: '1.4',
        body: bodyItems,
        actions: [{ type: 'Action.OpenUrl', title: `Open ${appName}`, url: `${appUrl}/` }],
      },
    }],
  };
}

// ─── Public API ──────────────────────────────────────────────

export class NotificationService {
  static createDailyLeaderPayload(assignment: import('../../../shared/types').DailyLeaderAssignment): TeamsNotificationPayload {
    return createMessageCard([
      { type: 'TextBlock', size: 'Medium', weight: 'Bolder', text: `✳ **${config.appName}**` },
      { type: 'TextBlock', spacing: 'Medium', text: `🎙️ ${assignment.employeeName} จะนำ Daily Meeting ในสัปดาห์นี้`, wrap: true },
    ]);
  }

  static async sendDailyLeaderNotification(webhookUrl: string, assignment: import('../../../shared/types').DailyLeaderAssignment) {
    return this.sendNotification(webhookUrl, this.createDailyLeaderPayload(assignment));
  }
  /**
   * Create daily notification payload.
   */
  static createDailyPayload(events: Event[], notificationDate: string, notificationDays: number, customMessage?: string): TeamsNotificationPayload {
    let dateLabel: string;
    if (notificationDays === 0) dateLabel = 'วันนี้';
    else if (notificationDays === 1) dateLabel = 'พรุ่งนี้';
    else if (notificationDays === 7) dateLabel = '1 สัปดาห์ข้างหน้า';
    else dateLabel = `${notificationDays} วันข้างหน้า`;

    const dateFormatted = formatDate(notificationDate);
    const headerText = `📅 แจ้งเตือนปฏิทิน - ${dateLabel}`;

    if (events.length === 0) {
      return createAdaptiveCard(headerText, `${dateFormatted} | ไม่มีเหตุการณ์${dateLabel} ✅`, '', customMessage);
    }

    const summaryText = `**${dateFormatted}** | **${events.length} เหตุการณ์**`;
    const eventListText = buildEventListByType(events);
    return createAdaptiveCard(headerText, summaryText, eventListText, customMessage);
  }

  /**
   * Create weekly notification payload.
   */
  static createWeeklyPayload(events: Event[], startDate: string, endDate: string, scope: 'current' | 'next', customMessage?: string): TeamsNotificationPayload {
    const startFormatted = formatDate(startDate);
    const endFormatted = formatDate(endDate);
    const scopeText = scope === 'current' ? 'สัปดาห์นี้' : 'สัปดาห์หน้า';
    const headerText = `📅 แจ้งเตือนปฏิทิน - ${scopeText}`;

    if (events.length === 0) {
      return createAdaptiveCard(headerText, `${startFormatted} - ${endFormatted} | ไม่มีเหตุการณ์${scopeText} ✅`, '', customMessage);
    }

    const summaryText = `**${startFormatted} - ${endFormatted}** | **${events.length} เหตุการณ์**`;
    const eventListText = buildEventListByDate(events);
    return createAdaptiveCard(headerText, summaryText, eventListText, customMessage);
  }

  /**
   * Send a payload to a webhook URL with detailed error reporting.
   */
  static async sendNotification(webhookUrl: string, payload: TeamsNotificationPayload): Promise<{ success: boolean; error?: string }> {
    try {
      Logger.debug(`Sending notification to: ${webhookUrl}`);
      const response = await axios.post(webhookUrl, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 15000,
      });

      const responseText = typeof response.data === 'string' ? response.data : JSON.stringify(response.data);

      if (!isValidWebhookResponse(webhookUrl, responseText, response.status)) {
        const errorMessage = `Invalid webhook endpoint: ${webhookUrl} does not appear to be a valid webhook. Response: ${responseText.substring(0, 200)}`;
        Logger.error('Invalid webhook endpoint:', errorMessage);
        return { success: false, error: errorMessage };
      }

      return { success: true };
    } catch (error: any) {
      if (error.response) {
        if (error.response.status === 405) return { success: false, error: `Method not allowed: ${webhookUrl} (405)` };
        if (error.response.status === 404) return { success: false, error: `Not found: ${webhookUrl} (404)` };

        const responseText = typeof error.response.data === 'string' ? error.response.data : JSON.stringify(error.response.data);
        return { success: false, error: `Webhook failed with status ${error.response.status}: ${responseText}` };
      }
      const errorMessage = error instanceof Error ? error.message : 'Unknown network error';
      Logger.error('Error sending notification:', error);
      return { success: false, error: `Network error: ${errorMessage}` };
    }
  }

  /**
   * Convenience: create daily payload + send.
   */
  static async sendDailyNotification(
    events: Event[], webhookUrl: string, notificationDate: string, notificationDays: number, customMessage?: string
  ): Promise<{ success: boolean; error?: string }> {
    const payload = this.createDailyPayload(events, notificationDate, notificationDays, customMessage);
    return this.sendNotification(webhookUrl, payload);
  }

  /**
   * Convenience: create weekly payload + send.
   */
  static async sendWeeklyNotification(
    events: Event[], webhookUrl: string, startDate: string, endDate: string, scope: 'current' | 'next', customMessage?: string
  ): Promise<{ success: boolean; error?: string }> {
    const payload = this.createWeeklyPayload(events, startDate, endDate, scope, customMessage);
    return this.sendNotification(webhookUrl, payload);
  }
}

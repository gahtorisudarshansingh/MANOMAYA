import type { CalendarEvent } from '../types/planner';

function toICSDate(dateStr: string, timeStr?: string): string {
  const cleanDate = dateStr.replace(/-/g, '');
  if (!timeStr) return cleanDate;
  const [h = '09', m = '00'] = timeStr.split(':');
  return `${cleanDate}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Generates and downloads an offline-compatible .ics calendar invite for
 * Apple Calendar, Outlook, Google Calendar, and other calendar apps.
 */
export function downloadEventICS(event: CalendarEvent) {
  const uid = `${event.id}@steady.manomaya`;
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const hasTime = Boolean(event.time);
  const startLine = hasTime
    ? `DTSTART:${toICSDate(event.date, event.time)}`
    : `DTSTART;VALUE=DATE:${toICSDate(event.date)}`;

  let endLine: string;
  if (hasTime && event.endTime) {
    endLine = `DTEND:${toICSDate(event.date, event.endTime)}`;
  } else if (hasTime && event.time) {
    const [hh, mm] = event.time.split(':').map(Number);
    const endH = String(Math.min(23, (hh || 9) + 1)).padStart(2, '0');
    const endM = String(mm || 0).padStart(2, '0');
    endLine = `DTEND:${toICSDate(event.date, `${endH}:${endM}`)}`;
  } else {
    endLine = `DTEND;VALUE=DATE:${toICSDate(event.date)}`;
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Manomaya//Steady ADHD Life Planner//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${nowStamp}`,
    startLine,
    endLine,
    `SUMMARY:${escapeICS(event.title)}`,
    event.location ? `LOCATION:${escapeICS(event.location)}` : '',
    event.notes ? `DESCRIPTION:${escapeICS(event.notes)}` : `DESCRIPTION:${escapeICS(`Planned in Steady (${event.area})`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'event'}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

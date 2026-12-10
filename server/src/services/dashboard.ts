/**
 * Admin dashboard — FR-017, API_SPEC §4.1, ROADMAP S21.
 *
 * Count definitions are Q10 (DECISIONS.md), with `applications.thisMonth`
 * approved on 10 December 2026. "Today" and "this month" are the school's
 * calendar (UTC+1, no daylight saving), the same rule events use.
 *
 * Counts only, plus announcement titles and dates: no applicant, parent or
 * visitor detail is ever returned here.
 */

import { Announcement, publicVisibilityFilter } from '../models/announcement.js';
import { Application } from '../models/application.js';
import { Enquiry } from '../models/enquiry.js';
import { VisitRequest } from '../models/visitrequest.js';
import { SCHOOL_UTC_OFFSET_MS, schoolToday } from './announcements.js';

const LIST_SIZE = 5;

/** The instant the current calendar month began in school time. */
export function schoolMonthStart(now: Date): Date {
  const local = new Date(now.getTime() + SCHOOL_UTC_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - SCHOOL_UTC_OFFSET_MS);
}

interface ListedAnnouncement {
  _id: unknown;
  title: string;
  publishedAt?: Date | null;
  event?: { startDate: Date; endDate: Date } | null;
}

export async function dashboardSummary(now = new Date()) {
  const today = schoolToday(now);
  const visible = publicVisibilityFilter(now);

  const [total, thisMonth, newEnquiries, needsFollowUp, recent, upcoming] = await Promise.all([
    Application.countDocuments({ deletedAt: null }),
    Application.countDocuments({ deletedAt: null, submittedAt: { $gte: schoolMonthStart(now) } }),
    Enquiry.countDocuments({ status: 'new', archivedAt: null }),
    // Visit request dates are stored as UTC midnight of the requested day.
    VisitRequest.countDocuments({ status: { $ne: 'responded' }, archivedAt: null, preferredDate: { $gte: today } }),
    Announcement.find({ ...visible, kind: 'announcement' })
      .select({ title: 1, publishedAt: 1 })
      .sort({ publishedAt: -1, _id: 1 })
      .limit(LIST_SIZE)
      .lean<ListedAnnouncement[]>(),
    // An event still running today counts as upcoming, as on the public page.
    Announcement.find({ ...visible, kind: 'event', 'event.endDate': { $gte: today } })
      .select({ title: 1, event: 1 })
      .sort({ 'event.startDate': 1, _id: 1 })
      .limit(LIST_SIZE)
      .lean<ListedAnnouncement[]>(),
  ]);

  return {
    applications: { total, thisMonth },
    enquiries: { new: newEnquiries },
    visitRequests: { needsFollowUp },
    recentAnnouncements: recent.map((doc) => ({ id: String(doc._id), title: doc.title, publishedAt: doc.publishedAt ?? null })),
    upcomingEvents: upcoming.map((doc) => ({
      id: String(doc._id),
      title: doc.title,
      startDate: doc.event?.startDate ?? null,
      endDate: doc.event?.endDate ?? null,
    })),
  };
}

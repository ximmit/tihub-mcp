// Ai for small businesses and individuals (ai.tihub.space). Examples are the site's own copy.
import { nextStep } from './company.js';

export const FOUR_JOBS = [
  ['Answering', 'Every call, text, email and web inquiry gets a fast, friendly reply. Day or night.'],
  ['Remembering', 'Clients, jobs, prices, decisions. All of it searchable in plain English.'],
  ['Paperwork', 'Quotes, invoices, forms and reports drafted for you to approve.'],
  ['Numbers', 'Sales, costs and bookings explained in a sentence, not a spreadsheet.'],
];

export const INDUSTRIES = {
  real_estate: ['Real estate', [
    'Every new inquiry answered and qualified in minutes, even at midnight.',
    'Listing descriptions, follow-ups and showing schedules drafted for you.',
    'One place to ask "what did this buyer say they wanted?"']],
  contractors: ['Contractors & home services', [
    'Missed calls turned into booked estimates.',
    'Quotes and invoices drafted from job notes or a quick voice memo.',
    'Crew schedules and customer follow-ups without the back and forth.']],
  restaurants: ['Restaurants & cafes', [
    'Catering and reservation inquiries answered right away.',
    'Reviews watched, with replies drafted in your voice.',
    "Yesterday's sales and costs summed up in your inbox every morning."]],
  clinics: ['Clinics & med spas', [
    'Appointment requests, reminders and reschedules handled for the front desk.',
    'Common questions about hours, services and prep answered any time.',
    'Set up with the privacy rules of your field in mind from day one.']],
  salons_fitness: ['Salons, fitness & wellness', [
    'Bookings, reminders and no-show follow-ups on autopilot.',
    'Client notes and preferences remembered for every visit.',
    "A friendly nudge to clients who haven't been in for a while."]],
  law_accounting: ['Law & accounting', [
    'Intake collected and summarized before the first call.',
    'Every past document and email searchable in plain English.',
    'First drafts of routine letters and client updates, ready for your review.']],
  online_stores: ['Online stores', [
    'Customer questions answered from your own policies and catalog.',
    'Product descriptions and listings written in bulk, in your tone.',
    'Ask "what sold best last month, and why?" and get a real answer.']],
  creators: ['Creators & entertainment', [
    'A second brain for ideas, scripts, references and contacts.',
    'Emails, pitches and brand deals sorted and drafted for you.',
    'One piece of content reshaped for every platform you post on.']],
  property_management: ['Property management', [
    'Tenant requests sorted, answered and sent to the right vendor.',
    'Lease dates, renewals and reminders tracked for you.',
    'Monthly owner reports drafted and ready to send.']],
  professional: ['Busy professional (personal use)', [
    'A morning brief with your calendar, priority emails and reminders.',
    'Meeting notes captured and turned into a to-do list.',
    'A private chat that knows your documents and past decisions.']],
  freelancer: ['Freelancer or solo founder', [
    'Proposals, invoices and follow-ups drafted for you.',
    'Every client conversation remembered and searchable.',
    'An agent that researches leads while you do the actual work.']],
};

export const SETUPS = [
  ['Automations', 'Follow-ups, scheduling, invoices, data entry, weekly reports run themselves.'],
  ['Second brain', 'Notes, documents, emails, voice memos and chats in one place you can ask, with sources.'],
  ['Your own Ai chat', 'A private assistant that answers from your information, in your voice.'],
  ['Analytics', 'Ask your numbers a question and get an answer, not a spreadsheet.'],
  ['Ai agents', 'Agents that research, draft, file, update and follow up across your tools. You approve what matters.'],
  ['Turnkey', 'We map how you work, build the whole setup, connect everything, train your team and keep it running.'],
];

export function ideasFor(industry) {
  const key = industry && INDUSTRIES[industry] ? industry : null;
  return {
    industry: key ? INDUSTRIES[key][0] : 'Any business',
    ideas: key ? INDUSTRIES[key][1] : FOUR_JOBS.map(([t, d]) => `${t}: ${d}`),
    what_we_set_up: SETUPS.map(([t, d]) => ({ name: t, what: d })),
    note: key ? 'These are starting points, not a menu.' :
      'Whatever you do, the same four jobs eat your week. Tell us what you do in one sentence and we come back with three ideas.',
    next_step: nextStep('smb'),
  };
}

const r2 = (x) => Math.round(x * 100) / 100;

// Time and money freed by automating repeat work. Every assumption is an input with a stated default.
export function automationValue({ tasks, automation_share = 0.5, weeks_per_month = 4.33, currency = 'USD' }) {
  if (!Array.isArray(tasks) || tasks.length === 0) throw new Error('tasks: give at least one task');
  if (!(automation_share > 0 && automation_share <= 1)) throw new Error('automation_share must be between 0 and 1');
  const raw = tasks.map((t) => {
    const people = t.people ?? 1;
    const hoursMonth = t.hours_per_week * people * weeks_per_month;
    const freedHours = hoursMonth * (t.automation_share ?? automation_share);
    return { t, hoursMonth, freedHours, value: t.hourly_cost != null ? freedHours * t.hourly_cost : null };
  });
  const rows = raw.map((x) => ({
    task: x.t.name,
    hours_per_month_now: r2(x.hoursMonth),
    hours_freed_per_month: r2(x.freedHours),
    value_freed_per_month: x.value != null ? r2(x.value) : null,
  }));
  // Totals from unrounded figures, rounded once at the end.
  const hasValue = raw.some((x) => x.value != null);
  const value = raw.reduce((a, x) => a + (x.value || 0), 0);
  return {
    currency,
    rows,
    total_hours_freed_per_month: r2(raw.reduce((a, x) => a + x.freedHours, 0)),
    total_value_freed_per_month: hasValue ? r2(value) : null,
    total_value_freed_per_year: hasValue ? r2(value * 12) : null,
    assumptions: [
      `Share of each task Ai can take: ${Math.round(automation_share * 100)}% unless set per task. This is your assumption, not a promise; the walkthrough checks it task by task.`,
      `${weeks_per_month} weeks per month.`,
    ],
    next_step: nextStep('smb'),
  };
}

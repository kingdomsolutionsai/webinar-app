/** Reusable event contract. New events are drafts until separately released.
 * No customer data, production secrets or external side effects in this module.
 */
export type EventConfig = {
  id: string; status: "draft" | "test" | "published" | "closed" | "canceled" | "archived";
  mode: "live" | "evergreen"; brand: string; title: string; subtitle: string;
  promise: string; cta: string; timezone: string; startsAt?: string; closesAt?: string;
  gift: { title: string; description: string; url: string | null };
  accessUrl: string | null; strategyCallUrl: string | null;
  marketingWorkflowId: number | null;
};
export const ITS_YOUR_TURN: EventConfig = {
  id: "its-your-turn-evergreen-v1", status: "draft", mode: "evergreen",
  brand: "Kingdom Solutions Business & AI™", title: "It's Your Turn.",
  subtitle: "You've Built Success for Others. Now Let's Build Yours.",
  promise: "Turn the experience, expertise and gifts you already possess into a business built with purpose, clarity and direction.",
  cta: "Get My Free Masterclass & Gift", timezone: "America/New_York",
  gift: { title: "What Has God Placed in Your Hands? — Business Direction Exercise",
    description: "Identify three strengths, a problem you can solve, a potential buyer and one action you can take this week.", url: null },
  accessUrl: null,
  strategyCallUrl: "https://calendly.com/tabitha-kingdomsolutionsai/business-fast-track-strategy-call",
  marketingWorkflowId: 37,
};
function httpsUrl(value: string | null): boolean {
  if (!value) return false;
  try { const u = new URL(value); return u.protocol === "https:" && !!u.hostname && !u.username && !u.password; }
  catch { return false; }
}
export function releaseBlockers(event: EventConfig): string[] {
  const blockers: string[] = [];
  if (!/^[a-z0-9-]+$/.test(event.id)) blockers.push("Invalid event ID");
  if (!event.title.trim() || !event.promise.trim() || !event.cta.trim()) blockers.push("Missing public copy");
  if (!event.gift.title.trim() || !httpsUrl(event.gift.url)) blockers.push("Approved gift URL required");
  if (!httpsUrl(event.accessUrl)) blockers.push("Approved event access URL required");
  if (!httpsUrl(event.strategyCallUrl)) blockers.push("Approved strategy-call URL required");
  try { new Intl.DateTimeFormat("en", {timeZone: event.timezone}); } catch { blockers.push("Invalid timezone"); }
  if (event.mode === "live" && (!event.startsAt || !event.closesAt ||
    !Number.isFinite(Date.parse(event.startsAt)) || !Number.isFinite(Date.parse(event.closesAt)) ||
    Date.parse(event.closesAt) > Date.parse(event.startsAt))) blockers.push("Valid live start and cutoff required");
  return blockers;
}
export function registrationOpen(event: EventConfig, now = Date.now()): boolean {
  return event.status === "published" && releaseBlockers(event).length === 0 &&
    (event.mode === "evergreen" || now < Date.parse(event.closesAt!));
}
export function deliveryKey(eventId: string, registrationId: string, step: string) {
  return JSON.stringify([eventId, registrationId, step]);
}
/** Sales permission is independent of transactional registration. */
export function eligibleForNurture(state: { confirmedMarketingConsent: boolean; optedOut: boolean; purchased: boolean; bookedCall: boolean }) {
  return state.confirmedMarketingConsent && !state.optedOut && !state.purchased && !state.bookedCall;
}
export const NURTURE_DAYS = [1, 4, 7, 10, 14, 18, 25] as const;
export function nurtureSchedule(confirmedAt: Date) {
  return NURTURE_DAYS.map(day => ({day, dueAt: new Date(confirmedAt.getTime() + (day - 1) * 86_400_000)}));
}

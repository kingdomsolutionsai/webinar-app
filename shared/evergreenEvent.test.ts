import { describe, expect, it } from "vitest";
import { ITS_YOUR_TURN, releaseBlockers, registrationOpen, deliveryKey, eligibleForNurture, nurtureSchedule, type EventConfig } from "./evergreenEvent";
const ready: EventConfig = { ...ITS_YOUR_TURN, status:"published", gift:{...ITS_YOUR_TURN.gift,url:"https://example.com/gift"}, accessUrl:"https://example.com/masterclass" };
describe("reusable evergreen event", () => {
  it("blocks draft and missing assets", () => {
    expect(registrationOpen(ITS_YOUR_TURN)).toBe(false);
    expect(releaseBlockers(ITS_YOUR_TURN)).toContain("Approved gift URL required");
    expect(releaseBlockers(ITS_YOUR_TURN)).toContain("Approved event access URL required");
    expect(registrationOpen({...ready,status:"draft"})).toBe(false);
    expect(registrationOpen({...ready,accessUrl:null})).toBe(false);
  });
  it("opens only a complete published evergreen event", () => {
    expect(registrationOpen(ready)).toBe(true);
    expect(registrationOpen({...ready,status:"canceled"})).toBe(false);
    expect(registrationOpen({...ready,status:"closed"})).toBe(false);
    expect(registrationOpen({...ready,gift:{...ready.gift,url:"javascript:alert(1)"}})).toBe(false);
  });
  it("respects live cutoff", () => {
    const live: EventConfig = {...ready,mode:"live",startsAt:"2027-01-10T18:00:00Z",closesAt:"2027-01-10T17:00:00Z"};
    expect(registrationOpen(live, Date.parse("2027-01-10T16:59:59Z"))).toBe(true);
    expect(registrationOpen(live, Date.parse("2027-01-10T17:00:00Z"))).toBe(false);
  });
  it("scopes idempotency keys by event, registration and step", () => {
    expect(deliveryKey("a","x","gift")).not.toBe(deliveryKey("b","x","gift"));
    expect(deliveryKey("a","x","gift")).not.toBe(deliveryKey("a","x","access"));
    expect(deliveryKey("a","x","gift")).toBe(deliveryKey("a","x","gift"));
  });
  it("requires confirmed consent and exits on purchase, booking or opt-out", () => {
    const s = {confirmedMarketingConsent:true,optedOut:false,purchased:false,bookedCall:false};
    expect(eligibleForNurture(s)).toBe(true);
    expect(eligibleForNurture({...s,confirmedMarketingConsent:false})).toBe(false);
    expect(eligibleForNurture({...s,optedOut:true})).toBe(false);
    expect(eligibleForNurture({...s,purchased:true})).toBe(false);
    expect(eligibleForNurture({...s,bookedCall:true})).toBe(false);
  });
  it("anchors seven nurture steps to each contact's confirmation", () => {
    const start=new Date("2027-01-01T12:00:00Z");
    const steps=nurtureSchedule(start);
    expect(steps.map(s=>s.day)).toEqual([1,4,7,10,14,18,25]);
    expect(steps[0].dueAt.toISOString()).toBe(start.toISOString());
    expect(steps[6].dueAt.toISOString()).toBe("2027-01-25T12:00:00.000Z");
  });
});

import type { Express, Request, Response } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { evergreenRegistrations as registrations } from "../drizzle/schema";
import { ITS_YOUR_TURN, registrationOpen } from "../shared/evergreenEvent";
import { getDb } from "./db";
import { sendEmail } from "./email";
import { requestMarketingConfirmation } from "./brevo";

const registrationInput = z.object({
  firstName: z.string().trim().min(1).max(120),
  email: z.string().trim().max(320).email().transform(v => v.toLowerCase()),
  marketingConsent: z.boolean().default(false),
  source: z.string().trim().max(80).optional(),
  campaign: z.string().trim().max(120).optional(),
  website: z.string().max(200).optional(),
}).strict();

const attempts = new Map<string, { count: number; expires: number }>();
function rateLimited(key: string, limit: number) {
  const now = Date.now();
  for (const [k, v] of attempts) if (v.expires <= now) attempts.delete(k);
  const state = attempts.get(key) ?? { count: 0, expires: now + 600_000 };
  if (state.count >= limit || (attempts.size >= 10000 && !attempts.has(key))) return true;
  state.count++;
  attempts.set(key, state);
  return false;
}
const htmlEntities: Record<string, string> = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
const escape = (v: string) => v.replace(/[&<>"']/g, c => htmlEntities[c] ?? c);
export function fulfillmentMessage(firstName: string, giftUrl: string, accessUrl: string) {
  const name = escape(firstName);
  const gift = escape(giftUrl), access = escape(accessUrl);
  return {
    subject: "It's Your Turn — your masterclass and gift",
    text: `Hello ${firstName},\n\nYour complimentary exercise: ${giftUrl}\nWatch your masterclass: ${accessUrl}\n\nStart with what God has placed in your hands.\n\nIn His Name, By His Hand, For His Glory\nTabitha Rector\nKingdom Solutions Business & AI™\n\nThis email fulfills your registration. It does not subscribe you to marketing.`,
    html: `<div style="max-width:600px;margin:auto;border:2px solid #b18b3d;font:16px Arial,sans-serif;color:#181818"><div style="background:#181818;color:#e3c575;padding:24px;text-align:center">KINGDOM SOLUTIONS BUSINESS &amp; AI™</div><div style="padding:28px"><h1 style="font-family:Georgia">It's your turn, ${name}.</h1><p>Start with what God has placed in your hands.</p><p><a href="${gift}">Open your complimentary business direction exercise</a></p><p><a href="${access}">Watch your free masterclass</a></p><p>In His Name, By His Hand, For His Glory<br>Tabitha Rector</p><p style="font-size:12px">This email fulfills your registration. It does not subscribe you to marketing.</p></div></div>`,
  };
}
/** Production remains disabled until approved configuration and explicit server release.
 * No side effects on import. Never takes access links or event IDs from the request.
 * Atomic per-step claims avoid sending twice on simultaneous/repeated registrations.
 * Uncertain provider outcomes are recorded for manual reconciliation, not blindly retried.
 */
export function registerEvergreenRoutes(app: Express) {
  app.get("/api/evergreen/status", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ open: process.env.EVERGREEN_REGISTRATION_ENABLED === "true" && registrationOpen(ITS_YOUR_TURN) });
  });
  app.post("/api/evergreen/register", async (req: Request, res: Response) => {
    const event = ITS_YOUR_TURN;
    res.setHeader("Cache-Control", "no-store");
    if (process.env.EVERGREEN_REGISTRATION_ENABLED !== "true" || !registrationOpen(event) || !event.gift.url || !event.accessUrl) {
      return res.status(503).json({ error: "Registration is not open yet." });
    }
    const parsed = registrationInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({error:"Check your first name and email."});
    const input = parsed.data;
    if (input.website) return res.json({ok:true});
    if (rateLimited("ip:"+(req.ip || "unknown"), 20) || rateLimited("email:"+input.email, 3)) return res.status(429).json({error:"Please try again later."});
    const db = await getDb();
    if (!db) return res.status(503).json({error:"Registration temporarily unavailable."});
    const where = and(eq(registrations.eventId,event.id), eq(registrations.email,input.email));
    try {
      await db.insert(registrations).values({
        eventId:event.id, email:input.email, firstName:input.firstName, source:input.source,
        campaign:input.campaign, consentRequestedAt:input.marketingConsent ? new Date() : null,
        consentStatus:input.marketingConsent ? "pending" : "not_requested",
      }).onConflictDoNothing({target:[registrations.eventId,registrations.email]});
      if (input.marketingConsent) {
        await db.update(registrations).set({consentRequestedAt:new Date(),consentStatus:"pending"})
          .where(and(where,isNull(registrations.consentRequestedAt),eq(registrations.consentStatus,"not_requested")));
      }
      const [claim] = await db.update(registrations).set({fulfillmentStatus:"sending"})
        .where(and(where,eq(registrations.fulfillmentStatus,"pending"))).returning();
      if (claim) {
        try {
          const result = await sendEmail({to:{email:claim.email,name:claim.firstName},
            ...fulfillmentMessage(claim.firstName,event.gift.url,event.accessUrl),tags:["evergreen-fulfillment",event.id]});
          await db.update(registrations).set({fulfillmentStatus:result.ok?"sent":"review_required"}).where(where);
        } catch {
          await db.update(registrations).set({fulfillmentStatus:"review_required"}).where(where);
        }
      }
      // Explicit marketing request only; the existing Brevo DOI function adds
      // to the marketing list after the recipient confirms, not at signup.
      if (input.marketingConsent && process.env.EVERGREEN_DOI_ENABLED === "true") {
        const [consentClaim] = await db.update(registrations).set({consentStatus:"sending"})
          .where(and(where,eq(registrations.consentStatus,"pending"))).returning();
        if (consentClaim) {
          try {
            const sent = await requestMarketingConfirmation(consentClaim.email);
            await db.update(registrations).set({consentStatus:sent?"requested":"review_required"}).where(where);
          } catch {
            await db.update(registrations).set({consentStatus:"review_required"}).where(where);
          }
        }
      }
      // Do not expose prior signup state or personal data. Fulfillment and
      // consent are separate. CRM sync stays pending for the next integration.
      return res.json({ok:true,giftUrl:event.gift.url,accessUrl:event.accessUrl});
    } catch {
      return res.status(503).json({error:"Registration temporarily unavailable. Please try again."});
    }
  });
}

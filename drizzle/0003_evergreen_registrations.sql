CREATE TABLE "evergreenRegistrations" (
  "id" serial PRIMARY KEY NOT NULL,
  "eventId" varchar(80) NOT NULL,
  "email" varchar(320) NOT NULL,
  "firstName" varchar(120) NOT NULL,
  "source" varchar(80),
  "campaign" varchar(120),
  "consentRequestedAt" timestamp,
  "fulfillmentStatus" varchar(24) DEFAULT 'pending' NOT NULL,
  "crmStatus" varchar(24) DEFAULT 'pending' NOT NULL,
  "consentStatus" varchar(24) DEFAULT 'not_requested' NOT NULL,
  "createdAt" timestamp DEFAULT now() NOT NULL,
  CONSTRAINT "evergreen_event_email_uq" UNIQUE("eventId","email")
);
--> statement-breakpoint
CREATE INDEX "evergreen_event_idx" ON "evergreenRegistrations" ("eventId");

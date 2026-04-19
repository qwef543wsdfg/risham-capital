require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const crypto = require("crypto");

const PlatformContent = require("./src/models/PlatformContent");
const Lead = require("./src/models/Lead");
const { ensureSeedData } = require("./src/services/seedContent");

const app = express();
const rootDir = __dirname;
const port = Number(process.env.PORT || 3000);
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/rishamcapital";
const adminKey = process.env.ADMIN_KEY || "risham123";
const adminPasscode = process.env.ADMIN_PASSCODE || "RishamAdmin@2026";
const authAttempts = new Map();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 8;

app.disable("x-powered-by");

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(rootDir, {
  etag: true,
  maxAge: "7d",
  setHeaders: (res, filePath) => {
    if (/\.(html?)$/i.test(filePath)) {
      res.setHeader("Cache-Control", "no-store");
      return;
    }

    if (/\.(png|jpg|jpeg|gif|webp|svg|mp4|woff2?)$/i.test(filePath)) {
      res.setHeader("Cache-Control", "public, max-age=2592000, immutable");
      return;
    }

    res.setHeader("Cache-Control", "public, max-age=604800");
  },
}));

function getClientAddress(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length) {
    return forwarded.split(",")[0].trim();
  }

  return req.ip || req.socket?.remoteAddress || "unknown";
}

function isRateLimited(req) {
  const now = Date.now();
  const ip = getClientAddress(req);
  const attempts = authAttempts.get(ip) || [];
  const recent = attempts.filter((timestamp) => now - timestamp < AUTH_WINDOW_MS);

  authAttempts.set(ip, recent);
  return recent.length >= AUTH_MAX_ATTEMPTS;
}

function recordAuthFailure(req) {
  const now = Date.now();
  const ip = getClientAddress(req);
  const attempts = authAttempts.get(ip) || [];
  attempts.push(now);
  authAttempts.set(ip, attempts.filter((timestamp) => now - timestamp < AUTH_WINDOW_MS));
}

function safeCompare(input, expected) {
  const inputBuffer = Buffer.from(String(input || ""));
  const expectedBuffer = Buffer.from(String(expected || ""));

  if (inputBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(inputBuffer, expectedBuffer);
}

function isAuthorized(req) {
  return req.headers["x-admin-key"] === adminKey;
}

function requireAdmin(req, res, next) {
  if (!isAuthorized(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  next();
}

function normalizeArray(items = []) {
  return items
    .filter(Boolean)
    .map((item, index) => {
      const normalizedItem = typeof item === "string" ? { title: item, summary: item } : item;

      return {
      slug: String(normalizedItem.slug || normalizedItem.title || normalizedItem.company || `item-${index + 1}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
      title: String(normalizedItem.title || normalizedItem.company || "").trim(),
      ...normalizedItem,
    };
    });
}

function serializePlatform(doc) {
  if (!doc) {
    return null;
  }

  return {
    hero: doc.hero,
    metrics: doc.metrics,
    opportunities: doc.opportunities,
    insights: doc.insights,
    services: doc.services,
    whyUs: doc.whyUs,
    focusAreas: doc.focusAreas,
    testimonials: doc.testimonials,
    experience: doc.experience,
    cta: doc.cta,
  };
}

function buildAdminPayload(doc) {
  return {
    opportunities: doc?.opportunities || [],
    insights: doc?.insights || [],
    experience: doc?.experience || { intro: "", sectors: [] },
  };
}

async function getPlatformContent() {
  return PlatformContent.findOne().lean();
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.get("/api/platform/content", async (req, res) => {
  try {
    const content = await getPlatformContent();
    res.json(serializePlatform(content));
  } catch (error) {
    res.status(500).json({ error: "Unable to load platform content." });
  }
});

app.get("/api/platform/item/:type/:slug", async (req, res) => {
  try {
    const content = await getPlatformContent();
    if (!content) {
      res.status(404).json({ error: "Content not found." });
      return;
    }

    const collections = {
      opportunity: content.opportunities || [],
      insight: content.insights || [],
      service: content.services || [],
      why: content.whyUs || [],
      focus: content.focusAreas || [],
      testimonial: content.testimonials || [],
      experience: (content.experience?.sectors || []).map((item) => ({
        ...item,
        title: item.title || item.name,
      })),
    };

    const items = collections[req.params.type];
    if (!items) {
      res.status(404).json({ error: "Unknown item type." });
      return;
    }

    const item = items.find((entry) => entry.slug === req.params.slug);
    if (!item) {
      res.status(404).json({ error: "Item not found." });
      return;
    }

    res.json(item);
  } catch (error) {
    res.status(500).json({ error: "Unable to load item detail." });
  }
});

app.post("/api/platform/leads", async (req, res) => {
  try {
    const lead = await Lead.create({
      name: String(req.body.name || "").trim(),
      email: String(req.body.email || "").trim(),
      phone: String(req.body.phone || "").trim(),
      message: String(req.body.message || "").trim(),
      interestType: String(req.body.interestType || "").trim(),
      investmentRange: String(req.body.investmentRange || "").trim(),
    });

    res.status(201).json({
      message: "Thanks for reaching out. Our investment desk will contact you shortly.",
      leadId: lead._id,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      res.status(400).json({ error: "Name, email, and message are required." });
      return;
    }

    res.status(500).json({ error: "Could not save your request right now." });
  }
});

app.post("/api/admin/auth", (req, res) => {
  if (isRateLimited(req)) {
    res.status(429).json({ error: "Too many attempts. Please try again later." });
    return;
  }

  const passcode = String(req.body?.passcode || "").trim();
  if (!passcode || !safeCompare(passcode, adminPasscode)) {
    recordAuthFailure(req);
    res.status(401).json({ error: "Invalid passcode." });
    return;
  }

  res.json({ ok: true });
});

app.get("/api/admin/content", requireAdmin, async (req, res) => {
  try {
    const content = await getPlatformContent();
    res.json(buildAdminPayload(content));
  } catch (error) {
    res.status(500).json({ error: "Unable to load admin content." });
  }
});

app.put("/api/admin/content", requireAdmin, async (req, res) => {
  try {
    const current = await PlatformContent.findOne();
    if (!current) {
      res.status(404).json({ error: "Platform content not found." });
      return;
    }

    current.opportunities = normalizeArray(req.body.opportunities || current.opportunities);
    current.insights = normalizeArray(req.body.insights || current.insights);
    current.experience = {
      ...current.experience?.toObject?.(),
      ...current.experience,
      ...req.body.experience,
      sectors: normalizeArray(req.body.experience?.sectors || current.experience?.sectors || []),
    };

    await current.save();
    res.json({ message: "Content updated successfully." });
  } catch (error) {
    res.status(400).json({ error: "Invalid content payload." });
  }
});

app.get("/api/admin/leads", requireAdmin, async (req, res) => {
  try {
    const leads = await Lead.find().sort({ createdAt: -1 }).lean();
    res.json(leads);
  } catch (error) {
    res.status(500).json({ error: "Unable to load leads." });
  }
});

app.get("/detail", (req, res) => {
  res.sendFile(path.join(rootDir, "detail.html"));
});

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(rootDir, "index.html"));
});

async function start() {
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
  await ensureSeedData();
  app.listen(port, () => {
    console.log(`Risham Capital platform running at http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server:", error.message);
  console.error("Make sure MongoDB is running and MONGODB_URI is correct.");
  process.exit(1);
});

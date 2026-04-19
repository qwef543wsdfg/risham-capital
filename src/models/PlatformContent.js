const mongoose = require("mongoose");

const detailItemSchema = new mongoose.Schema(
  {
    label: String,
    value: String,
  },
  { _id: false }
);

const platformItemSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true },
    title: { type: String, required: true },
    company: String,
    category: String,
    sector: String,
    tag: String,
    subtitle: String,
    minimumInvestment: String,
    expectedIRR: String,
    holdingPeriod: String,
    ticketSize: String,
    location: String,
    summary: String,
    description: String,
    details: [detailItemSchema],
    highlights: [String],
    risks: [String],
    quote: String,
    author: String,
    authorMeta: String,
    ctaLabel: String,
    image: String,
  },
  { _id: false }
);

const metricSchema = new mongoose.Schema(
  {
    label: String,
    value: String,
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    intro: String,
    sectors: [platformItemSchema],
  },
  { _id: false }
);

const ctaSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    primaryLabel: String,
    secondaryLabel: String,
  },
  { _id: false }
);

const heroSchema = new mongoose.Schema(
  {
    kicker: String,
    title: String,
    subtitle: String,
    points: [String],
  },
  { _id: false }
);

const platformContentSchema = new mongoose.Schema(
  {
    hero: heroSchema,
    metrics: [metricSchema],
    opportunities: [platformItemSchema],
    insights: [platformItemSchema],
    services: [platformItemSchema],
    whyUs: [platformItemSchema],
    focusAreas: [platformItemSchema],
    testimonials: [platformItemSchema],
    experience: experienceSchema,
    cta: ctaSchema,
  },
  { timestamps: true }
);

module.exports = mongoose.models.PlatformContent || mongoose.model("PlatformContent", platformContentSchema);

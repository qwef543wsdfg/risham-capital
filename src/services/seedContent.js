const fs = require("fs");
const path = require("path");

const PlatformContent = require("../models/PlatformContent");

const seedFilePath = path.join(__dirname, "..", "..", "data", "default-platform-content.json");

async function ensureSeedData() {
  const existing = await PlatformContent.countDocuments();
  if (existing > 0) {
    return;
  }

  const seedData = JSON.parse(fs.readFileSync(seedFilePath, "utf8"));
  await PlatformContent.create(seedData);
}

module.exports = { ensureSeedData };

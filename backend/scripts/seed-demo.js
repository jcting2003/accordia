const { createHash } = require("node:crypto");
const { resolve } = require("node:path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const User = require("../models/User");
const Task = require("../models/Task");
const Note = require("../models/Note");
const { tasks, notes } = require("./demoData.json");

async function addExamples(Model, examples, owner) {
  let created = 0;

  for (const example of examples) {
    // A stable ID lets reruns recognize a seeded item even after it is renamed.
    const key = [owner.toString(), Model.modelName, example.title].join(":");
    const id = createHash("sha256").update(key).digest("hex").slice(0, 24);
    const existing = await Model.exists({
      owner,
      $or: [{ _id: id }, { title: example.title }],
    });

    if (existing) continue;

    try {
      await Model.create({ ...example, _id: id, owner });
      created++;
    } catch (error) {
      // Another seed run may have inserted this item since the existence check.
      if (error.code !== 11000 || !(await Model.exists({ _id: id, owner }))) {
        throw error;
      }
    }
  }

  return created;
}

async function main() {
  const args = process.argv.slice(2);
  const email = args[0]?.trim().toLowerCase();
  if (args.length !== 1 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("Usage: npm run seed -- <registered-email>");
    process.exitCode = 1;
    return;
  }

  dotenv.config({ path: resolve(__dirname, "../.env"), quiet: true });
  if (!process.env.MONGODB_URI) {
    console.error("Set MONGODB_URI in backend/.env before running the seed.");
    process.exitCode = 1;
    return;
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    const user = await User.findOne({ email }).select("_id");
    if (!user) {
      console.error("Account not found. Register this email in Dayleaf before seeding.");
      process.exitCode = 1;
      return;
    }

    const addedTasks = await addExamples(Task, tasks, user._id);
    const addedNotes = await addExamples(Note, notes, user._id);
    console.log("Added " + addedTasks + " sample tasks and " + addedNotes + " sample notes.");
    console.log("Skipped " + (tasks.length - addedTasks) + " tasks and " + (notes.length - addedNotes) + " notes already present.");
  } catch (error) {
    console.error("Could not seed the demo (" + error.name + "). Check your MongoDB connection and write access, then retry.");
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Seed did not finish (" + error.name + ").");
  process.exitCode = 1;
});

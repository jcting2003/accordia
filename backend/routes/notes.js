const express = require("express");
const Note = require("../models/Note");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
router.use(requireAuth);

function noteFields(req, res, next) {
  const { title, body, folder, tags } = req.body ?? {};

  if (typeof title !== "string" || !title.trim() || title.trim().length > 120 ||
      typeof body !== "string" || body.length > 10000) {
    return res.status(400).json({
      message: "Enter a title of up to 120 characters and text of up to 10,000 characters.",
    });
  }

  req.noteFields = { title: title.trim(), body };

  if (folder !== undefined) {
    if (typeof folder !== "string" || folder.trim().length > 60) {
      return res.status(400).json({ message: "Use a folder name of up to 60 characters." });
    }
    req.noteFields.folder = folder.trim();
  }

  if (tags !== undefined) {
    if (!Array.isArray(tags) || tags.length > 12 ||
        tags.some((tag) => typeof tag !== "string" || tag.trim().length > 32)) {
      return res.status(400).json({ message: "Use up to 12 tags with 32 characters each." });
    }
    req.noteFields.tags = [...new Set(tags.map((tag) =>
      tag.trim().replace(/^#+\s*/, "").toLowerCase()
    ).filter(Boolean))];
  }

  next();
}

router.param("noteId", (req, res, next, noteId) => {
  if (!/^[0-9a-fA-F]{24}$/.test(noteId)) {
    return res.status(400).json({ message: "Invalid note ID." });
  }

  req.noteFilter = { _id: noteId, owner: req.user._id };
  next();
});

router.get("/", async (req, res, next) => {
  try {
    const notes = await Note.find({ owner: req.user._id })
      .sort({ updatedAt: -1, _id: -1 })
      .select("title body folder tags updatedAt");
    res.json({ notes });
  } catch (error) {
    next(error);
  }
});

router.post("/", noteFields, async (req, res, next) => {
  try {
    const note = await Note.create({ ...req.noteFields, owner: req.user._id });
    res.status(201).json({ note });
  } catch (error) {
    next(error);
  }
});

router.put("/:noteId", noteFields, async (req, res, next) => {
  try {
    const note = await Note.findOneAndUpdate(req.noteFilter, req.noteFields, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!note) {
      return res.status(404).json({ message: "Note not found." });
    }

    res.json({ note });
  } catch (error) {
    next(error);
  }
});

router.delete("/:noteId", async (req, res, next) => {
  try {
    const result = await Note.deleteOne(req.noteFilter);
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Note not found." });
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  console.error("Notebook request failed:", error.name);
  return res.status(500).json({ message: "Unable to complete the notebook request." });
});

module.exports = router;

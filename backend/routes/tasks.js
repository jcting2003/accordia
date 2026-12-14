const express = require("express");
const Task = require("../models/Task");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

const objectIdPattern = /^[0-9a-fA-F]{24}$/;
const checklistError = "Provide up to 20 subtasks with titles of 1 to 200 characters.";

function isValidChecklist(items) {
  if (!Array.isArray(items) || items.length > 20) return false;

  const ids = new Set();

  for (const item of items) {
    if (!item || typeof item.title !== "string" ||
        !item.title.trim() || item.title.trim().length > 200 ||
        typeof item.completed !== "boolean") {
      return false;
    }

    if (item._id !== undefined) {
      if (typeof item._id !== "string" || !objectIdPattern.test(item._id)) {
        return false;
      }
      const id = item._id.toLowerCase();
      if (ids.has(id)) return false;
      ids.add(id);
    }
  }

  return true;
}

function checklistFields(items) {
  return items.map(({ _id, title, completed }) => ({ _id, title, completed }));
}


// Every route below requires a signed-in user.
router.use(requireAuth);
router.param("taskId", async (req, res, next, taskId) => {
  try {
    // MongoDB ObjectIds contain 24 hexadecimal characters.
    if (!objectIdPattern.test(taskId)) {
      return res.status(400).json({
        message: "Invalid task ID.",
      });
    }

    const filter = { _id: taskId };

    // Regular users may access only their own tasks.
    if (req.user.role !== "admin") {
      filter.owner = req.user._id;
    }

    const task = await Task.findOne(filter);

    if (!task) {
      return res.status(404).json({
        message: "Task not found.",
      });
    }

    req.task = task;
    next();
  } catch (error) {
    console.error("Task lookup failed:", error.name);

    return res.status(500).json({
      message: "Unable to retrieve task.",
    });
  }
});
// Create a task.
router.post("/", async (req, res) => {
  try {
    const { title, description, status, dueDate, subtasks = [] } = req.body || {};

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "A task title is required.",
      });
    }

    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: "Description must be text.",
      });
    }

    if (
      status !== undefined &&
      !["todo", "in-progress", "done"].includes(status)
    ) {
      return res.status(400).json({
        message: "Status must be todo, in-progress, or done.",
      });
    }

    if (
      dueDate !== undefined &&
      dueDate !== null &&
      (typeof dueDate !== "string" ||
        Number.isNaN(Date.parse(dueDate)))
    ) {
      return res.status(400).json({
        message: "Due date must be a valid date string or null.",
      });
    }

    if (!isValidChecklist(subtasks)) {
      return res.status(400).json({ message: checklistError });
    }

    const task = await Task.create({
      title,
      description,
      status,
      dueDate,
      owner: req.user._id,
      subtasks: checklistFields(subtasks),
    });

    return res.status(201).json({
      message: "Task created successfully.",
      task,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Check your task fields and their length limits.",
      });
    }

    console.error("Task creation failed:", error.name);

    return res.status(500).json({
      message: "Unable to create task.",
    });
  }
});

// List tasks visible to the current user.
router.get("/", async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { owner: req.user._id };

    const tasks = await Task.find(filter).sort({
      createdAt: -1,
    });

    return res.status(200).json({ tasks });
  } catch (error) {
    console.error("Task listing failed:", error.name);

    return res.status(500).json({
      message: "Unable to retrieve tasks.",
    });
  }
});
router.get("/:taskId", (req, res) => {
  return res.status(200).json({
    task: req.task,
  });
});

router.patch("/:taskId", async (req, res) => {
  try {
    const updates = req.body;

    if (
      !updates ||
      typeof updates !== "object" ||
      Array.isArray(updates)
    ) {
      return res.status(400).json({
        message: "Send a JSON object containing the changes.",
      });
    }

    const allowedFields = ["title", "description", "status", "dueDate", "subtasks", "subtaskCompletion"];
    const fields = Object.keys(updates);

    if (
      fields.length === 0 ||
      fields.some((field) => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        message: "The request contains unsupported task fields.",
      });
    }

    if (
      "title" in updates &&
      (typeof updates.title !== "string" || !updates.title.trim())
    ) {
      return res.status(400).json({
        message: "A task title is required.",
      });
    }

    if (
      "description" in updates &&
      typeof updates.description !== "string"
    ) {
      return res.status(400).json({
        message: "Description must be text.",
      });
    }

    if (
      "status" in updates &&
      !["todo", "in-progress", "done"].includes(updates.status)
    ) {
      return res.status(400).json({
        message: "Status must be todo, in-progress, or done.",
      });
    }

    if (
      "dueDate" in updates &&
      updates.dueDate !== null &&
      (typeof updates.dueDate !== "string" ||
        Number.isNaN(Date.parse(updates.dueDate)))
    ) {
      return res.status(400).json({
        message: "Due date must be a valid date string or null.",
      });
    }

    if ("subtasks" in updates && !isValidChecklist(updates.subtasks)) {
      return res.status(400).json({ message: checklistError });
    }

    if ("subtaskCompletion" in updates) {
      const { id, completed } = updates.subtaskCompletion || {};

      if (fields.length !== 1 || typeof id !== "string" ||
          !objectIdPattern.test(id) || typeof completed !== "boolean") {
        return res.status(400).json({ message: "Provide a subtask ID and completion state." });
      }

      const subtask = req.task.subtasks.id(id);
      if (!subtask) {
        return res.status(404).json({ message: "Subtask not found. Refresh your tasks and try again." });
      }

      subtask.completed = completed;
    } else {
      for (const field of fields) {
        req.task[field] = field === "subtasks"
          ? checklistFields(updates.subtasks)
          : updates[field];
      }
    }


    await req.task.save();

    return res.status(200).json({
      message: "Task updated successfully.",
      task: req.task,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Check your task fields and their length limits.",
      });
    }

    if (error.name === "VersionError" || error.name === "DocumentNotFoundError") {
      return res.status(409).json({
        message: "This task changed while you were saving. Refresh your tasks and try again.",
      });
    }

    console.error("Task update failed:", error.name);

    return res.status(500).json({
      message: "Unable to update task.",
    });
  }
});

router.delete("/:taskId", async (req, res) => {
  try {
    await req.task.deleteOne();

    return res.status(200).json({
      message: "Task deleted successfully.",
    });
  } catch (error) {
    console.error("Task deletion failed:", error.name);

    return res.status(500).json({
      message: "Unable to delete task.",
    });
  }
});
module.exports = router;

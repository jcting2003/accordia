const mongoose = require("mongoose");


const subtaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  completed: { type: Boolean, default: false, required: true },
});

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: [200, "Title must be at most 200 characters"],
    },

    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [5000, "Description must be at most 5000 characters"],
    },

    status: {
      type: String,
      enum: ["todo", "in-progress", "done"],
      default: "todo",
    },

    dueDate: {
      type: Date,
      default: null,
    },

    subtasks: {
      type: [subtaskSchema],
      default: [],
      validate: [(items) => items.length <= 20, "A task can have up to 20 subtasks"],
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  }
);

// The checklist and its parent status are saved together.
taskSchema.pre("validate", function () {
  if (this.subtasks.length === 0) return;

  if (this.subtasks.every((item) => item.completed)) {
    this.status = "done";
  } else if (
    this.status === "done" ||
    (this.status === "todo" && this.subtasks.some((item) => item.completed))
  ) {
    this.status = "in-progress";
  }
});

// Support listing a user's tasks, newest first.
taskSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model("Task", taskSchema);

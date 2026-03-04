const Comment = require("../models/Comment");
const Task = require("../models/Task");
const Team = require("../models/Team");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");

function attachmentFromFile(file, userId) {
  return {
    fileName: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    url: `/uploads/${file.filename}`,
    uploadedBy: userId
  };
}

async function getAuthorizedTask(taskId, userId) {
  const task = await Task.findById(taskId).select("_id team");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const canAccess = await Team.exists({
    _id: task.team,
    "members.user": userId
  });

  if (!canAccess) {
    throw new ApiError(403, "You do not have access to this task");
  }

  return task;
}

const listTaskComments = asyncHandler(async (req, res) => {
  const task = await getAuthorizedTask(req.params.taskId, req.user._id);

  const comments = await Comment.find({ task: task._id })
    .populate("author", "name email")
    .sort({ createdAt: 1 });

  res.status(200).json({ comments });
});

const createTaskComment = asyncHandler(async (req, res) => {
  const task = await getAuthorizedTask(req.params.taskId, req.user._id);
  const files = req.files || [];
  const text = (req.body.text || "").trim();

  if (!text) {
    throw new ApiError(400, "Comment text is required");
  }

  const attachments = files.map((file) => attachmentFromFile(file, req.user._id));

  const comment = await Comment.create({
    task: task._id,
    team: task.team,
    author: req.user._id,
    text,
    attachments
  });

  const populatedComment = await Comment.findById(comment._id)
    .populate("author", "name email")
    .populate("attachments.uploadedBy", "name email");

  res.status(201).json({
    message: "Comment added",
    comment: populatedComment
  });
});

module.exports = {
  listTaskComments,
  createTaskComment
};

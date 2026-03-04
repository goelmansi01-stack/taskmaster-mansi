const Team = require("../models/Team");
const Task = require("../models/Task");
const Comment = require("../models/Comment");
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

function escapeRegex(rawText) {
  return rawText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function userIsTeamMember(teamId, userId) {
  return Team.exists({ _id: teamId, "members.user": userId });
}

async function verifyTaskAccess(taskId, userId) {
  const task = await Task.findById(taskId)
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email")
    .populate("team", "name owner members");

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const hasAccess = task.team.members.some((member) => member.user.toString() === userId.toString());

  if (!hasAccess) {
    throw new ApiError(403, "You do not have access to this task");
  }

  return task;
}

const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    dueDate,
    status,
    priority,
    tags,
    teamId,
    assignedTo
  } = req.body;

  const hasTeamAccess = await userIsTeamMember(teamId, req.user._id);

  if (!hasTeamAccess) {
    throw new ApiError(403, "You are not a member of this team");
  }

  if (assignedTo) {
    const assigneeIsMember = await userIsTeamMember(teamId, assignedTo);

    if (!assigneeIsMember) {
      throw new ApiError(400, "Assignee must be a member of the team");
    }
  }

  const task = await Task.create({
    title,
    description,
    dueDate,
    status,
    priority,
    tags: Array.isArray(tags) ? tags : [],
    team: teamId,
    createdBy: req.user._id,
    assignedTo: assignedTo || null,
    completedAt: status === "completed" ? new Date() : null
  });

  const populatedTask = await Task.findById(task._id)
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email")
    .populate("team", "name");

  res.status(201).json({
    message: "Task created",
    task: populatedTask
  });
});

const listTasks = asyncHandler(async (req, res) => {
  const {
    status,
    priority,
    teamId,
    assignedTo,
    search,
    sortBy = "createdAt",
    sortOrder = "desc",
    page = 1,
    limit = 20
  } = req.query;

  const userTeams = await Team.find({ "members.user": req.user._id }).select("_id");
  const userTeamIds = userTeams.map((team) => team._id.toString());

  if (userTeamIds.length === 0) {
    return res.status(200).json({
      tasks: [],
      pagination: {
        total: 0,
        page: Number(page),
        limit: Number(limit),
        pages: 0
      }
    });
  }

  const query = {
    team: { $in: userTeamIds }
  };

  if (teamId) {
    if (!userTeamIds.includes(teamId)) {
      throw new ApiError(403, "You do not have access to this team");
    }

    query.team = teamId;
  }

  if (status) {
    query.status = status;
  }

  if (priority) {
    query.priority = priority;
  }

  if (assignedTo) {
    query.assignedTo = assignedTo === "me" ? req.user._id : assignedTo;
  }

  if (search) {
    const pattern = escapeRegex(search);
    query.$or = [
      { title: { $regex: pattern, $options: "i" } },
      { description: { $regex: pattern, $options: "i" } }
    ];
  }

  const allowedSortFields = ["createdAt", "updatedAt", "dueDate", "priority", "status", "title"];
  const safeSortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
  const safeSortOrder = sortOrder === "asc" ? 1 : -1;

  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const skip = (safePage - 1) * safeLimit;

  const [tasks, total] = await Promise.all([
    Task.find(query)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .populate("team", "name")
      .sort({ [safeSortField]: safeSortOrder })
      .skip(skip)
      .limit(safeLimit),
    Task.countDocuments(query)
  ]);

  return res.status(200).json({
    tasks,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      pages: Math.ceil(total / safeLimit)
    }
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await verifyTaskAccess(req.params.taskId, req.user._id);

  res.status(200).json({ task });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await verifyTaskAccess(req.params.taskId, req.user._id);
  const originalTeamId = task.team._id;

  const allowedFields = [
    "title",
    "description",
    "dueDate",
    "status",
    "priority",
    "tags",
    "assignedTo"
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      task[field] = req.body[field];
    }
  });

  if (req.body.assignedTo !== undefined && req.body.assignedTo !== null) {
    const assigneeIsMember = await userIsTeamMember(originalTeamId, req.body.assignedTo);

    if (!assigneeIsMember) {
      throw new ApiError(400, "Assignee must be a member of the team");
    }
  }

  if (task.status === "completed") {
    task.completedAt = task.completedAt || new Date();
  } else {
    task.completedAt = null;
  }

  await task.save();

  const populatedTask = await Task.findById(task._id)
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email")
    .populate("team", "name");

  res.status(200).json({
    message: "Task updated",
    task: populatedTask
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await verifyTaskAccess(req.params.taskId, req.user._id);

  const userIsCreator = task.createdBy._id.toString() === req.user._id.toString();
  const userIsTeamOwner = task.team.owner.toString() === req.user._id.toString();

  if (!userIsCreator && !userIsTeamOwner) {
    throw new ApiError(403, "Only the task creator or team owner can delete this task");
  }

  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();

  res.status(204).send();
});

const markTaskCompleted = asyncHandler(async (req, res) => {
  const task = await verifyTaskAccess(req.params.taskId, req.user._id);

  task.status = "completed";
  task.completedAt = new Date();
  await task.save();

  res.status(200).json({
    message: "Task marked as completed",
    task
  });
});

const assignTask = asyncHandler(async (req, res) => {
  const { assigneeId } = req.body;
  const task = await verifyTaskAccess(req.params.taskId, req.user._id);

  const assigneeIsMember = await userIsTeamMember(task.team._id, assigneeId);

  if (!assigneeIsMember) {
    throw new ApiError(400, "Assignee must be a member of the team");
  }

  task.assignedTo = assigneeId;
  await task.save();

  const updatedTask = await Task.findById(task._id)
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email")
    .populate("team", "name");

  res.status(200).json({
    message: "Task assigned",
    task: updatedTask
  });
});

const addTaskAttachments = asyncHandler(async (req, res) => {
  const task = await verifyTaskAccess(req.params.taskId, req.user._id);
  const files = req.files || [];

  if (files.length === 0) {
    throw new ApiError(400, "At least one attachment is required");
  }

  const newAttachments = files.map((file) => attachmentFromFile(file, req.user._id));

  task.attachments.push(...newAttachments);
  await task.save();

  res.status(200).json({
    message: "Attachments uploaded",
    attachments: newAttachments
  });
});

module.exports = {
  createTask,
  listTasks,
  getTaskById,
  updateTask,
  deleteTask,
  markTaskCompleted,
  assignTask,
  addTaskAttachments
};

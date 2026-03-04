const express = require("express");
const { body, param, query } = require("express-validator");
const auth = require("../middleware/auth");
const upload = require("../middleware/upload");
const validateRequest = require("../middleware/validateRequest");
const {
  createTask,
  listTasks,
  getTaskById,
  updateTask,
  deleteTask,
  markTaskCompleted,
  assignTask,
  addTaskAttachments
} = require("../controllers/taskController");
const {
  listTaskComments,
  createTaskComment
} = require("../controllers/commentController");

const router = express.Router();

router.use(auth);

router.get(
  "/",
  [
    query("status").optional().isIn(["open", "in_progress", "completed"]),
    query("priority").optional().isIn(["low", "medium", "high"]),
    query("teamId").optional().isMongoId().withMessage("teamId must be a valid ID"),
    query("assignedTo")
      .optional()
      .custom((value) => value === "me" || /^[a-f\\d]{24}$/i.test(value))
      .withMessage("assignedTo must be 'me' or a valid user ID"),
    query("search").optional().isString(),
    query("sortBy").optional().isString(),
    query("sortOrder").optional().isIn(["asc", "desc"]),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 })
  ],
  validateRequest,
  listTasks
);

router.post(
  "/",
  [
    body("title").trim().notEmpty().withMessage("Title is required"),
    body("description").optional().isString(),
    body("dueDate").optional().isISO8601().withMessage("dueDate must be a valid date"),
    body("status").optional().isIn(["open", "in_progress", "completed"]),
    body("priority").optional().isIn(["low", "medium", "high"]),
    body("tags").optional().isArray(),
    body("teamId").isMongoId().withMessage("Valid teamId is required"),
    body("assignedTo").optional({ nullable: true }).isMongoId()
  ],
  validateRequest,
  createTask
);

router.get(
  "/:taskId",
  [param("taskId").isMongoId().withMessage("Valid taskId is required")],
  validateRequest,
  getTaskById
);

router.patch(
  "/:taskId",
  [
    param("taskId").isMongoId().withMessage("Valid taskId is required"),
    body("title").optional().trim().notEmpty(),
    body("description").optional().isString(),
    body("dueDate").optional({ nullable: true }).isISO8601(),
    body("status").optional().isIn(["open", "in_progress", "completed"]),
    body("priority").optional().isIn(["low", "medium", "high"]),
    body("tags").optional().isArray(),
    body("assignedTo").optional({ nullable: true }).isMongoId()
  ],
  validateRequest,
  updateTask
);

router.delete(
  "/:taskId",
  [param("taskId").isMongoId().withMessage("Valid taskId is required")],
  validateRequest,
  deleteTask
);

router.patch(
  "/:taskId/complete",
  [param("taskId").isMongoId().withMessage("Valid taskId is required")],
  validateRequest,
  markTaskCompleted
);

router.patch(
  "/:taskId/assign",
  [
    param("taskId").isMongoId().withMessage("Valid taskId is required"),
    body("assigneeId").isMongoId().withMessage("Valid assigneeId is required")
  ],
  validateRequest,
  assignTask
);

router.post(
  "/:taskId/attachments",
  [param("taskId").isMongoId().withMessage("Valid taskId is required")],
  validateRequest,
  upload.array("attachments", 5),
  addTaskAttachments
);

router.get(
  "/:taskId/comments",
  [param("taskId").isMongoId().withMessage("Valid taskId is required")],
  validateRequest,
  listTaskComments
);

router.post(
  "/:taskId/comments",
  [param("taskId").isMongoId().withMessage("Valid taskId is required")],
  validateRequest,
  upload.array("attachments", 5),
  createTaskComment
);

module.exports = router;

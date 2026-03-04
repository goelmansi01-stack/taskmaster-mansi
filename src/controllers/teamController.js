const Team = require("../models/Team");
const User = require("../models/User");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const generateInviteCode = require("../utils/inviteCode");

function isMember(team, userId) {
  return team.members.some((member) => {
    const memberId = member.user?._id || member.user;
    return memberId?.toString() === userId.toString();
  });
}

const createTeam = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const team = await Team.create({
    name,
    description,
    owner: req.user._id,
    members: [
      {
        user: req.user._id,
        role: "owner"
      }
    ]
  });

  await User.updateOne(
    { _id: req.user._id },
    { $addToSet: { teams: team._id } }
  );

  res.status(201).json({
    message: "Team created",
    team
  });
});

const listTeams = asyncHandler(async (req, res) => {
  const teams = await Team.find({ "members.user": req.user._id })
    .populate("owner", "name email")
    .populate("members.user", "name email")
    .sort({ createdAt: -1 });

  res.status(200).json({ teams });
});

const getTeamById = asyncHandler(async (req, res) => {
  const { teamId } = req.params;

  const team = await Team.findById(teamId)
    .populate("owner", "name email")
    .populate("members.user", "name email");

  if (!team) {
    throw new ApiError(404, "Team not found");
  }

  if (!isMember(team, req.user._id)) {
    throw new ApiError(403, "You are not a member of this team");
  }

  res.status(200).json({ team });
});

const joinTeam = asyncHandler(async (req, res) => {
  const inviteCode = req.body.inviteCode.trim().toUpperCase();
  const team = await Team.findOne({ inviteCode });

  if (!team) {
    throw new ApiError(404, "Invalid invite code");
  }

  if (!isMember(team, req.user._id)) {
    team.members.push({ user: req.user._id, role: "member" });
    await team.save();

    await User.updateOne(
      { _id: req.user._id },
      { $addToSet: { teams: team._id } }
    );
  }

  res.status(200).json({
    message: "You have joined the team",
    team
  });
});

const regenerateInviteCode = asyncHandler(async (req, res) => {
  const { teamId } = req.params;
  const team = await Team.findById(teamId);

  if (!team) {
    throw new ApiError(404, "Team not found");
  }

  if (team.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Only the team owner can regenerate invite code");
  }

  let updated = false;

  for (let attempt = 0; attempt < 5 && !updated; attempt += 1) {
    team.inviteCode = generateInviteCode();

    try {
      await team.save();
      updated = true;
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }
  }

  if (!updated) {
    throw new ApiError(500, "Unable to generate a unique invite code");
  }

  res.status(200).json({
    message: "Invite code regenerated",
    inviteCode: team.inviteCode
  });
});

module.exports = {
  createTeam,
  listTeams,
  getTeamById,
  joinTeam,
  regenerateInviteCode
};

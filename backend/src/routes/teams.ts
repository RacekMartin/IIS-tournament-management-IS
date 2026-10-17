import { Router, type Request, type Response } from "express";
import multer from "multer";
import { unlink, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { db } from "../../prisma/db.js";
import { TEAM_LOGO_DIR, logoExtension } from "../uploads.js";

const router = Router();

// Logo uploads are held in memory until validated, then written to disk as
// "/uploads/teams/<teamId>.<ext>" so the path is stable per team.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// GET /api/teams
router.get("/", async (_req, res) => {
  const teams = await db.team.findMany({
    where: { isDeleted: false },
    include: {
      creator: true,
      leader: true,
      members: { include: { user: true } },
    },
  });
  res.json(teams);
});

// GET /api/teams/:id
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const team = await db.team.findFirst({
    where: { id, isDeleted: false },
    include: {
      creator: true,
      leader: true,
      members: { include: { user: true } },
      participations: { include: { tournament: true } },
    },
  });
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  res.json(team);
});

// PUT /api/teams/:id
// Updates the team name and description.
// TODO: Auth that the caller is the team's leader or creator.
router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { name, description } = req.body ?? {};
  if (typeof name !== "string" || !name.trim()) {
    res.status(400).json({ error: "Name is required" });
    return;
  }

  const team = await db.team.findUnique({ where: { id } });
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }

  const data = {
    name: name.trim(),
    description:
      typeof description === "string" && description.trim()
        ? description.trim()
        : null,
  };

  try {
    const updated = await db.team.update({ where: { id }, data });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update team" });
  }
});

// POST /api/teams/:id/logo
// multipart/form-data with a single "logo" file field. Stores the image as
// /uploads/teams/<id>.<ext> and sets team.logo to that path.
// TODO: Auth that the caller is the team's leader or creator.
router.post("/:id/logo", (req, res, next) => {
  upload.single("logo")(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err) {
      next(err);
      return;
    }
    handleLogoUpload(req, res).catch(next);
  });
});

async function handleLogoUpload(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: "No logo file uploaded" });
    return;
  }

  const ext = logoExtension(req.file.mimetype);
  if (!ext) {
    res.status(400).json({ error: "Unsupported image type" });
    return;
  }

  const team = await db.team.findUnique({ where: { id } });
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }

  const filename = `${id}${ext}`;
  const logo = `/uploads/teams/${filename}`;
  const logoPath = join(TEAM_LOGO_DIR, filename);

  try {
    await writeFile(logoPath, req.file.buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to store logo" });
    return;
  }

  let updated;
  try {
    updated = await db.team.update({ where: { id }, data: { logo } });
  } catch (err) {
    console.error(err);
    // Roll back the freshly written file so we don't leave an orphan behind.
    await unlink(logoPath).catch(() => {});
    res.status(500).json({ error: "Failed to update team" });
    return;
  }

  // Remove the previous file if it had a different extension so stale files
  // don't accumulate. Done after a successful update so `team.logo` never
  // points at a file we've already deleted.
  if (team.logo && team.logo !== logo && team.logo.startsWith("/uploads/teams/")) {
    const oldName = basename(team.logo.slice("/uploads/teams/".length));
    await unlink(join(TEAM_LOGO_DIR, oldName)).catch(() => {});
  }

  res.json(updated);
}

// POST /api/teams/:id/leave
router.post("/:id/leave", async (req, res) => {
  const teamId = Number(req.params.id);
  if (!Number.isInteger(teamId)) {
    res.status(400).json({ error: "Invalid team id" });
    return;
  }

  const { userId } = req.body ?? {};
  if (!Number.isInteger(userId)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  try {
    const membership = await db.teamMember.findUnique({
      where: { userId_teamId: { teamId, userId } },
    });

    if (!membership) {
      res.status(404).json({ error: "Membership not found" });
      return;
    }

    const team = await db.team.findUnique({ 
      where: { id: teamId } 
    });

    if (!team) {
      res.status(404).json({ error: "Team not found" });
      return;
    }

    if (team.leaderId === userId) {
      res.status(400).json({ error: "Leader cannot leave the team" });
      return;
    }

    await db.teamMember.delete({
      where: { userId_teamId: { teamId, userId } },
    });

    res.json({ message: "Successfully left the team" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to leave the team" });
  }
});

// DELETE /api/teams/:id
// TODO: the current user needs to be team creator
router.delete("/:id", async (req, res) => {
  const teamId = Number(req.params.id);
  if (!Number.isInteger(teamId)) {
    res.status(400).json({ error: "Invalid team id" });
    return;
  }

  try {
    const team = await db.team.findUnique({ where: { id: teamId } });
    if (!team) {
      res.status(404).json({ error: "Team not found" });
      return;
    }

    // Delete the team logo file if it exists
    if (team.logo && team.logo.startsWith("/uploads/teams/")) {
      const logoPath = join(TEAM_LOGO_DIR, basename(team.logo));
      await unlink(logoPath).catch(() => {});
    }

    // Soft-delete the team. Hard-deleting would fail when the team still has
    // Match/Participant references (their FKs use onDelete: NoAction).
    await db.team.update({ where: { id: teamId }, data: { isDeleted: true } });
    res.json({ message: "Team deleted successfully" });
  } 
  catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete the team" });
  }
});

// POST /api/teams/:id/make-leader
// TODO: Auth that the caller is the team's leader
router.post("/:id/make-leader", async (req, res) => {
  const teamId = Number(req.params.id);
  if (!Number.isInteger(teamId)) {
    res.status(400).json({ error: "Invalid team id" });
    return;
  }

  const { userId } = req.body;
  if (!Number.isInteger(userId)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  try {
    const team = await db.team.findUnique({ where: { id: teamId } });
    if (!team) {
      res.status(404).json({ error: "Team not found" });
      return;
    }

    const membership = await db.teamMember.findUnique({
      where: { userId_teamId: { teamId, userId } },
    });

    if (!membership) {
      res.status(404).json({ error: "Membership not found" });
      return;
    }

    const updatedTeam = await db.team.update({
      where: { id: teamId },
      data: { leaderId: userId },
    });

    res.json(updatedTeam);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to make the user the leader" });
  }
});

router.post("/:id/add-members", async (req, res) => {
  const teamId = Number(req.params.id);
  if (!Number.isInteger(teamId)) {
    res.status(400).json({ error: "Invalid team id" });
    return;
  }

  const { userId } = req.body;
  if (!Number.isInteger(userId)) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }

  try {
    const team = await db.team.findUnique({ where: { id: teamId } });
    if (!team) {
      res.status(404).json({ error: "Team not found" });
      return;
    }

    const memberCount = await db.teamMember.count({ where: { teamId } });
    if (memberCount >= team.membersLimit) {
      res.status(400).json({ error: "Team is full" });
      return;
    }

    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (user.isDeleted) {
      res.status(400).json({ error: "User is deleted" });
      return;
    }

    const existingMembership = await db.teamMember.findUnique({
      where: { userId_teamId: { teamId, userId } },
    });

    if (existingMembership) {
      res.status(400).json({ error: "User is already a member of the team" });
      return;
    }

    const newMembership = await db.teamMember.create({
      data: { teamId, userId },
    });

    res.json(newMembership);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to add the user to the team" });
  }
});

// DELETE /api/teams/:id/members/:userId
// TODO: Auth that the caller is the team's leader.
router.delete("/:id/members/:userId", async (req, res) => {
  const teamId = Number(req.params.id);
  const userId = Number(req.params.userId);
  if (!Number.isInteger(teamId) || !Number.isInteger(userId)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const team = await db.team.findUnique({ where: { id: teamId } });
    if (!team) {
      res.status(404).json({ error: "Team not found" });
      return;
    }

    if (team.leaderId === userId) {
      res.status(400).json({ error: "Leader cannot be removed" });
      return;
    }

    const membership = await db.teamMember.findUnique({
      where: { userId_teamId: { teamId, userId } },
    });
    if (!membership) {
      res.status(404).json({ error: "Membership not found" });
      return;
    }

    await db.teamMember.delete({
      where: { userId_teamId: { teamId, userId } },
    });

    res.json({ message: "Member removed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to remove member" });
  }
});

export default router;

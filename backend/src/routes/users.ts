import { Router } from "express";
import { db } from "../../prisma/db.js";

const router = Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;



// GET /api/users/:id/stats
router.get("/:id/stats", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const participations = await db.participant.findMany({
    where: { userId: id },
    include: { tournament: { select: { id: true, name: true } } },
  });
  res.json(
    participations.map((p) => ({
      tournamentId: p.tournamentId,
      tournamentName: p.tournament.name,
      position: p.finalStanding,
    }))
  );
});

// GET /api/users/:id
router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const user = await db.user.findUnique({
    where: { id },
    include: {
      memberships: { include: { team: true } },
      createdTeams: true,
      ledTeams: true,
      createdTournaments: true,
    },
  });
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(user);
});

// PUT/api/users/:id
// TODO: Auth that user has permission to edit this user (either the user themselves or an admin)
router.put("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { firstName, lastName, email } = req.body;
  if (!firstName.trim() || !lastName.trim() || !email.trim()) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Invalid email format" });
    return;
  }

  try {
    const updatedUser = await db.user.update({
      where: { id },
      data: { firstName, lastName, email },
    });
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: "Failed to update user" });
  }

})
// PUT/api/users/:id/make-admin
// TODO: Auth that user has permission to edit this user (either the user themselves or an admin)
router.all("/:id/make-admin", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const updatedUser = await db.user.update({
      where: {id},
      data: {isAdmin: true},
    })
    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ error: "Failed to update user" });
  }
})

// DELETE/api/users/:id
// TODO: Auth that user has permission to edit this user (either the user themselves or an admin)
router.delete("/:id", async (req, res ) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  try {
    const deletedUser = await db.user.update({
      where: { id },
      data: { isDeleted: true },
    });
    res.json(deletedUser);
  } catch (error) {
    res.status(500).json({ error: "Failed to update user" });
  }

})



export default router;

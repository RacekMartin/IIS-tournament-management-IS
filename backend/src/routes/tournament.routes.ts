import { Router } from "express";
import * as TournamentController from '../controllers/tournament.controller.js';

const tournamentRouter = Router();

tournamentRouter.get('/:tournamentId', TournamentController.getTournament);

export default tournamentRouter;
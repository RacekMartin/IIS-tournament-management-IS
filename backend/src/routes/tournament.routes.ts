import { Router } from "express";
import * as TournamentController from '../controllers/tournament.controller.js';

const tournamentRouter = Router();

tournamentRouter.get('/:tournamentId', TournamentController.getTournament);
tournamentRouter.post('/request-join/:tournamentId', TournamentController.requestJoin);

export default tournamentRouter;
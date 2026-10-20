import { ConflictError, NotFoundError } from "../errors/errors.js";
import { RequestState } from "../generated/prisma/enums.js";
import * as TeamRepository from "../repositories/team.repository.js";

async function handleRequestJoinTeam(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    const membership = await TeamRepository.getMembership(userId, teamId);
    if (membership) {
        if (membership.joinRequestState === RequestState.UNHANDLED) {
            throw new ConflictError("team join request is already pending");
        }
        if (membership.joinRequestState === RequestState.APPROVED) {
            throw new ConflictError("already a member of this team");
        }
        throw new ConflictError("previous team join request was rejected");
    }

    if (team._count.members >= team.membersLimit) {
        throw new ConflictError("team has reached its member limit");
    }

    return TeamRepository.createJoinRequest(userId, teamId);
}

async function handleLeaveTeam(teamId: number, userId: number) {
    const team = await TeamRepository.getTeamForMembership(teamId);
    if (!team) {
        throw new NotFoundError("team not found");
    }

    if (team.leaderId === userId) {
        throw new ConflictError("team leader cannot leave without transferring leadership");
    }

    return TeamRepository.removeMembership(userId, teamId);
}

export { handleRequestJoinTeam, handleLeaveTeam };

// User routes, mounted at /api/v1/users.
// Authentication is pending frontend support; the auth middleware is kept in the
// route chains below as commented-out lines so it can be enabled later.
import { Router } from "express";
import * as UserController from "../controllers/user.controller.js";
import { authenticationMiddleware } from "../middleware/authentication.middleware.js";
import {
    adminOnlyPermissionMiddleware,
    selfOrAdminPermissionMiddleware,
} from "../middleware/userAuthorization.middleware.js";

const userRouter = Router();

// LUsers lists with possible filters in query
// Requires no middleware - the list is available to unregisterred user
userRouter.get(
    "/",
    UserController.listUsers,
);

userRouter.get(
    "/:userId/stats",
    UserController.getUserStats,
);

userRouter.get(
    "/:userId",
    UserController.getUser,
);

// The future auth check is: the user themselves or an admin.
userRouter.put(
    "/:userId",
    authenticationMiddleware,
    selfOrAdminPermissionMiddleware,
    UserController.updateUser,
);

userRouter.put(
    "/:userId/make-admin",
    authenticationMiddleware,
    adminOnlyPermissionMiddleware,
    UserController.promoteUserToAdmin,
);

// The future auth check is: the user themselves or an admin.
userRouter.delete(
    "/:userId",
    authenticationMiddleware,
    selfOrAdminPermissionMiddleware,
    UserController.deleteUser,
);

export default userRouter;

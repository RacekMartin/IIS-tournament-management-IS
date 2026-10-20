// this is implemented so the users id can be passed inside the request from the authorization middleware to the controller
// as a result of this the controller does not have to access the jwt payload again
declare global {
    namespace Express {
        interface Request {
            userId?: number;
        }
    }
}

export {};
class Middleware {

    static async cokkieExist(req, res, next) {
        next();
    }

}
export default Middleware;
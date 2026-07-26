import express from "express";
import {Client} from "pg";
import {Redis} from "ioredis";

// Middlewares Import

// cokkie to add pay_id
import cookieParser from "cookie-parser";

//  Connect redis default to 6379 
// as v r using Docker v need to add redis as host

const app = express();

// Middlewares

app.use(express.json());
app.use(cookieParser());


const redis = new Redis({
    port: 6379,
    host: "redis"
});


const client = new Client({
    host: "postgres",
    port: 5432,
    database:process.env.database || "test",
    user: "test",
    password: "test"
})



const  connDb = async () => {
    try {
        await client.connect();
        console.log("Connected to the Database");
    } catch (e) {
        console.error("Error connecting to DB. Is it running yet?", e);
        // We won't throw an error here, otherwise nodemon crashes and stays stuck!
    }
} 

connDb();

app.post("/pay",async (req, res) => {


    const { amount, sender_id, recipient_id } = req.body;
    const status = req.body.status || "INITIATED";

    // Basic Validation
    if (!amount || !sender_id || !recipient_id) {
        return res.status(400).json({ success: false, error: "Missing amount, sender_id, or recipient_id in request body" });
    }

    const cookiePresent = req.cookies.pay_id;

    if(cookiePresent){
        const redisMatch = await redis.get('pay_id');
        if (redisMatch == cookiePresent){
            await client.query(
                `UPDATE payment SET status = $1 WHERE pay_id = $2`,
                ["COMPLETED", Number(cookiePresent)]
            )
        }
        return res.status(200).json({
            success: true,
            pay_id: cookiePresent,
            msg: "Payment completed"
        })
    } else {
        try {
            const q = await client.query(
                `INSERT INTO payment (status, amount, sender_id, recipient_id)
                VALUES ($1, $2, $3, $4) RETURNING pay_id`,  
                [status, Number(amount), Number(sender_id), Number(recipient_id)]
            );

            const pay_id = q.rows[0].pay_id;

            redis.set('pay_id', pay_id);

            res.cookie('pay_id', pay_id, {
                httpOnly: true,
                maxAge: 60 * 60 * 3 * 1000
            });

            return res.status(200).json({
                success: true,
                pay_id: pay_id,
                msg: "Pay id created"
            });
        } catch (err) {
            console.error('Error in query', err);
            return res.status(500).json({ success: false, error: "Database error occurred" });
        }
    }
})


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Server is running at ", PORT)
})
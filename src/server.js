require("dotenv").config();

const app = require("./app");
const { pool } = require("./config/database");

const PORT = process.env.PORT || 3000;


async function startServer() {
    try {
        await pool.connect();
        console.log("Connected to SQL Server");

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Could not start the server:", error.message);
        process.exitCode = 1;
    }
}

startServer();

const express = require('express');
const morgan = require('morgan');
const { connectDb, disconnectDb } = require('./dal/dbContext');
require('dotenv').config();

const app = express();

app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', async (req, resp) => {
    return resp.status(200).json({ result: 'Welcome to Web server' });
});

// Định tuyến các request từ client gửi yêu cầu
app.use('/api', require('./routes'));

app.use((req, resp) => {
    return resp.status(404).json({ error: `End-Point ${req.originalUrl} not found` });
});

(async () => {
    try {
        await connectDb();
        const server = app.listen(process.env.PORT, () => {
            console.log(`Server running at: http://${process.env.HOSTNAME}:${process.env.PORT}`);
        });

        const shutdown = async () => {
            server.close();
            await disconnectDb();
            process.exit(0);
        }
        process.on("SIGINT", shutdown);
        process.on("SIGTERM", shutdown);
    } catch (error) {
        console.log(`Không khởi động được server. Lỗi: ${error.message}`);
        process.exit(1);
    }
})();
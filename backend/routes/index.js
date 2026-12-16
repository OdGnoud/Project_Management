const express = require("express");
const router = express.Router();

// router.get('/health', (req, res) => {
//     res.status(200).json({ status: 'ok', message: 'API is ready' });
// });

router.use("/tasks", require("./task.routes"));

module.exports = router;

require("./server");
const express = require("express");
const router = express.Router();

router.use("/upload", require("./api/upload/crud.js"));

module.exports = router;

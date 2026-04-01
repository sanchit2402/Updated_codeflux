const express = require('express');
const router = express.Router();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

router.post('/run', (req, res) => {
    const { code } = req.body;

    const filePath = path.join(__dirname, 'temp.py');

    // Write code to file
    fs.writeFileSync(filePath, code);

    // Execute Python file
    exec(`python "${filePath}"`, (error, stdout, stderr) => {
        if (error) {
            return res.json({ output: stderr || error.message });
        }

        res.json({ output: stdout });
    });
});

module.exports = router;
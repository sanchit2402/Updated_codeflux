const { generateContent } = require("../services/ai.service");

module.exports.getReview = async (req, res) => {
    console.log("API HIT:", req.body);

    try {
        const code = req.body.code;

        if (!code) {
            return res.status(400).send("Code is required");
        }

        const response = await generateContent(code);

        res.send(response);

    } catch (err) {
        console.log("CONTROLLER ERROR:", err.message);
        res.status(500).send("AI service failed");
    }
};
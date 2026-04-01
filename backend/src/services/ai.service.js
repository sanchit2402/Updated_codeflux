require('dotenv').config();
const axios = require('axios');

async function generateContent(prompt) {
    try {
        const response = await axios.post(
            'https://openrouter.ai/api/v1/chat/completions',
            {
                model: "meta-llama/llama-3-8b-instruct",
                messages: [
                    {
                        role: "system",
                        content: `
You are a Senior Code Reviewer.

- Give structured feedback
- Mention issues clearly
- Suggest improvements
- Keep response clean and readable
`
                    },
                    {
                        role: "user",
                        content: prompt
                    }
                ]
            },
            {
                headers: {
                    "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    "Content-Type": "application/json"
                }
            }
        );

        return response.data.choices[0].message.content;

    } catch (err) {
        console.log("AI SERVICE ERROR:", err.response?.data || err.message);
        return "⚠️ AI service not working right now.";
    }
}

module.exports = { generateContent };
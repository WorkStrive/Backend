const prisma = require('./src/config/prisma');
const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

async function testAI() {
    const prompt = "Suggest 3 tasks for a Project named 'AI Test'. Format as JSON with suggestions array containing objects with title and description.";

    // Test Primary
    console.log("Testing Primary AI...");
    try {
        const res = await axios.post(`https://${process.env.RAPIDAPI_HOST}/conversationgpt4-2`, {
            messages: [{ role: "user", content: prompt }],
            system_prompt: "",
            web_access: false
        }, {
            headers: { 'x-rapidapi-key': process.env.RAPIDAPI_KEY, 'x-rapidapi-host': process.env.RAPIDAPI_HOST }
        });
        console.log("Primary Response Keys:", Object.keys(res.data));
        console.log("Primary Result Sample:", JSON.stringify(res.data).substring(0, 100));
    } catch (e) {
        console.log("Primary Failed:", e.message);
    }

    // Test Fallback
    console.log("\nTesting Fallback AI...");
    try {
        const res = await axios.post(process.env.RAPIDAPI_FALLBACK_URL, {
            messages: [{ role: "user", content: prompt }],
            web_access: false
        }, {
            headers: { 'x-rapidapi-key': process.env.RAPIDAPI_KEY, 'x-rapidapi-host': process.env.RAPIDAPI_FALLBACK_HOST }
        });
        console.log("Fallback Response Keys:", Object.keys(res.data));
        console.log("Fallback Result Sample:", JSON.stringify(res.data).substring(0, 500));
    } catch (e) {
        console.log("Fallback Failed:", e.message);
    }
}

testAI();

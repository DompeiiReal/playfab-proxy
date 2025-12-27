const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();

/**
 * REQUIRED FOR WISPBYTE / CLOUD HOSTING
 */
const PORT = process.env.PORT || 3000;
const PLAYFAB_TITLE_ID = process.env.PLAYFAB_TITLE_ID;

/**
 * SAFETY CHECK
 */
if (!PLAYFAB_TITLE_ID) {
    console.error("ERROR: PLAYFAB_TITLE_ID environment variable is required.");
    process.exit(1);
}

/**
 * MIDDLEWARE
 */
app.use(cors()); // Needed for WebGL / browsers
app.use(express.json()); // Replaces body-parser

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

/**
 * PLAYFAB PROXY FUNCTION
 */
async function proxyPlayFabClient(endpoint, body, sessionTicket) {
    try {
        const url = `https://${PLAYFAB_TITLE_ID}.playfabapi.com${endpoint}`;

        const headers = {
            "Content-Type": "application/json"
        };

        if (sessionTicket) {
            headers["X-Authorization"] = sessionTicket;
        }

        const response = await axios.post(url, body || {}, { headers });
        return response.data;
    } catch (err) {
        console.error("PlayFab Error:", err?.response?.data || err.message);
        return err.response?.data || {
            error: "Unknown PlayFab error"
        };
    }
}

/**
 * CATCH-ALL ROUTE (FORWARD EVERYTHING TO PLAYFAB)
 */
app.all('*', async (req, res) => {
    let sessionTicket =
        req.headers['x-sessionticket'] ||
        req.body?.SessionTicket ||
        null;

    const data = await proxyPlayFabClient(
        req.path,
        req.body,
        sessionTicket
    );

    res.json(data);
});

/**
 * START SERVER
 */
app.listen(PORT, () => {
    console.log(`✅ PlayFab Proxy running on port ${PORT}`);
});

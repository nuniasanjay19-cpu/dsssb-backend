const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// =================================================================
// 1. DATABASE CONNECTION (Replace this string with your Atlas URI)
// =================================================================
const MONGO_URI = "mongodb+srv://YOUR_DB_USERNAME:YOUR_DB_PASSWORD@cluster0.xxxx.mongodb.net/dsssb_exam?retryWrites=true&w=majority";

mongoose.connect(MONGO_URI)
  .then(() => console.log("💾 Safely connected to permanent MongoDB Cloud Database!"))
  .catch(err => console.error("Database connection error:", err));

// =================================================================
// 2. DATABASE SCHEMA (Defines exactly how data is structured)
// =================================================================
const ScoreSchema = new mongoose.Schema({
    name: { type: String, required: true },
    score: { type: Number, required: true },
    timeSpent: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now }
});

const Score = mongoose.model('Score', ScoreSchema);

// =================================================================
// 3. SECURE ENDPOINT (Saves to database and calculates real ranks)
// =================================================================
app.post('/api/submit-score', async (req, res) => {
    try {
        const { name, score, timeSpent } = req.body;

        // Save the new student score document to MongoDB
        const newEntry = new Score({
            name: name,
            score: parseFloat(score),
            timeSpent: parseInt(timeSpent)
        });
        await newEntry.save();

        // Pull all entries from the database to calculate live leaderboard rankings
        const allScores = await Score.find({});

        // Sort strategy: Highest marks win. Tie-breaker goes to faster time.
        allScores.sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }
            return a.timeSpent - b.timeSpent;
        });

        // Track down exactly where the current student landed in the overall database list
        const totalParticipants = allScores.length;
        const calculatedRank = allScores.findIndex(entry => 
            entry._id.toString() === newEntry._id.toString()
        ) + 1;

        // Send the real, permanent ranking details back to the front-end interface
        res.json({
            yourRank: calculatedRank,
            totalParticipants: totalParticipants
        });

    } catch (error) {
        console.error("Submission failed:", error);
        res.status(500).json({ error: "Internal Server Processing Error" });
    }
});

// Start listening for production workloads
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 DSSSB Production Server running on Port ${PORT}`);
});

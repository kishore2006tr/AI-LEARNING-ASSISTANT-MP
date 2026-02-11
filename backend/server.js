import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import path from "path";
import {fileURLToPath} from "url";
import connectDB from "./config/db.js";
import errorHandler from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";

import documentRoutes from "./routes/documentRoutes.js";
import flashcardRoutes from "./routes/flashcardRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

//es6 module dirname alternative
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
//init express app
const app = express();

connectDB();

// Middleware
app.use(
    cors({
        origin:"*",
        methods: ["GET", "POST", "PUT", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true
    })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//static folders for uploads
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

//routes will be added here
app.use("/api/auth",authRoutes);
app.use("/api/documents",documentRoutes);
app.use("/api/flashcards",flashcardRoutes);
app.use("/api/ai",aiRoutes);

// Error handling middleware (should be after routes)
app.use(errorHandler);

//404 handler

app.use((req, res) => {
   res.status(404).json({ 
    error: "Route not found",
    statuscode: 404
 });
});

//start server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});


process.on("unhandledRejection", (err) => {
    console.log(`Error: ${err.message}`);
    process.exit(1);
});
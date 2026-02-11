import express from 'express';

import {

    generateFlashcards,

    generateQuiz,

    generateSummary,

    chatWithDocument,

    explainConcept,

    getChatHistory

} from '../controllers/aiController.js';

import protect from '../middleware/auth.js';



const router = express.Router();



router.use(protect);



// AI learning assistant routes

router.post('/generate-flashcards', generateFlashcards);

router.post('/generate-quiz', generateQuiz);

router.post('/generate-summary', generateSummary);

router.post('/chat-with-document', chatWithDocument);

router.post('/explain-concept', explainConcept);

router.get('/chat-history', getChatHistory);

router.get('/list-models', listModels);



export default router;
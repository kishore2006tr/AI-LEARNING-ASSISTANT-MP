import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import ChatHistory from "../models/ChatHistory.js";
import * as geminiService from "../utils/geminiService.js";
import { findRelevantChunks } from "../utils/textChunker.js";

// @desc Generate flashcards from document content
// @route POST /api/ai/generate-flashcards
// @access Private
export const generateFlashcards = async (req, res, next) => {
  try {
    const { documentId, count = 10 } = req.body;

    if(!documentId) {
      return res.status(400).json({ 
        success: false,
        error: 'Document ID is required',
        statusCode: 400
     });
    }
    
    const document = await Document.findOne({
        _id: documentId,
        userId: req.user._id,
        status: 'completed'
    });
    
    if (!document) {
      return res.status(404).json({ 
        success: false,
        error: 'Document not found or access denied',
        statusCode: 404
     });
    }

    // Generate flashCards using Gemini

    const cardsText = await geminiService.generateFlashcards(
        document.extractedText, 
        parseInt(count)
    );
    
    // Parse the text response into flashcard objects
    const cards = [];
    const cardBlocks = cardsText.split('---').filter(block => block.trim());
    
    for (const block of cardBlocks) {
        const lines = block.trim().split('\n');
        let question = '';
        let answer = '';
        let difficulty = 'medium';
        
        for (const line of lines) {
            if (line.startsWith('Q:')) question = line.substring(2).trim();
            else if (line.startsWith('A:')) answer = line.substring(2).trim();
            else if (line.startsWith('D:')) difficulty = line.substring(2).trim();
        }
        
        if (question && answer) {
            cards.push({ question, answer, difficulty });
        }
    }
    
    //save to database
    const flashcards = await Flashcard.insertMany(
      cards.map(card => ({
        userId: req.user._id,
        documentId: document._id,
        front: card.question,
        back: card.answer,
        difficulty: card.difficulty,
        reviewCount: 0,
        isStarred: false
      }))
    );
    
    res.status(201).json({
        success: true,
        message: 'Flashcards generated successfully',
        data: flashcards
    });
  } catch (error) {
    next(error)
  }
};

// Generate quiz from document content
// @route POST /api/ai/generate-quiz
// @access Private
export const generateQuiz = async (req, res) => {
  try {
    const { documentId, questionCount = 5, difficulty = 'medium' } = req.body;
    
    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const quiz = await geminiService.generateQuiz(document.extractedText, questionCount, difficulty);
    
    const savedQuiz = await Quiz.create({
      ...quiz,
      documentId,
      userId: req.user?.id
    });

    res.json({ quiz: savedQuiz });
  } catch (error) {
    console.error('Error generating quiz:', error);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
};

// Generate summary of document content
export const generateSummary = async (req, res) => {
  try {
    const { documentId, length = 'medium' } = req.body;
    
    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const summary = await geminiService.generateSummary(document.extractedText, length);
    
    res.json({ summary });
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
};

// Chat with document content
export const chatWithDocument = async (req, res) => {
  try {
    const { message, documentId, sessionId } = req.body;
    
    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required' });
    }
    
    const document = await Document.findById(documentId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Get relevant chunks from the document
    const relevantChunks = findRelevantChunks(document.extractedText, message);
    const context = relevantChunks.join('\n\n');

    const response = await geminiService.chatWithDocument(message, context);
    
    // Save chat message to history
    await ChatHistory.create({
      sessionId: sessionId || req.user?.id,
      userId: req.user?.id,
      message,
      response: response.text,
      documentId,
      timestamp: new Date()
    });

    res.json({ response: response.text });
  } catch (error) {
    console.error('Error in document chat:', error);
    res.status(500).json({ error: 'Failed to process document chat message' });
  }
};

// Explain a concept
export const explainConcept = async (req, res) => {
  try {
    const { concept, detailLevel = 'medium' } = req.body;
    
    const explanation = await geminiService.explainConcept(concept, detailLevel);
    
    res.json({ explanation });
  } catch (error) {
    console.error('Error explaining concept:', error);
    res.status(500).json({ error: 'Failed to explain concept' });
  }
};

// Get chat history (kept for historical data)
export const getChatHistory = async (req, res) => {
  try {
    const { sessionId } = req.query;
    const userId = req.user?.id;
    
    const history = await ChatHistory.find({
      $or: [
        { sessionId: sessionId || userId },
        { userId }
      ]
    }).sort({ timestamp: 1 });

    res.json({ history });
  } catch (error) {
    console.error('Error fetching chat history:', error);
    res.status(500).json({ error: 'Failed to fetch chat history' });
  }
};
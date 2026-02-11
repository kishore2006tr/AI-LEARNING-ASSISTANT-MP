import dotenv from 'dotenv';
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not defined');
    process.exit(1);
}

/**
 * Generate flashcards from text
 * @param {string} text - The text content
 * @param {number} count - Number of flashcards to generate
 * @returns {Promise<Array<{question: string, answer: string, difficulty: string}>} - Generated flashcards text
 */
export const generateFlashcards = async (text, count = 10) => {
    if (!text || text.trim() === "") {
        throw new Error("Text is required");
    }

    const prompt = `
Generate ${count} flashcards from the following content.

Format each flashcard as:
Q: [Question]
A: [Answer]
D: [Difficulty: easy/medium/hard]

Separate each flashcard with "---"

Content:
${text.substring(0, 15000)}

Return flashcards only.`;

    try {
        console.log("Calling Gemini API...");
        
        const result = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: prompt,
        });

        if (!result?.text) {
            throw new Error("Empty Gemini response");
        }

        console.log("Flashcards generated successfully");
        return result.text;
        
    } catch (error) {
        console.error("Gemini Service Error:", error.message);
        throw new Error(`Failed to generate flashcards: ${error.message}`);
    }
};

/**
 * Generate quiz questions
 * @param {string} text - The text to generate quiz questions from
 * @param {number} questionCount - Number of questions to generate
 * @param {string} difficulty - Difficulty level (easy, medium, hard)
 * @returns {Promise<Object>} - Quiz object with questions
 */
export const generateQuiz = async (text, questionCount=5, difficulty='medium') => {
    const prompt = `Generate exactly ${questionCount} multiple choice quiz questions from text.
    Format each question as:
    Q: [Question text]
    A: [Option A]
    B: [Option B]
    C: [Option C]
    D: [Option D]
    Correct: [Correct option letter]
    Explanation: [Brief explanation of why this is correct]
    
    Seperate each question with "---"
    
    Text:
    ${text.substring(0, 15000)}`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error('Error generating quiz:', error);
        throw new Error('Failed to generate quiz');
    }
};

/**
 * Generate summary of text
 * @param {string} text - The text to summarize
 * @param {string} length - Summary length (short, medium, long)
 * @returns {Promise<string>} - Generated summary
 */
export const generateSummary = async (text, length='medium') => {
    const lengthGuide = {
        short: '1-2 sentences',
        medium: '2-3 paragraphs',
        long: '3-4 paragraphs'
    };

    const prompt = `Summarize the following text in ${lengthGuide[length] || lengthGuide.medium}.
    Focus on the main points and key information.
    
    Text:
    ${text.substring(0, 15000)}`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error('Error generating summary:', error);
        throw new Error('Failed to generate summary');
    }
};

/**
 * Chat with document content
 * @param {string} message - User message/question
 * @param {string} documentContent - Document content to chat with
 * @returns {Promise<Object>} - AI response based on document
 */
export const chatWithDocument = async (message, documentContent) => {
    const prompt = `You are an AI learning assistant helping a student understand their study material. 
    Use only the provided document content to answer questions accurately. If the document doesn't contain the answer, say so politely.
    
    Document Content:
    ${documentContent}
    
    Student's Question:
    ${message}
    
    Provide a helpful, educational response based only on the document content above.`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error('Error in document chat:', error);
        throw new Error('Failed to process document chat message');
    }
};

/** 
 * Explain a concept
 * @param {string} concept - Concept to explain
 * @param {string} detailLevel - Detail level (basic, medium, advanced)
 * @returns {Promise<string>} - Concept explanation
 */
export const explainConcept = async (concept, detailLevel='medium') => {
    const detailGuide = {
        basic: 'simple terms for beginners',
        medium: 'moderate detail with examples',
        advanced: 'comprehensive explanation with technical details'
    };

    const prompt = `Explain the concept of "${concept}" in ${detailGuide[detailLevel] || detailGuide.medium}.
    Include relevant examples and make it easy to understand.`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash-exp',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error('Error explaining concept:', error);
        throw new Error('Failed to explain concept');
    }
};

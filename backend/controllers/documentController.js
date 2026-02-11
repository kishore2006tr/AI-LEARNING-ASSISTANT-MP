import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import { extractTextFromPDF } from "../utils/pdfParser.js";
import { chunkText } from "../utils/textChunker.js";
import fs from 'fs/promises';
import mongoose from "mongoose";


//@desc Upload document
//@route POST /api/documents/upload
//@access Private
export const uploadDocument = async (req, res, next) => {
    try {
        if (!req.file){
            return res.status(400).json({
                success: false,
                error: "pls upload a pdf file",
                statusCode: 400,
            });
        }
        const {title} = req.body;

        if (!title){
            //Delete uploaded file if no title provided
           await fs.unlink(req.file.path)
           return res.status(400).json({
            success: false,
            error: "pls provide a title",
            statusCode: 400,
           });
        }
        

        //create document record 

        const document = await Document.create({
            userId: req.user._id,
            title,
            fileName: req.file.originalname,
            filePath: req.file.path,
            fileSize: req.file.size,
            status: "processing",
        });

        // Process PDF asynchronously in background
        processPDFAsync(document._id, req.file.path).catch(err => {
            console.error("Error processing PDF:", err);
        });
        
        res.status(200).json({
            success: true,
            data: document,
            message: "Document uploaded successfully. Processing in background...",
        });
        
    } catch (error) {
        
        //clean up file on error 
        if(req.file) {
            await fs.unlink(req.file.path).catch(() => {});
        }
        next(error);
    }
};

 // Async PDF processing function
const processPDFAsync = async (documentId, filePath) => {
    try {
        console.log(`Starting PDF processing for document ${documentId}`);
        
        const { text, numPages } = await extractTextFromPDF(filePath);
        const chunks = chunkText(text);
        
        console.log(`Updating document ${documentId} with status: completed`);
        
        // Update document with extracted data
        await Document.findByIdAndUpdate(documentId, {
            extractedText: text,
            numPages,
            chunks: chunks.map(chunk => ({
                content: chunk.content,
                chunkIndex: chunk.chunkIndex,
                pageNumber: chunk.pageNumber
            })),
            status: "completed"
        });
        
        console.log(`Document ${documentId} processed successfully`);
        
    } catch (error) {
        console.error(`Error processing document ${documentId}:`, error);
        
        await Document.findByIdAndUpdate(documentId, {
            status: "failed",
            error: error.message
        });
    }
};

//@desc Get documents
//@route GET /api/documents
//@access Private
export const getDocuments = async(req, res, next) => {
    try {
        const documents = await Document.aggregate([
    {
        $match: {userId: new mongoose.Types.ObjectId(req.user._id)      },
    
    },
    {
        $lookup: {
            from: 'flashcards',
            localField: '_id',
            foreignField: 'documentId',
            as: 'flashcards'
        }
    },
    {
        $lookup:{
            from: 'quizzes',
            localField: '_id',
            foreignField: 'documentId',
            as: 'quizzes'
        }
    },
    {
        $addFields: {
            flashcardCount: { $size: '$flashcards' },
            quizCount: { $size: '$quizzes' }
        }
    },
    {
        $project: {
            extractedText: 0,
            chunks: 0,
            flashcards: 0,
            quizzes: 0,
            
        }
    },
    {
        $sort: { uploadDate: -1}
    }
    
    ]);
    
    res.status(200).json({
        success: true,
        data: documents,
        count: documents.length,
    });
    } catch (error) {
        
    }
};

//@desc Get document
//@route GET /api/documents/:id
//@access Private
export const getDocument = async(req, res, next) => {
    try {
        const document = await Document.findOne({
            _id: req.params.id,
            userId: req.user._id
        });

        if(!document){
            return res.status(404).json({
                success: false,
                error: "Document not found",
                statusCode: 404,
            });
        }
        //get counts of associated flashcards and quizzes
        const flashcardCount = await Flashcard.countDocuments({documentId: document._id, userId: req.user._id});
        const quizCount = await Quiz.countDocuments({documentId: document._id, userId: req.user._id});

        //update last accessed
        document.lastAccessed = Date.now();
        
        // Handle invalid status by fixing it before save
        if (!['processing', 'completed', 'failed'].includes(document.status)) {
            document.status = 'processing';
        }
        
        await document.save();

        // combine documents data with counts
        const documentData = document.toObject();
        documentData.flashcardCount = flashcardCount;
        documentData.quizCount = quizCount;
        
        return res.status(200).json({
            success: true,
            data: documentData,
            message: "Document retrieved successfully",
        });

    } catch (error) {
        next(error);
    }
};


//@desc Delete document
//@route DELETE /api/documents/:id
//@access Private

export const deleteDocument = async(req, res, next) => {
    try {
        const document = await Document.findOne({
            _id: req.params.id,
            userId: req.user._id
        });
        
          if(!document){
            return res.status(404).json({
                success: false,
                error: "Document not found",
                statusCode: 404,
            });
          }
          
          //delete associated flashcards and quizzes
          await fs.unlink(document.filePath).catch(() => {});

          // delete document
          await document.deleteOne();

          res.status(200).json({
            success: true,
            message: "Document deleted successfully",
          });
          
    } catch (error) {
        next(error);
    }
};

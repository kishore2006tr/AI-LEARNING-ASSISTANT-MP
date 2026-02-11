import fs from 'fs/promises';
import {PDFParse} from 'pdf-parse';

/**
 * extract text from pdf
 * @param {string} filePath - path to pdf file
 * @returns {Promise<{text: string,numPages: number}>}
 */
export const extractTextFromPDF = async (filePath) => {
    try {
    const dataBuffer = await fs.readFile(filePath);
    //pdf-parse returns a promise,not a buffer 
    const parser = new PDFParse(new Uint8Array(dataBuffer));
    const data = await parser.getText();
    return { 
        text: data.text, 
        numPages: data.numpages,
        info: data.info,
    };
} catch (error) {    
    console.error("Error parsing PDF:", error);
    throw new Error("Failed to parse PDF");
}
};



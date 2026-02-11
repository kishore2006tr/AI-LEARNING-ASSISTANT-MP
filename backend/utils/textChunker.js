/**
 * Split text into chunks
 * @param {string} text - text to split
 * @param {number} chunkSize - size of each chunk
 * @param {number} Overlap - overlap between chunks
 * @returns {Array<{content: string, chunkIndex: number,pageNumber: number}>} - array of chunks
 */
export const chunkText = (text, chunkSize=500, overlap =50) => {
    if(!text || text.trim() === 0) {
        return [];
    }
    //clean text while preserving new lines
    const cleanedText = text
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g,' ')
    .replace(/\n/g,'\n')
    .replace(/\n/g,'\n')
    .trim();

   //Try to split by paragraphs(single or double newlines)
   const paragraphs = cleanedText.split(/\n+/).filter(p => p.trim().length > 0);

   const chunks = [];
   let currentChunk = [];
   let currentWordCOunt = 0;
   let chunkIndex = 0;


   for(const paragraph of paragraphs){
    const paragraphWords  = paragraph.trim().split(/\s+/);
    const paragLength = paragraphWords.length;

    //If single paragraph is smaller than chunk size, add it to the current chunk
    if(paragraphWords > chunkSize){ 
       if(currentChunk.length > 0){
        chunks.push({
            content:currentChunk.join(''),
            chunkIndex,
            pageNumber: 0
        });
        // create overlap from previous chunk
        const prevChunkText = currentChunk.join('');
        const prevWords = prevChunkText.split(/\s+/);
        const overlapText = prevWords.slice(-Math.min(overlap, prevWords.length)).join(' ');

        currentChunk = [overlapText, paragraph.trim()];
        currentWordCOunt = overlapText.split(/\s+/).length + paragraphWords.length;
    }else{
        //add paragraph to current chunk
        currentChunk.push(paragraph.trim());
        currentWordCOunt += paragraphWords.length;
    }
}
 //add the last chunk
 if(currentChunk.length > 0){
    chunks.push({
        content:currentChunk.join('\n\n'),
        chunkIndex,
        pageNumber: 0
    });
 }

 //fallback: split by words
 if(chunks.length === 0 && cleanedText.length > 0){
    const allWords = cleanedText.split(/\s+/);
    for ( let i=0; i < allWords.length; i+=(chunkSize - overlap)) {
        const chunkWords = allWords.slice(i,i+chunkSize);
        chunks.push({
            content:chunkWords.join(''),
            chunkIndex: chunkIndex++,
            pageNumber: 0
        });

        if(i + chunkSize >= allWords.length) break;
    }
 }

 return chunks;
};
};

 /**
  * find relevant chunks for a given query
  * @param {string} query - search query    
  * @param {Array<object>}chunks - array of chunks
  * @param {number} maxChunks - Maximum number of chunks to return
  * @returns {Array<object>} - array of relevant chunks
  * 
  */
    
export const findRelevantChunks = (text, query, maxChunks = 3) => {
    if(!text || !query) {
        return [];
    }
    
    // First chunk the text if it's not already chunked
    const chunks = chunkText(text);
    
    if(chunks.length === 0) {
        return [];
    }
    // common stopwords to exclude from search
    const stopWords = new Set([
        'the', 'and', 'or', 'but', 'nor', 'for', 'so', 'yet', 'at', 'by', 'from', 'of', 'to', 'with', 'without', 'about', 'above', 'across', 'after', 'against', 'along', 'among', 'around', 'as', 'at', 'before', 'behind', 'below', 'beneath', 'beside', 'between', 'beyond', 'during', 'except', 'for', 'from', 'in', 'inside', 'into', 'like', 'near', 'of', 'off', 'on', 'onto', 'out', 'outside', 'over', 'past', 'round', 'since', 'through', 'to', 'toward', 'under', 'underneath', 'unlike', 'until', 'up', 'upon', 'with', 'within', 'without'
    ]);

    //extract and clean query words
    const queryWords = query
    .toLowerCase()
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopWords.has(w));

    if(queryWords.length === 0) {

        //Return clean chunk objects without mongoose metadata
        return chunks.slice(0, maxChunks).map(chunk => ({
            content: chunk.content,
            chunkIndex: chunk.chunkIndex,
            pageNumber: chunk.pageNumber,
            _id: chunk._id
        }));
    }
const scoredChunks = chunks.map((chunk, index) => {
    const content = chunk.content.toLowerCase();
    const contentWords = content.split(/\s+/).length;
    let score = 0;

    //score each query word
    for (const word of queryWords) {
        //exact word match(higher score)
       const exactMatches = (content.match(new RegExp(`\\b${word}\\b`, 'gi')) || []).length;
       score += Math.max(0, partialMatches- exactMatches) * 1.5;
    }

    //Bonus: Multiple query words 
    const uniqueWordsFound = queryWords.filter(word => 
        content.includes(word)).length;

        if(uniqueWordsFound > 1){
            score += uniqueWordsFound * 2;
        }

        //normalize by content length
        const normalizedScore = score / Math.sqrt(contentWords);

        //small bonus for earlier chunks 
        const positionBonus = 1 - (index / chunks.length) * 0.1;

        //return clean object without mongoose metadata
        return{
            content: chunk.content,
            chunkIndex: chunk.chunkIndex,
            pageNumber: chunk.pageNumber,
            _id: chunk._id,
            score: normalizedScore * positionBonus,
            rawScore: score,
            matchWords: uniqueWordsFound
        };
});

return scoredChunks
.filter(chunk => chunk.score > 0)
.sort((a, b) => {
    if(b.score !== a.score){
        return b.score - a.score;
    }
    if(b.matchWords !== a.matchWords){
        return b.matchWords - a.matchWords;
    }
    return b.chunkIndex - a.chunkIndex;
})
.slice(0, maxChunks);
};


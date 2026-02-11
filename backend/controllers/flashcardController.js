import Flashcard from '../models/Flashcard.js';

// Get all flashcards for a user
export const getFlashcards = async (req, res) => {
  try {
    const flashcards = await Flashcard.find({ userId: req.user.id })
      .sort({ createdAt: -1 });
    
    res.json({ flashcards });
  } catch (error) {
    console.error('Error fetching flashcards:', error);
    res.status(500).json({ error: 'Failed to fetch flashcards' });
  }
};

// Get flashcards by document
export const getFlashcardsByDocument = async (req, res) => {
  try {
    const { documentId } = req.params;
    
    const flashcards = await Flashcard.find({ 
      documentId, 
      userId: req.user.id 
    }).sort({ createdAt: -1 });
    
    res.json({ flashcards });
  } catch (error) {
    console.error('Error fetching flashcards by document:', error);
    res.status(500).json({ error: 'Failed to fetch flashcards' });
  }
};

// Create a new flashcard
export const createFlashcard = async (req, res) => {
  try {
    const { front, back, documentId } = req.body;
    
    const flashcard = await Flashcard.create({
      front,
      back,
      documentId,
      userId: req.user.id
    });
    
    res.status(201).json({ flashcard });
  } catch (error) {
    console.error('Error creating flashcard:', error);
    res.status(500).json({ error: 'Failed to create flashcard' });
  }
};

// Update a flashcard
export const updateFlashcard = async (req, res) => {
  try {
    const { id } = req.params;
    const { front, back } = req.body;
    
    const flashcard = await Flashcard.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { front, back },
      { new: true }
    );
    
    if (!flashcard) {
      return res.status(404).json({ error: 'Flashcard not found' });
    }
    
    res.json({ flashcard });
  } catch (error) {
    console.error('Error updating flashcard:', error);
    res.status(500).json({ error: 'Failed to update flashcard' });
  }
};

// Delete a flashcard
export const deleteFlashcard = async (req, res) => {
  try {
    const { id } = req.params;
    
    const flashcard = await Flashcard.findOneAndDelete({
      _id: id,
      userId: req.user.id
    });
    
    if (!flashcard) {
      return res.status(404).json({ error: 'Flashcard not found' });
    }
    
    res.json({ message: 'Flashcard deleted successfully' });
  } catch (error) {
    console.error('Error deleting flashcard:', error);
    res.status(500).json({ error: 'Failed to delete flashcard' });
  }
};
const express = require('express');
const { body, validationResult } = require('express-validator');
const Note = require('../models/Note');
const upload = require('../middleware/upload');

const router = express.Router();

// Upload note
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const { title, subject, semester, role, type, url, uploader } = req.body;

    // Validation
    if (!title || !subject || !semester || !role || !type) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (type === 'pdf' && !req.file) {
      return res.status(400).json({ message: 'PDF file is required for PDF type' });
    }

    if (type === 'link' && !url) {
      return res.status(400).json({ message: 'URL is required for link type' });
    }

    const note = new Note({
      title,
      subject,
      semester,
      role,
      type,
      filePath: req.file ? req.file.filename : null,
      url: type === 'link' ? url : null,
      uploader: uploader || role,
    });

    await note.save();
    res.status(201).json({ message: 'Note uploaded successfully', note });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ message: 'Error uploading note', error: error.message });
  }
});

// Get all notes with filters
router.get('/', async (req, res) => {
  try {
    const { search, subject, semester } = req.query;
    let filter = {};

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } },
        { uploader: { $regex: search, $options: 'i' } },
      ];
    }

    if (subject) {
      filter.subject = subject;
    }

    if (semester) {
      filter.semester = semester;
    }

    const notes = await Note.find(filter).sort({ createdAt: -1 });
    res.json(notes);
  } catch (error) {
    console.error('Fetch error:', error);
    res.status(500).json({ message: 'Error fetching notes', error: error.message });
  }
});

// Get subjects list - MUST be before /:id route
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await Note.distinct('subject');
    res.json(subjects.sort());
  } catch (error) {
    console.error('Subjects fetch error:', error);
    res.status(500).json({ message: 'Error fetching subjects' });
  }
});

// Download note - MUST be before /:id route
router.get('/:id/download', async (req, res) => {
  try {
    const note = await Note.findByIdAndUpdate(
      req.params.id,
      { $inc: { downloads: 1 } },
      { new: true }
    );

    if (!note || !note.filePath) {
      return res.status(404).json({ message: 'Note not found or is a link' });
    }

    res.download(note.filePath, `${note.title}.pdf`);
  } catch (error) {
    res.status(500).json({ message: 'Error downloading note' });
  }
});

// Get note by ID
router.get('/:id', async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.json(note);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching note' });
  }
});

// Delete note
router.delete('/:id', async (req, res) => {
  const fs = require('fs');
  const fsp = fs.promises;
  const path = require('path');

  try {
    const note = await Note.findById(req.params.id);
    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // If it's a PDF, delete the file from disk as well.
    if (note.type === 'pdf' && note.filePath) {
      // filePath stores only the filename (e.g. note-123.pdf)
      const fileAbsolutePath = path.join(__dirname, '..', 'uploads', note.filePath);
      try {
        await fsp.unlink(fileAbsolutePath);
      } catch (err) {
        // Ignore if file is already missing
        if (err && err.code !== 'ENOENT') {
          throw err;
        }
      }
    }

    await Note.findByIdAndDelete(req.params.id);

    res.json({
      message: 'Note deleted successfully',
      deletedId: note._id,
      deletedType: note.type,
    });
  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({ message: 'Error deleting note', error: error.message });
  }
});

module.exports = router;


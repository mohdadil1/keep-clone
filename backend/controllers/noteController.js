const Note = require('../models/Note');
const offlineStore = require('../utils/offlineStore');

function sortNotes(notes) {
  return notes.sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }

    return new Date(b.createdAt) - new Date(a.createdAt);
  });
}

function pickNoteFields(body) {
  const fields = {};

  if (body.title !== undefined) {
    fields.title = body.title;
  }

  if (body.body !== undefined) {
    fields.body = body.body;
  }

  if (body.color !== undefined) {
    fields.color = body.color;
  }

  if (body.pinned !== undefined) {
    fields.pinned = Boolean(body.pinned);
  }

  return fields;
}

exports.getNotes = async (req, res) => {
  try {
    if (!offlineStore.isMongoConnected()) {
      const notes = offlineStore.notes.filter((note) => note.userId === req.user.id);

      return res.json(sortNotes(notes));
    }

    const notes = await Note.find({ userId: req.user.id })
      .sort({ pinned: -1, createdAt: -1 });

    res.json(notes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createNote = async (req, res) => {
  try {
    if (!offlineStore.isMongoConnected()) {
      const note = {
        _id: offlineStore.createId(),
        userId: req.user.id,
        title: req.body.title || '',
        body: req.body.body || '',
        color: req.body.color || '#fff8b8',
        pinned: Boolean(req.body.pinned),
        createdAt: new Date().toISOString()
      };

      offlineStore.notes.push(note);

      return res.status(201).json(note);
    }

    const note = await Note.create({
      ...req.body,
      userId: req.user.id
    });

    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.updateNote = async (req, res) => {
  try {
    if (!offlineStore.isMongoConnected()) {
      const note = offlineStore.notes.find((entry) => (
        entry._id === req.params.id && entry.userId === req.user.id
      ));

      if (!note) {
        return res.status(404).json({ message: 'Note not found' });
      }

      Object.assign(note, pickNoteFields(req.body));

      return res.json(note);
    }

    const note = await Note.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id
      },
      pickNoteFields(req.body),
      { new: true }
    );

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    res.json(note);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteNote = async (req, res) => {
  try {
    if (!offlineStore.isMongoConnected()) {
      const index = offlineStore.notes.findIndex((note) => (
        note._id === req.params.id && note.userId === req.user.id
      ));

      if (index === -1) {
        return res.status(404).json({ message: 'Note not found' });
      }

      offlineStore.notes.splice(index, 1);

      return res.json({ message: 'Note deleted' });
    }

    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id
    });

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    res.json({ message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

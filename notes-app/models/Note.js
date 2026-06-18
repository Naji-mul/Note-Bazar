const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    semester: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['Teacher', 'Senior Student', 'Junior Student'],
      required: true,
    },
    type: {
      type: String,
      enum: ['pdf', 'link'],
      required: true,
    },
    filePath: {
      type: String,
    },
    url: {
      type: String,
    },
    uploader: {
      type: String,
      required: true,
    },
    downloads: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Note', noteSchema);

# TODO - Deletion process update

- [x] Update backend DELETE /api/notes/:id to also remove the uploaded PDF file from `notes-app/uploads/` when the note type is `pdf`.
- [x] Make filesystem deletion safe (ignore missing files) and return clear JSON.
- [ ] (Optional) Add frontend safeguards (disable delete during request) if needed, but keep current UX unless specified.

- [ ] Run server and manually verify:
  - Deleting a pdf note removes both Mongo record and the file from disk.
  - Deleting a link note only removes Mongo record.


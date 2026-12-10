# Design decisions

## Edit mode stages changes until the admin saves them
Edits made in edit mode are kept as a pending list in the browser (shared by the admin's tabs) and only written to the version when the admin saves them, in the order they were made and on top of whatever the version holds then, so the last save wins per field.

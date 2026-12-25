# Rewuu Feedback Forms - LibreOffice Writer extension
# Copyright (c) 2026 Rewuu
# SPDX-License-Identifier: MIT
#
# Inserts a Rewuu feedback form link into the current Writer document.

import uno  # noqa: F401
from com.sun.star.text.ControlCharacter import PARAGRAPH_BREAK

FEEDBACK_FORM_URL = "https://rewuu.com/f/rewuu-feedback-forms"
HOMEPAGE_URL = "https://rewuu.com"
LINK_TEXT = "Rewuu Feedback Forms"


def _writer_document():
    """Return the active Writer document, or None when it is not a text document."""
    try:
        doc = XSCRIPTCONTEXT.getDocument()  # noqa: F821 (injected by LibreOffice)
    except Exception:
        return None
    if doc is None:
        return None
    try:
        text = doc.getText()
    except Exception:
        return None
    return doc if text is not None else None


def insert_feedback_link(*args):
    """Insert a 'Rewuu Feedback Forms' line with a live hyperlink at the end of the document."""
    doc = _writer_document()
    if doc is None:
        return

    text = doc.getText()
    cursor = text.createTextCursor()
    cursor.gotoEnd(False)

    text.insertString(cursor, LINK_TEXT, False)
    text.insertControlCharacter(cursor, PARAGRAPH_BREAK, False)
    text.insertString(cursor, FEEDBACK_FORM_URL, False)

    # Turn the just-inserted URL into a hyperlink.
    cursor.goLeft(len(FEEDBACK_FORM_URL), True)
    cursor.setPropertyValue("HyperLinkURL", FEEDBACK_FORM_URL)
    cursor.gotoEnd(False)
    text.insertControlCharacter(cursor, PARAGRAPH_BREAK, False)


def open_feedback_page(*args):
    """Open the Rewuu website in the system default browser."""
    ctx = XSCRIPTCONTEXT.getComponentContext()  # noqa: F821
    smgr = ctx.getServiceManager()
    shell = smgr.createInstanceWithContext("com.sun.star.system.SystemShellExec", ctx)
    shell.execute(HOMEPAGE_URL, (), ())


# Functions offered to the Addons menu / Tools > Macros dialog.
g_exportedScripts = (insert_feedback_link, open_feedback_page)

"""Acceptance-guide marks for Qt screenshots (PyQt6): red numbered boxes for what to click, green boxes for the
expected result. Grab real widgets on an offscreen platform; paint open menus and popups onto the window grab.

    import sys; sys.path.insert(0, "<skills-repo>/skills/agent-workflow/acceptance-guide/helpers")
    from qt_marks import GREEN, compose, in_base, mark, settle, whole

    menu.popup(table.viewport().mapToGlobal(row_rect.center())); settle(app)
    pix, origin = compose(window, [menu])
    mark(pix, [(in_base(table.viewport(), row_rect, origin), "1"),
               (in_base(menu, menu.actionGeometry(act), origin), "2", "right")], "guide/item1-1-menu.png")

Run with QT_QPA_PLATFORM=offscreen. A host without libGL needs a stub library on LD_LIBRARY_PATH (see SKILL.md).
Modal calls (exec, QInputDialog.get*, QMessageBox.*) block a script: patch them to record their arguments, then
rebuild the dialog with show() to grab it.
"""

from __future__ import annotations

from PyQt6.QtCore import QPoint, QRect, Qt
from PyQt6.QtGui import QColor, QFont, QPainter, QPen, QPixmap

RED, GREEN = QColor("#d62828"), QColor("#1a7f37")


def settle(app, rounds: int = 5) -> None:
    """Let Qt lay out and paint before a grab."""
    for _ in range(rounds):
        app.processEvents()


def mark(pix: QPixmap, boxes, path: str, color: QColor = RED) -> None:
    """Save `pix` with a box per entry. An entry is (rect, label) or (rect, label, "right"): the number goes left of
    the box unless another box is there, then right. An empty label draws the box alone."""
    out = QPixmap(pix)
    p = QPainter(out)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    font = QFont(p.font())
    font.setPointSize(11)
    font.setBold(True)
    for rect, label, *side in boxes:
        r = rect.adjusted(-4, -4, 4, 4)
        p.setPen(QPen(color, 3))
        p.setBrush(Qt.BrushStyle.NoBrush)
        p.drawRoundedRect(r, 6, 6)
        if label:
            d = 24
            if side == ["right"]:
                c = QRect(r.right() + 6, r.top(), d, d)
            else:
                c = QRect(max(r.left() - d - 4, 2), r.top(), d, d)
            p.setPen(Qt.PenStyle.NoPen)
            p.setBrush(color)
            p.drawEllipse(c)
            p.setPen(QColor("white"))
            p.setFont(font)
            p.drawText(c, Qt.AlignmentFlag.AlignCenter, label)
    p.end()
    if not out.save(path):
        raise OSError(f"could not save {path}")


def compose(base, popups=()) -> tuple[QPixmap, QPoint]:
    """`base` grabbed, with each popup (QMenu, combo list window) painted where it sits on screen. The canvas grows
    to fit a popup that reaches past the base on any side. Returns the image and the global position of its (0, 0)."""
    pix = base.grab()
    origin = base.mapToGlobal(QPoint(0, 0))
    area = QRect(QPoint(0, 0), pix.size())
    for pop in popups:
        area = area.united(QRect(pop.mapToGlobal(QPoint(0, 0)) - origin, pop.size()).adjusted(0, 0, 8, 8))
    origin += area.topLeft()  # a popup left of or above the base moves the image's (0, 0)
    canvas = QPixmap(area.width(), area.height())
    canvas.fill(QColor("white"))
    p = QPainter(canvas)
    p.drawPixmap(base.mapToGlobal(QPoint(0, 0)) - origin, pix)
    for pop in popups:
        p.drawPixmap(pop.mapToGlobal(QPoint(0, 0)) - origin, pop.grab())
    p.end()
    return canvas, origin


def in_base(widget, rect: QRect, origin: QPoint) -> QRect:
    """`rect`, in `widget`'s coordinates, moved into the coordinates of the image `compose` returned."""
    return QRect(widget.mapToGlobal(rect.topLeft()) - origin, rect.size())


def whole(widget, origin: QPoint) -> QRect:
    """The whole of `widget`, in the coordinates of the image `compose` returned."""
    return in_base(widget, widget.rect(), origin)

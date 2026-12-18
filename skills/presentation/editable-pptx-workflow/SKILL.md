---
name: editable-pptx-workflow
description: Build an editable 16:9 PPTX. Create a placeholder PPTX for the owner to revise from source material or an outline; read the PPTX the owner returns, generate the marked local images and integrate them by their markers and comments; or update specific slides. Use when the owner mentions a deck, placeholders, a STYLE slide, frame IDs, or returns a revised PPTX.
---

# Editable deck workflow

Reply to the owner in the owner's language. Slide text follows the language of the source material and outline.

## Where to start

- Source material or a story, no approved outline → start at Step 1.
- An approved outline → start at Step 2.
- A PPTX returned by the owner → start at Step 3.
- A request to change specific slides only → handle those slides; leave the rest untouched.

## Markers

| Marker / position | Meaning | Handling |
|---|---|---|
| Slide whose title contains `[STYLE]` | Style reference for the whole deck | Every slide follows its background, colors, fonts, font sizes, and emphasis styles |
| `{#P3-1 \| description}` | Frame to generate (P3 = slide 3, 1 = order on the slide) | Generate a standalone image from the description; remove the frame after placing it |
| `#P3-S1` | Source frame (S = Source) | Place the image, table, or research chart the owner provided |
| `#ID: instruction` in a comment or the speaker notes | Extra instruction for that frame | Place as is, crop, or use as a generation reference, as instructed |
| Image outside the slide boundary | Reference | Use only as reference; delete when done |
| Unmarked object on the slide | The owner's existing asset | Keep in place; do not move or replace |

## Steps

1. **Finalize the outline.** From the deck's purpose, audience, length, and the sources the owner names, set each slide's title, subtitle and body, key message, any text the images need, and each frame's position and purpose. Reuse text and data the owner has approved. At most 4 body points per slide, one statement each.

2. **Deliver the editable placeholder PPTX.**
   - Use 16:9. Slide 1 is the `[STYLE]` example slide: background or master, colors, title, body, and emphasis styles, all editable.
   - Build content slides with native PowerPoint text boxes and frames. Body text at least 22 pt.
   - Mark every frame as in Markers. Slide numbers follow the outline; order numbers follow the layout on the slide.
   - Deliver the working PPTX and a per-slide preview.
   - **Stop after delivery. Wait for the owner to return the revised PPTX before Step 3.**

3. **Treat the returned PPTX as the source of truth.**
   - Read the updated `[STYLE]` slide, slide order, text, frame positions and sizes, comments, and speaker notes. Classify every object by Markers.
   - Read comments by parsing the XML under `ppt/comments/` directly (python-pptx has no comment API). If they cannot be read, tell the owner and use the speaker notes instead.
   - If a purpose or mapping is unclear and would change the result, list every slide and asset to confirm in one message and wait for the reply. Do not ask about anything else; go on to Step 4.

4. **Generate local images and integrate.**
   - Generate all pending frames in one pass. Do not ask for confirmation image by image.
   - Generate each image from its frame's description, comments, the slide's reference images, and STYLE, composed to the frame's aspect ratio.
   - Generated images contain no text, numbers, or labels. Put all needed text in native text boxes.
   - Place by ID: crop the image to fill its frame; never stretch it. Each image stays independently selectable, movable, resizable, and replaceable in PowerPoint.
   - Place research charts as the owner instructs. Keep native tables and charts editable. If a source table does not fit, adjust the layout but keep all its data, and report the adjustment on delivery.
   - Apply the master and styles the owner updated, and keep the owner's layout and text changes.
   - When done, remove filled frames and off-slide reference objects. Keep useful speaker notes.

5. **Check every slide and deliver.**
   - Render a per-slide preview from the final PPTX. Check slide count and order, layout, consistency with STYLE, text readability, chart completeness, overlaps, and overflow.
   - Confirm text and native charts are editable and images are independent objects. Check against the source data and comment instructions.
   - Default delivery: the editable PPTX and the per-slide preview. Also keep the working version, the generated image files, and each image's ID, prompt, position, and size for later updates.

## Later updates

| Change | Handling |
|---|---|
| Text, font size, moving or resizing objects | Edit the PPTX directly; regenerate no images |
| An image's content | Regenerate only that ID |
| A frame's aspect ratio changes a lot | Regenerate only that ID |
| STYLE | Apply the new style; regenerate only the images it affects |
| New slide | Plan and build only the new slide |

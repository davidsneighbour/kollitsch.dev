# Command transcripts

To show a command with its output, write a language-tagged code fence followed by a `text` or `plaintext` fence. Leave a blank line between the fences.

````markdown
```bash
printf '%s\n' ready
```

```text
ready
```
````

The page shows **Command** and **Output** inside one frame. Output starts open and can be collapsed with the pointer or keyboard. Both blocks keep their own copy control and horizontal scroll area.

Prose, an HTML comment (such as a Vale comment), or another block between the fences keeps the examples separate. Put explanations before the command or after the output, and Vale comments around the whole pair. The `markdown` check of the `kdev-postreview` skill verifies this for new posts and drafts. Two plain text fences also stay separate.

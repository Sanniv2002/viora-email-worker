# Viora email theme

The email templates use the design tokens supplied from `cviora.online`'s `global.css`.

| Token | Value | Email use |
|---|---|---|
| `--bg` | `#f5f2fc` | Outer email canvas |
| `--surface` | `#ffffff` | Main message card |
| `--surface-alt` | `#faf8ff` | Footer and note surfaces |
| `--border` | `#ddd6f0` | Card and section borders |
| `--heading` | `#241a45` | Headings and brand wordmark |
| `--text` | `#2a2147` | Body copy |
| `--muted` | `#6b6390` | Supporting copy |
| `--link` | `#6d28d9` | Links |
| `--purple` | `#7c3aed` | Primary actions and accents |
| `--purple-dark` | `#2e1065` | Dark brand palette |
| `--purple-deep` | `#1d1240` | Deep brand palette |
| `--lavender` | `#c4b5fd` | Highlight palette |
| `--green` | `#16834a` | Status accent, if used |

The CTA reproduces the website's `linear-gradient(110deg, #6d28d9, #8b5cf6)` with a solid purple fallback. Website-specific hover states, backdrop filters, grid effects, and shadows that are unreliable in email clients are not required for the email rendering.

Typography uses the provided font stack: `'Amazon Ember', 'Segoe UI', -apple-system, 'Helvetica Neue', Arial, sans-serif`. Email clients that do not have Amazon Ember will use their available system fallback.

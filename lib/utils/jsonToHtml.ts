/**
 * Utility functions to convert JSON content to HTML for the rich text editor.
 * Separated from RichTextEditor to avoid duplicate module loading issues.
 */

// Helper to convert JSON content to readable HTML for editing
export function jsonToHtml(data: unknown): string {
  if (data === null || data === undefined) {
    return ''
  }

  if (typeof data === 'string') {
    // Split on newlines to create separate paragraphs
    // This allows H2/H3/List formatting to apply to individual lines
    const lines = data.split(/\n/)
    return lines
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map(line => `<p>${escapeHtmlNoBreaks(line)}</p>`)
      .join('')
  }

  if (typeof data === 'number' || typeof data === 'boolean') {
    return `<p>${data}</p>`
  }

  if (Array.isArray(data)) {
    // Array of strings -> bullet list
    if (data.every(item => typeof item === 'string')) {
      return `<ul>${data.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
    }
    // Array of objects -> formatted sections
    return data.map((item) => {
      if (typeof item === 'object' && item !== null) {
        const entries = Object.entries(item)
        const formatted = entries.map(([key, value]) => {
          if (typeof value === 'string') {
            return `<p><strong>${formatKey(key)}:</strong> ${escapeHtml(value)}</p>`
          }
          return `<p><strong>${formatKey(key)}:</strong></p>${jsonToHtml(value)}`
        }).join('')
        return `<blockquote>${formatted}</blockquote>`
      }
      return jsonToHtml(item)
    }).join('')
  }

  if (typeof data === 'object') {
    const entries = Object.entries(data as Record<string, unknown>)
    return entries.map(([key, value]) => {
      const heading = `<h3>${formatKey(key)}</h3>`
      const content = jsonToHtml(value)
      return `${heading}${content}`
    }).join('')
  }

  return ''
}

function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, str => str.toUpperCase())
    .trim()
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/\n/g, '<br>')
}

// Version without <br> conversion (for when we split on newlines ourselves)
function escapeHtmlNoBreaks(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

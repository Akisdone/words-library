import { readFileSync, writeFileSync } from 'node:fs'

const input = process.argv[2] || 'data/library.csv'
const output = 'src/books.json'

// A small CSV reader that handles quoted cells
function parseCSV(text) {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') {
        inQuotes = false
      } else {
        cell += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (c !== '\r') {
      cell += c
    }
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

const text = readFileSync(input, 'utf8').replace(/^\uFEFF/, '') // strip the BOM
const rows = parseCSV(text)
const headers = rows[0].map((h) => h.trim().toLowerCase())
const col = (name) => headers.indexOf(name)

const iTitle = col('title')
const iAuthor = col('author')
const iRating = col('rating')
const iStatus = col('status')
if (iTitle < 0) throw new Error('No "Title" column found in ' + input)

const books = rows
  .slice(1)
  .filter((r) => r[iTitle] && r[iTitle].trim())
  .map((r) => ({
    title: r[iTitle].trim().replace(/\s+/g, ' '),
    author: iAuthor >= 0 ? (r[iAuthor] || '').trim() : '',
    status: iStatus >= 0 ? (r[iStatus] || '').trim() : '',
    // count the star emojis in the rating cell
    rating: iRating >= 0 ? [...(r[iRating] || '')].filter((ch) => ch === '\u2B50').length : 0,
  }))

writeFileSync(output, JSON.stringify(books, null, 2))

const count = (fn) => books.filter(fn).length
console.log(`Wrote ${books.length} books to ${output}`)
console.log(`  Completed: ${count((b) => b.status === 'Completed')}`)
console.log(`  Reading: ${count((b) => b.status === 'Reading')}`)
console.log(`  Not started: ${count((b) => b.status === 'Not started')}`)
console.log(`  With an author: ${count((b) => b.author)}`)
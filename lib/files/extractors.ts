import * as XLSX from 'xlsx'

// Polyfill for Promise.withResolvers (required by PDF.js v5.x, only available in Node 22+)
// This ensures compatibility with Vercel's Node.js 18/20 runtime
if (typeof (Promise as any).withResolvers === 'undefined') {
  (Promise as any).withResolvers = function <T>() {
    let resolve: (value: T | PromiseLike<T>) => void
    let reject: (reason?: unknown) => void
    const promise = new Promise<T>((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve: resolve!, reject: reject! }
  }
}

/**
 * Extract text from Excel file
 */
export async function extractExcelText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const workbook = XLSX.read(arrayBuffer)

  let extractedText = ''

  workbook.SheetNames.forEach((sheetName) => {
    const sheet = workbook.Sheets[sheetName]
    extractedText += `\n\n=== Sheet: ${sheetName} ===\n\n`

    // Convert sheet to CSV format for better text extraction
    const csv = XLSX.utils.sheet_to_csv(sheet)
    extractedText += csv
  })

  return extractedText.trim()
}

/**
 * Extract text from PDF file
 * Uses unpdf (serverless-optimized), with pdfjs-dist and pdf-parse as fallbacks
 */
export async function extractPdfText(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const uint8Array = new Uint8Array(arrayBuffer)

  // Try unpdf first (specifically designed for serverless)
  try {
    const { extractText, getDocumentProxy } = await import('unpdf')
    const pdf = await getDocumentProxy(uint8Array)
    const { text } = await extractText(pdf, { mergePages: true })

    if (text && text.trim()) {
      console.log('PDF extracted successfully with unpdf')
      return text.trim()
    }
    throw new Error('No text extracted with unpdf')
  } catch (unpdfError) {
    console.error('unpdf extraction error:', unpdfError)
  }

  // Fallback to pdfjs-dist
  try {
    console.log('Trying pdfjs-dist fallback...')
    const pdfjsLib = await import('pdfjs-dist')
    pdfjsLib.GlobalWorkerOptions.workerSrc = ''

    const loadingTask = pdfjsLib.getDocument({
      data: uint8Array,
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: true,
    })
    const pdf = await loadingTask.promise

    let fullText = ''
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum)
      const textContent = await page.getTextContent()
      const pageText = textContent.items
        .map((item: any) => item.str)
        .join(' ')
      fullText += `\n\n=== Page ${pageNum} ===\n\n${pageText}`
    }

    if (fullText.trim()) {
      console.log('PDF extracted successfully with pdfjs-dist')
      return fullText.trim()
    }
    throw new Error('No text extracted with pdfjs-dist')
  } catch (pdfjsError) {
    console.error('pdfjs-dist extraction error:', pdfjsError)
  }

  // Final fallback to pdf-parse
  try {
    console.log('Trying pdf-parse fallback...')
    const buffer = Buffer.from(arrayBuffer)
    const pdfParse = (await import('pdf-parse') as any).default || (await import('pdf-parse'))
    const data = await pdfParse(buffer)
    if (data.text && data.text.trim()) {
      console.log('PDF extracted successfully with pdf-parse')
      return data.text.trim()
    }
    throw new Error('No text extracted with pdf-parse')
  } catch (parseError) {
    console.error('pdf-parse extraction error:', parseError)
  }

  throw new Error('Failed to extract text from PDF. The file may be scanned/image-based or corrupted.')
}

/**
 * Extract text from Word document using mammoth
 */
export async function extractWordText(file: File): Promise<string> {
  try {
    const arrayBuffer = await file.arrayBuffer()

    // Dynamic import mammoth
    const mammoth = await import('mammoth')

    // Extract text from Word document
    const result = await mammoth.extractRawText({ arrayBuffer })

    if (result.value) {
      return result.value.trim()
    }

    throw new Error('No text content found in Word document')
  } catch (error) {
    console.error('Word extraction error:', error)
    throw new Error('Failed to extract text from Word document')
  }
}

/**
 * Extract text based on file type
 */
export async function extractTextFromFile(file: File): Promise<string> {
  const fileType = file.type
  const fileName = file.name.toLowerCase()

  // Check by MIME type first, then by extension as fallback
  if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
    return await extractPdfText(file)
  } else if (
    fileType === 'application/vnd.ms-excel' ||
    fileType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    fileName.endsWith('.xlsx') ||
    fileName.endsWith('.xls')
  ) {
    return await extractExcelText(file)
  } else if (
    fileType === 'application/msword' ||
    fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    fileName.endsWith('.docx') ||
    fileName.endsWith('.doc')
  ) {
    return await extractWordText(file)
  } else {
    throw new Error(`Unsupported file type: ${fileType || fileName}`)
  }
}

/**
 * Validate file type
 */
export function isValidFileType(fileType: string): boolean {
  const allowedTypes = [
    'application/pdf',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ]

  return allowedTypes.includes(fileType)
}

/**
 * Validate file size (max 50MB)
 */
export function isValidFileSize(fileSize: number): boolean {
  const maxSize = 50 * 1024 * 1024 // 50MB in bytes
  return fileSize <= maxSize
}

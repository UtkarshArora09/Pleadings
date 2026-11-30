import { NextRequest, NextResponse } from 'next/server';
import { extractCaseFromPdfBuffer, verify } from '@/lib/extract';

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let pdfBuffer: Buffer | null = null;
    let fallbackText: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = (formData.get('file') || formData.get('pdf')) as File | null;

      if (!file) {
        return NextResponse.json(
          { success: false, error: 'No PDF file found in form data.' },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      pdfBuffer = Buffer.from(arrayBuffer);
    } else if (contentType.includes('application/json')) {
      const json = await request.json();
      if (json.pdfBase64) {
        pdfBuffer = Buffer.from(json.pdfBase64, 'base64');
      } else if (json.text) {
        fallbackText = json.text;
      }
    }

    if (!pdfBuffer && !fallbackText) {
      return NextResponse.json(
        { success: false, error: 'Please upload a PDF file or provide text.' },
        { status: 400 }
      );
    }

    let extractionResult;
    if (pdfBuffer) {
      extractionResult = await extractCaseFromPdfBuffer(pdfBuffer);
    } else {
      // Mock / direct text verification fallback
      extractionResult = {
        caseRecord: {
          s: 'extracted-case-' + Date.now(),
          t: 'Judgment Extracted Record',
          c: 'Constitutional Law' as any,
          y: new Date().getFullYear(),
          d: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
          n: 'Citation Pending',
          b: 'Supreme Court of India',
          o: 'Judgment Delivered',
          l: 'Constitution of India',
          p: 1,
          k: 'law, judgment',
          sum: fallbackText ? fallbackText.slice(0, 200) : '',
          w: fallbackText ? fallbackText.slice(0, 300) : '',
          r: 'Court delivered its decision.',
          i: 'Sets important precedent.',
          x: [],
          status: 'draft' as const,
        },
        fullText: fallbackText || '',
        pageCount: 1,
      };
    }

    // Zero-hallucination verification report
    const report = verify(extractionResult.caseRecord, extractionResult.fullText);

    return NextResponse.json({
      success: true,
      data: extractionResult.caseRecord,
      report,
      pageCount: extractionResult.pageCount,
    });
  } catch (error: any) {
    console.error('OCR / Extract error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to extract case from PDF' },
      { status: 500 }
    );
  }
}

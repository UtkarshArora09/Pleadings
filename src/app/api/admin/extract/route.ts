import { NextRequest, NextResponse } from 'next/server';
import { extractCaseFromPdfBuffer } from '../../../../lib/extract';

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';
    let pdfBuffer: Buffer | null = null;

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
      }
    }

    if (!pdfBuffer) {
      return NextResponse.json(
        { success: false, error: 'Please upload a PDF file.' },
        { status: 400 }
      );
    }

    const extractionResult = await extractCaseFromPdfBuffer(pdfBuffer);

    return NextResponse.json({
      success: true,
      data: extractionResult.data,
      record: extractionResult.data,
      evidence: extractionResult.evidence,
      report: extractionResult.report,
    });
  } catch (error: any) {
    console.error('OCR / Extract error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to extract case from PDF' },
      { status: 500 }
    );
  }
}

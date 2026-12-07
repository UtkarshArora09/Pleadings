import { NextRequest, NextResponse } from 'next/server';
import { extractCaseFromPdfBuffer } from '../../../../lib/extract';
import { isRequestAuthenticated } from '../../../../lib/auth';

const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB limit
const MAX_BASE64_CHARS = 22 * 1024 * 1024;

export async function POST(request: NextRequest) {
  if (!isRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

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

      if (typeof file.size === 'number' && file.size > MAX_PDF_BYTES) {
        return NextResponse.json(
          { success: false, error: 'PDF exceeds the 15 MB maximum upload size.' },
          { status: 413 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      if (arrayBuffer.byteLength > MAX_PDF_BYTES) {
        return NextResponse.json(
          { success: false, error: 'PDF exceeds the 15 MB maximum upload size.' },
          { status: 413 }
        );
      }
      pdfBuffer = Buffer.from(arrayBuffer);
    } else if (contentType.includes('application/json')) {
      const json = await request.json().catch(() => null);
      if (json && typeof json.pdfBase64 === 'string') {
        if (json.pdfBase64.length > MAX_BASE64_CHARS) {
          return NextResponse.json(
            { success: false, error: 'PDF payload exceeds the 15 MB maximum upload size.' },
            { status: 413 }
          );
        }
        pdfBuffer = Buffer.from(json.pdfBase64, 'base64');
      }
    }

    if (!pdfBuffer || pdfBuffer.byteLength > MAX_PDF_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Please upload a valid PDF file under 15 MB.' },
        { status: 400 }
      );
    }

    if (pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json(
        { success: false, error: 'Invalid PDF header. Only genuine PDF documents are accepted.' },
        { status: 415 }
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
  } catch (error) {
    console.error('OCR / Extract error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to extract case from PDF.' },
      { status: 500 }
    );
  }
}

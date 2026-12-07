import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthenticated } from '../../../../lib/auth';
import { uploadImageToSupabase, isSupabaseConfigured } from '../../../../lib/supabase';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB limit

function detectVerifiedImageType(buffer: Buffer): { ext: string; mimeType: string } | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mimeType: 'image/png' };
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mimeType: 'image/webp' };
  }
  return null;
}

export async function POST(request: NextRequest) {
  if (!isRequestAuthenticated(request)) {
    return NextResponse.json(
      { success: false, error: 'Unauthorized. Admin credentials required.' },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const rawSlug = String(formData.get('slug') || 'case');
    const rawType = String(formData.get('type') || 'cover');

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No image file provided in upload request.' },
        { status: 400 }
      );
    }

    if (typeof file.size === 'number' && file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Image exceeds the 5 MB maximum upload size.' },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Image exceeds the 5 MB maximum upload size.' },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(bytes);
    const verified = detectVerifiedImageType(buffer);
    if (!verified) {
      return NextResponse.json(
        { success: false, error: 'Unsupported or invalid image file. Only genuine JPEG, PNG, and WebP images are permitted.' },
        { status: 415 }
      );
    }

    const { ext, mimeType } = verified;

    const safeSlug = rawSlug.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 60) || 'case';
    const safeType = rawType.toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 30) || 'cover';
    const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const fileName = `${safeSlug}-${safeType}-${uniqueSuffix}.${ext}`;

    let publicUrl = '';

    // 1. Try Supabase Storage first if configured
    if (isSupabaseConfigured()) {
      try {
        const supabaseUrl = await uploadImageToSupabase(buffer, fileName, mimeType);
        if (supabaseUrl) {
          publicUrl = supabaseUrl;
        }
      } catch (e) {
        console.warn('Supabase image upload failed, falling back to local storage:', e);
      }
    }

    // 2. If no Supabase URL, try saving to public/images/cases/
    if (!publicUrl) {
      try {
        const uploadDir = path.join(process.cwd(), 'public', 'images', 'cases');
        if (!fs.existsSync(uploadDir)) {
          fs.mkdirSync(uploadDir, { recursive: true });
        }
        const filePath = path.join(uploadDir, fileName);
        fs.writeFileSync(filePath, buffer);
        publicUrl = `/images/cases/${fileName}`;
      } catch {
        publicUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
      }
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName,
    });
  } catch (err) {
    console.error('Image upload exception:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to upload image.' },
      { status: 500 }
    );
  }
}

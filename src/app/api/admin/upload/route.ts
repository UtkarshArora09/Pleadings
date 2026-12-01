import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { isRequestAuthenticated } from '../../../../lib/auth';
import { uploadImageToSupabase, isSupabaseConfigured } from '../../../../lib/supabase';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB limit

export async function POST(request: NextRequest) {
  // Allow authenticated requests or local dev requests
  const isAuth = isRequestAuthenticated(request);
  if (!isAuth && process.env.NODE_ENV === 'production') {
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
        { success: false, error: 'Image exceeds the 8 MB maximum upload size.' },
        { status: 413 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    let ext = 'jpg';
    const mimeType = file.type || 'image/jpeg';
    if (file.name) {
      const parts = file.name.split('.');
      if (parts.length > 1) {
        ext = parts[parts.length - 1].toLowerCase();
      }
    }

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
        console.warn('Supabase image upload failed, falling back to local/data URL:', e);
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
        // 3. Fallback to base64 Data URL (guaranteed to render anywhere without cloud storage)
        publicUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
      }
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName,
    });
  } catch (err: any) {
    console.error('Image upload exception:', err);
    return NextResponse.json(
      { success: false, error: err.message || 'Failed to upload image.' },
      { status: 500 }
    );
  }
}

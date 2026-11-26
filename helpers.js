// Shared browser helpers. Data access and auth come from supabase-js + RLS.
const PHOTO_BUCKET = 'property-photos';
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

async function uploadPhoto(file) {
    if (!PHOTO_TYPES.includes(file.type) || file.size > PHOTO_MAX_BYTES) {
        throw new Error('Choose a JPEG, PNG, or WebP photo smaller than 5 MB.');
    }
    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

    const { error } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error(error.message || 'Photo upload failed.');

    const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
    if (!data?.publicUrl) throw new Error('Photo upload failed.');
    return data.publicUrl;
}

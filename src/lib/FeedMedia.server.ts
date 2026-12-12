// Feed media is only published through Vite (hashed filenames), so resolve it
// at build time. Doing this on the server (instead of dynamic imports in
// components) means prerendered pages include the media, so it shows up
// without JS too.

type Picture = { img: { src: string } };

const postImages = import.meta.glob(
    '/src/feeds/*/*/*.{png,jpg,jpeg,webp}',
    { query: '?as=post', import: 'default', eager: true }
) as Record<string, Picture>;

const postOther = import.meta.glob(
    '/src/feeds/*/*/*.{gif,svg,mp4,webm}',
    { query: '?url', import: 'default', eager: true }
) as Record<string, string>;

const feedImages = import.meta.glob(
    '/src/feeds/*/{banner,pfp}.{jpg,jpeg,png,webp}',
    { query: '?as=run', import: 'default', eager: true }
) as Record<string, Picture>;

// A picture object for svelte-img, or a plain URL for GIFs, SVGs and video
export function getPostMediaSrc(feedId: string, postId: string, fileName: string): Picture | string | undefined {
    const key = `/src/feeds/${feedId}/${postId}/${fileName}`;
    return postImages[key] ?? postOther[key];
}

// Mirrors the old lookup order: jpg, jpeg, png, then webp
export function getFeedImage(feedId: string, name: "banner" | "pfp"): Picture | undefined {
    for (const extension of ["jpg", "jpeg", "png", "webp"]) {
        const picture = feedImages[`/src/feeds/${feedId}/${name}.${extension}`];
        if (picture) return picture;
    }
}

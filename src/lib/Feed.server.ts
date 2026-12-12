import {
    getFirstAndLatestCommitDates
} from '$lib/Git.server';
import {
    getFileCreatedDate,
    getFileModifiedDate,
    githubLink,
    getCname
} from '$lib/Utils.server'
import ExifReader from 'exifreader';
import { compile } from 'mdsvex';
import * as yaml from 'yaml';
import {
    splitext,
    arrMax,
    arrMin,
} from '$lib/Utils';

import truncate from "html-truncate";

import fs from 'fs';
import path from 'path';

import { highlightCode } from "$lib/JSUtils.js";
import { cachedDuringBuild } from '$lib/BuildCache.server';
import { getPostMediaSrc, getFeedImage } from '$lib/FeedMedia.server';

import {
    type PostedAndEditedDate,
    type Embed,
    type EmbedYoutube,
    type EmbedSelf,
    type Media,
    type Post,
    type Feed,
    getFeedPostEmbedsYoutube,
    sortPosts
} from '$lib/Feed';

const feedsDir = 'src/feeds';

function strToDate(str: string | undefined): Date {
    let date = new Date(str || "");
    date.setSeconds(0, 0);
    return date;
}

export function getFeedIds(): string[] {
    const feedIds = fs.readdirSync(feedsDir, { withFileTypes: true })
        .filter((dirent: fs.Dirent) => dirent.isDirectory())
        .map((dirent: fs.Dirent) => dirent.name);
    return feedIds;
}

async function getPostedAndEditedDate(path: string) {
    let { first, latest } = await getFirstAndLatestCommitDates(path);
    first = first || await getFileCreatedDate(path);
    latest = latest || getFileModifiedDate(path);
    return {
        posted: first,
        edited: latest
    } as PostedAndEditedDate;
}

export async function getFeedPostMedia(feedId: string, postId: string): Promise<Media[]> {
    const mediaRoot = path.join(feedsDir, feedId, postId);
    
    const mediaFileNames = (
        fs.readdirSync(mediaRoot, { withFileTypes: true })
            .filter((dirent: fs.Dirent) => !dirent.isDirectory())
            .map((dirent: fs.Dirent) => dirent.name)
            .filter((name: string) => name !== 'post.md')
    );
    
    const media = await Promise.all(mediaFileNames.map(async (mediaFileName: string) => {
        let mediaPath = path.join(mediaRoot, mediaFileName);
        let [id, extension] = splitext(mediaFileName);
        const extensionBeforeLower = extension;
        extension = extension.toLowerCase();
        
        // If the extension is uppercase, convert it to lowercase
        if (extensionBeforeLower !== extension) {
            fs.renameSync(mediaPath, path.join(mediaRoot, `${id}${extension}`));
            mediaPath = path.join(mediaRoot, `${id}${extension}`);
            extension = extensionBeforeLower;
        }
        
        const exifExtensions = [
            ".jpg",
            ".jpeg",
            ".png",
            ".heic",
            ".heif",
            ".avif",
            ".webp",
            ".gif"
        ];
        
        let exif = undefined;
        
        if (exifExtensions.includes(extension)) {
            try {
                exif = await ExifReader.load(mediaPath);
            } catch (e) { }
        }
        
        const { posted, edited } = await getPostedAndEditedDate(mediaPath);
        
        return {
            id,
            extension,
            date: posted,
            lastModifiedDate: edited,
            url: `/feeds/${feedId}/${postId}/${mediaFileName}`,
            urlGitHub: await githubLink(path.join(feedsDir, feedId, postId, mediaFileName)),
            src: getPostMediaSrc(feedId, postId, `${id}${extension.toLowerCase()}`),
            exif: exif
        } as Media;
    }));
    
    return media;
}


export async function getFeedPostEmbedsSelf(postContents: string) {
    const regexSelf = new RegExp(`(?:https?:\/\/)?${getCname()}\/feeds\/([^\/]+)\/([^\/]+)\/?`, 'g');
    const matches = postContents.matchAll(regexSelf).toArray();
    
    // Remove all embeds from the contents
    let filteredPostContents = postContents;
    const embeds = await Promise.all(matches.map(async match => {
        const feedId = match[1];
        const feed = await getFeed(feedId, false);
        const postId = match[2];
        const post = await getFeedPost(feed, postId);
        const embed = {
            platform: "self",
            post,
            originalUrl: match[0]
        } as EmbedSelf;
        filteredPostContents = filteredPostContents.replaceAll(
            embed.originalUrl,
            ""
        );
        return embed as Embed;
    }));
    
    filteredPostContents = filteredPostContents.trim();
    
    return {
        filteredPostContents,
        embeds
    };
}


export async function getFeedPost(feed: Feed, postId: string): Promise<Post> {
    // Cached without the feed, since callers pass feed objects with or without posts
    const post = await cachedDuringBuild(
        `post:${feed.id}/${postId}`,
        () => loadFeedPost(feed, postId)
    );
    return { ...post, feed };
}

async function loadFeedPost(feed: Feed, postId: string): Promise<Omit<Post, 'feed'>> {
    const media = await getFeedPostMedia(feed.id, postId);
    
    let postContents = "";
    
    const postPath = path.join(feedsDir, feed.id, postId, "post.md");
    try {
        postContents = fs.readFileSync(postPath, 'utf-8');
    } catch { }
    
    let filteredPostContents = postContents;
    let embedsYoutube: Embed[];
    ({
        filteredPostContents,
        embeds: embedsYoutube
    } = await getFeedPostEmbedsYoutube(filteredPostContents));
    
    let embedsSelf: Embed[];
    ({
        filteredPostContents,
        embeds: embedsSelf
    } = await getFeedPostEmbedsSelf(filteredPostContents));
    
    let embeds = embedsYoutube.concat(embedsSelf);
    
    // No layout: with one, mdsvex wraps the output in Svelte component source
    // (including an import with this machine's absolute path)
    const compiled = await compile(
        filteredPostContents,
        {
            smartypants: false,
			highlight: {
				// Same markup as Code.svelte uses for articles
				highlighter: (code: string, lang: string | null | undefined) => (
					`<pre><code>${highlightCode(code, lang)}</code></pre>`
				)
			},
        }
    );
    
    const html = (
        compiled?.code
            // Frontmatter is exported as a module script; we already have it in fm
            .replace(/^\s*<script context="module">[\s\S]*?<\/script>/, '')
            .trim()
        || ''
    );
    
    const fm = (compiled?.data?.fm || {}) as Record<string, any>;
    fm.urlShort = `${getCname()}/feeds/${feed.id}/${postId}`;
    
    const fmHasDate = Object.hasOwn(fm, 'date');
    const fmHasLastModifiedAt = Object.hasOwn(fm, 'last_modified_at');
    
    let posted: string | undefined = undefined;
    let edited: string | undefined = undefined;
    
    if (!fmHasDate || !fmHasLastModifiedAt) {
        ({ posted, edited } = await getPostedAndEditedDate(postPath));
    }
    
    if (!fmHasDate) {
        const mediaDates = media.map(x => x.date);
        const dates = [...mediaDates, posted].filter(x => x); // Remove undefined
        if (dates.length) {
            fm.date = arrMin(
                dates.map(strToDate)
            )?.toISOString();
        }
    }
    
    if (!fmHasLastModifiedAt) {
        const mediaDates = media.map(x => x.lastModifiedDate);
        const dates = [...mediaDates, edited].filter(x => x); // Remove undefined
        if (dates.length) {
            fm.last_modified_at = arrMax(
                dates.map(strToDate)
            )?.toISOString();
        }
                
        if (fm.last_modified_at === fm.date) {
            delete fm.last_modified_at;
        }
    }
    
    let htmlShort = html;
    
    if (htmlShort.length > 400) {
        const htmlShortOriginal = htmlShort;
        htmlShort = truncate(htmlShort, 350);
        if (htmlShortOriginal.length <= htmlShort.length) {
            htmlShort = htmlShortOriginal;
        }
    } else {
        htmlShort = html;
    }
    
    return {
        id: postId,
        html,
        htmlShort,
        raw: postContents,
        embeds,
        media,
        fm,
        idFull: `${feed.id}/${postId}`,
        url: `/feeds/${feed.id}/${postId}`
    };
}

export async function getFeedPosts(feed: Feed): Promise<Post[]> {
    const postIds = getFeedPostIds(feed.id);
    
    const posts = await Promise.all(
        postIds.map(
            async (postId: string) => await getFeedPost(feed, postId)
        )
    );
    
    sortPosts(posts);
    
    return posts;
}


export async function getFeed(feedId: string, includePosts = false): Promise<Feed> {
    const feedMeta = yaml.parse(
        fs.readFileSync(
            path.join(feedsDir, feedId, "meta.yaml"),
            'utf8'
        )
    );
    
    let feed = {
        id: feedId,
        meta: feedMeta,
        url: `/feeds/${feedId}`,
        rss: `/feeds/${feedId}/feed.rss`,
        urlShort: `${getCname()}/feeds/${feedId}`,
        banner: getFeedImage(feedId, "banner"),
        pfp: getFeedImage(feedId, "pfp"),
        posts: undefined
    } as Feed;
    
    if (includePosts) feed.posts = await getFeedPosts(feed);
    
    return feed;
}

export async function getAllFeeds(includePosts = false): Promise<Feed[]> {
    const feeds = await Promise.all(getFeedIds().map(
        (feedId: string) => getFeed(feedId, includePosts))
    );
    feeds.sort((a: Feed, b: Feed) => {
        const orderA = a.meta.order || 0;
        const orderB = b.meta.order || 0;
        return orderB - orderA;
    });
    return feeds;
}

export function getFeedPostIds(feedId: string): string[] {
    const postDirents = (
        fs.readdirSync(
            path.join(feedsDir, feedId),
            { withFileTypes: true }
        ).filter((dirent: fs.Dirent) => dirent.isDirectory())
    );

    return postDirents.map((postDirent: fs.Dirent) => postDirent.name);
}
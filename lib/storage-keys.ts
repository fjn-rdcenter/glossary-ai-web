/**
 * Every localStorage/sessionStorage key Glossary AI uses.
 *
 * Production shares its origin with other products (the app is mounted under a
 * path on the same domain), and Web Storage is scoped per origin, not per path.
 * Every key must therefore carry the `glossaryai_` prefix. Never read, write or
 * remove an unprefixed key: it may belong to another product.
 * See docs/adr/glossaryai-browser-storage-namespace.md.
 */

const PREFIX = "glossaryai_";

export const ACCESS_TOKEN_STORAGE_KEY = `${PREFIX}access_token`;
export const LOGGED_OUT_STORAGE_KEY = `${PREFIX}logged_out`;
export const USERNAME_STORAGE_KEY = `${PREFIX}username`;
export const USER_INFO_STORAGE_KEY = `${PREFIX}user_info`;
/** "on" once the user turned desktop notifications on in this browser. */
export const DESKTOP_NOTIFICATIONS_STORAGE_KEY = `${PREFIX}desktop_notifications`;

export const getGlossaryTourStageStorageKey = (userId: string) =>
  `${PREFIX}glossary_tour_stage_${userId}`;

/** Support posts the user has not sent yet, per account. */
export const getSupportDraftsStorageKey = (username: string) =>
  `${PREFIX}support_drafts_${username}`;
/** "true" when the last thing written in Support was anonymous. */
export const SUPPORT_ANONYMOUS_STORAGE_KEY = `${PREFIX}support_anonymous`;

/** Developer debug flags, set by hand in the browser console. */
export const MARKDOWN_DOCUMENT_WORKER_DEBUG_STORAGE_KEY = `${PREFIX}debug_markdown_document_worker`;
export const FILE_VIEWER_DEBUG_STORAGE_KEY = `${PREFIX}debug_file_viewer`;

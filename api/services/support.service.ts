import apiClient from "../client";
import { API_CONFIG } from "../config";
import type {
  SupportCategory,
  SupportFileKind,
  SupportGlossaryTerm,
  SupportImage,
  SupportMe,
  SupportOperator,
  SupportPage,
  SupportPostCreate,
  SupportPostDetail,
  SupportPostListParams,
  SupportPostSummary,
  SupportPostUpdate,
  SupportReply,
  SupportReplyCreate,
  SupportReplyUpdate,
} from "@/lib/support-types";

const SUPPORT = API_CONFIG.ENDPOINTS.SUPPORT;

/** Support posts. docs/support-api.md at the workspace root says who may call what and how each call fails. */
export class SupportService {
  static async getMe(): Promise<SupportMe> {
    return (await apiClient.get<SupportMe>(SUPPORT.ME)).data;
  }

  static async getOperators(): Promise<SupportOperator[]> {
    return (await apiClient.get<SupportOperator[]>(SUPPORT.OPERATORS)).data;
  }

  // --- Posts ---

  static async listPosts(params: SupportPostListParams): Promise<SupportPage<SupportPostSummary>> {
    return (await apiClient.get<SupportPage<SupportPostSummary>>(SUPPORT.POSTS, { params })).data;
  }

  static async getPost(postId: string): Promise<SupportPostDetail> {
    return (await apiClient.get<SupportPostDetail>(SUPPORT.POST(postId))).data;
  }

  static async createPost(data: SupportPostCreate): Promise<SupportPostDetail> {
    return (await apiClient.post<SupportPostDetail>(SUPPORT.POSTS, data)).data;
  }

  static async updatePost(postId: string, data: SupportPostUpdate): Promise<SupportPostDetail> {
    return (await apiClient.patch<SupportPostDetail>(SUPPORT.POST(postId), data)).data;
  }

  static async deletePost(postId: string): Promise<void> {
    await apiClient.delete(SUPPORT.POST(postId));
  }

  /** One way: a private post never becomes public. */
  static async makePrivate(postId: string): Promise<SupportPostDetail> {
    return (await apiClient.post<SupportPostDetail>(SUPPORT.MAKE_PRIVATE(postId))).data;
  }

  static async setUpvoted(postId: string, upvoted: boolean): Promise<{ upvoted: boolean; upvoteCount: number }> {
    const url = SUPPORT.UPVOTE(postId);
    const request = upvoted ? apiClient.put(url) : apiClient.delete(url);
    return (await request).data;
  }

  static async setMuted(postId: string, muted: boolean): Promise<{ muted: boolean }> {
    const url = SUPPORT.MUTE(postId);
    const request = muted ? apiClient.put(url) : apiClient.delete(url);
    return (await request).data;
  }

  /** Reserves the caller's alias on the post, or returns the one they have. Show it before they reply under it. */
  static async reserveAlias(postId: string): Promise<string> {
    return (await apiClient.put<{ alias: string }>(SUPPORT.ALIAS(postId))).data.alias;
  }

  // --- Replies ---

  static async createReply(postId: string, data: SupportReplyCreate): Promise<SupportReply> {
    return (await apiClient.post<SupportReply>(SUPPORT.REPLIES(postId), data)).data;
  }

  static async updateReply(postId: string, replyId: string, data: SupportReplyUpdate): Promise<SupportReply> {
    return (await apiClient.patch<SupportReply>(SUPPORT.REPLY(postId, replyId), data)).data;
  }

  static async deleteReply(postId: string, replyId: string): Promise<void> {
    await apiClient.delete(SUPPORT.REPLY(postId, replyId));
  }

  // --- Images ---

  /** `onProgress` gets how much has been sent, from 0 to 1. */
  static async uploadImage(
    file: File,
    signal?: AbortSignal,
    onProgress?: (fraction: number) => void,
  ): Promise<SupportImage> {
    const form = new FormData();
    form.append("file", file);
    const response = await apiClient.post<SupportImage>(SUPPORT.IMAGES, form, {
      headers: { "Content-Type": "multipart/form-data" },
      signal,
      onUploadProgress: (event) => onProgress?.(event.progress ?? 0),
    });
    return response.data;
  }

  static async getImage(imageId: string, signal?: AbortSignal): Promise<Blob> {
    return (await apiClient.get(SUPPORT.IMAGE(imageId), { responseType: "blob", signal })).data;
  }

  // --- Handling ---

  /** `expectedHandlerId` is the handler on screen. The call fails if the post has another one by now. */
  static async claim(postId: string, expectedHandlerId: string | null): Promise<SupportPostDetail> {
    return (await apiClient.post<SupportPostDetail>(SUPPORT.CLAIM(postId), { expectedHandlerId })).data;
  }

  static async resolve(postId: string): Promise<SupportPostDetail> {
    return (await apiClient.post<SupportPostDetail>(SUPPORT.RESOLVE(postId))).data;
  }

  static async markNotPlanned(postId: string, reason: string): Promise<SupportPostDetail> {
    return (await apiClient.post<SupportPostDetail>(SUPPORT.NOT_PLANNED(postId), { reason })).data;
  }

  static async reopen(postId: string): Promise<SupportPostDetail> {
    return (await apiClient.post<SupportPostDetail>(SUPPORT.REOPEN(postId))).data;
  }

  static async changeCategory(postId: string, category: SupportCategory): Promise<SupportPostDetail> {
    return (await apiClient.put<SupportPostDetail>(SUPPORT.CATEGORY(postId), { category })).data;
  }

  // --- Reports ---

  /** The caller's post about the job: the open one, else the latest closed one, else null. */
  static async getPostOfJob(jobId: string): Promise<SupportPostSummary | null> {
    return (await apiClient.get<{ post: SupportPostSummary | null }>(SUPPORT.POST_OF_JOB(jobId))).data.post;
  }

  static async setFileAccess(postId: string, allowed: boolean): Promise<SupportPostDetail> {
    return (await apiClient.put<SupportPostDetail>(SUPPORT.FILE_ACCESS(postId), { allowed })).data;
  }

  static async getFile(postId: string, kind: SupportFileKind): Promise<Blob> {
    return (await apiClient.get(SUPPORT.FILE(postId, kind), { responseType: "blob" })).data;
  }

  static async getGlossaryTerms(
    postId: string,
    glossaryId: string,
    params: { page?: number; size?: number; search?: string } = {},
  ): Promise<SupportPage<SupportGlossaryTerm>> {
    const url = SUPPORT.GLOSSARY_TERMS(postId, glossaryId);
    return (await apiClient.get<SupportPage<SupportGlossaryTerm>>(url, { params })).data;
  }
}

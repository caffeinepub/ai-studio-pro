import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export class ExternalBlob {
    getBytes(): Promise<Uint8Array<ArrayBuffer>>;
    getDirectURL(): string;
    static fromURL(url: string): ExternalBlob;
    static fromBytes(blob: Uint8Array<ArrayBuffer>): ExternalBlob;
    withUploadProgress(onProgress: (percentage: number) => void): ExternalBlob;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export type Time = bigint;
export interface MediaItem {
    title: string;
    created: Time;
    outputBlob?: ExternalBlob;
    mediaType: MediaType;
    toolUsed: MediaTool;
    isPublic: boolean;
    outputUrl: string;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface MediaItemInput {
    title: string;
    outputBlob?: ExternalBlob;
    mediaType: MediaType;
    toolUsed: MediaTool;
    isPublic: boolean;
    outputUrl: string;
}
export interface UserProfile {
    bio: string;
    displayName: string;
    avatarUrl: string;
}
export enum MediaTool {
    logoRemoval = "logoRemoval",
    watermarkRemoval = "watermarkRemoval",
    textToImage = "textToImage",
    backgroundRemoval = "backgroundRemoval",
    videoGeneration = "videoGeneration",
    objectRemoval = "objectRemoval"
}
export enum MediaType {
    video = "video",
    photo = "photo"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addMediaItem(media: MediaItemInput): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    deleteMediaItem(id: string): Promise<void>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getGallery(user: Principal): Promise<Array<MediaItem>>;
    getMediaItemsPublic(): Promise<Array<[string, Array<[Principal, Array<MediaItem>]>]>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    proxyRemoveBg(imageBase64: string, apiKey: string): Promise<string>;
    proxyReplicateCreate(version: string, inputJson: string, apiKey: string): Promise<string>;
    proxyReplicatePoll(predictionId: string, apiKey: string): Promise<string>;
}

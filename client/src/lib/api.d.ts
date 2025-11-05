/**
 * TypeScript Type Definitions for API Module
 * 
 */


export type ApiBaseUrl = string;

export type ApiEndpoint = `/${string}`;

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  status: number;
}

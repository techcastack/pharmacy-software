import type { AdminPlan, PaginatedResponse } from '@/features/admin/types';

export interface CmsFeature {
  id: number;
  title: string;
  bg_color: string | null;
  image: string | null;
  status: number;
  created_at?: string;
}

export interface CmsBlog {
  id: number;
  user_id: number;
  title: string;
  slug: string;
  image: string;
  status: number;
  descriptions: string | null;
  tags: string[] | null;
  meta: { title?: string; description?: string } | null;
  comments_count?: number;
  created_at: string;
  user?: { id: number; name: string } | null;
}

export interface CmsComment {
  id: number;
  blog_id: number;
  name: string;
  email: string;
  comment: string;
  status: number;
  created_at: string;
}

export interface CmsTestimonial {
  id: number;
  text: string | null;
  star: number;
  client_name: string;
  client_image: string | null;
  work_at: string;
  created_at?: string;
}

export interface CmsInterface {
  id: number;
  image: string;
  status: number;
  created_at?: string;
}

export interface CmsMessage {
  id: number;
  name: string;
  phone: string;
  email: string;
  company_name: string | null;
  message: string;
  created_at: string;
}

export interface CmsBanner {
  id: number;
  name: string;
  imageUrl: string;
  status: number;
  created_at?: string;
}

export interface PublicLandingHomeResponse {
  page_data: {
    headings?: Record<string, string | string[] | null>;
    slider_image?: string | null;
    about_image?: string | null;
    watch_image?: string | null;
    payment_image?: string | null;
    [key: string]: unknown;
  };
  general: {
    title?: string;
    copy_right?: string;
    [key: string]: unknown;
  };
  features: CmsFeature[];
  interfaces: CmsInterface[];
  testimonials: CmsTestimonial[];
  plans: AdminPlan[];
  blogs: CmsBlog[];
  banners?: CmsBanner[];
}

export type BlogsPaginated = PaginatedResponse<CmsBlog>;

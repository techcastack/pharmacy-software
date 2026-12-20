import { api } from '@/lib/api';
import type { PaginatedResponse } from '@/features/admin/types';
import type {
  CmsBanner,
  CmsBlog,
  CmsComment,
  CmsFeature,
  CmsInterface,
  CmsMessage,
  CmsTestimonial,
  PublicLandingHomeResponse,
} from './types';

export const cmsKeys = {
  publicHome: ['landing', 'home'] as const,
  publicBlogs: (params: { page: number; search: string; tag: string }) =>
    ['landing', 'blogs', params] as const,
  publicBlog: (slug: string) => ['landing', 'blog', slug] as const,
  publicLegal: (type: 'terms' | 'privacy') => ['landing', 'legal', type] as const,

  features: (params: { page: number; search: string }) => ['admin', 'cms', 'features', params] as const,
  blogs: (params: { page: number; search: string }) => ['admin', 'cms', 'blogs', params] as const,
  blogComments: (blogId: number) => ['admin', 'cms', 'blog-comments', blogId] as const,
  testimonials: (params: { page: number; search: string }) =>
    ['admin', 'cms', 'testimonials', params] as const,
  interfaces: (page: number) => ['admin', 'cms', 'interfaces', page] as const,
  messages: (params: { page: number; search: string }) => ['admin', 'cms', 'messages', params] as const,
  legal: ['admin', 'cms', 'legal'] as const,
  websiteSettings: ['admin', 'cms', 'website-settings'] as const,
  banners: (params: { page: number; search: string }) => ['admin', 'cms', 'banners', params] as const,
};

// Public Landing API
export async function fetchLandingHome(): Promise<PublicLandingHomeResponse> {
  const { data } = await api.get<PublicLandingHomeResponse>('/spa/landing/home');
  return data;
}

export async function fetchPublicBlogs(params: { page: number; search: string; tag: string }) {
  const { data } = await api.get<PaginatedResponse<CmsBlog>>('/spa/landing/blogs', { params });
  return data;
}

export async function fetchPublicBlogDetail(slug: string) {
  const { data } = await api.get<{
    blog: CmsBlog;
    comments: CmsComment[];
    recent_blogs: CmsBlog[];
  }>(`/spa/landing/blogs/${slug}`);
  return data;
}

export async function submitBlogComment(
  blogId: number,
  payload: { name: string; email: string; comment: string },
) {
  const { data } = await api.post(`/spa/landing/blogs/${blogId}/comments`, payload);
  return data;
}

export async function submitContactMessage(payload: {
  name: string;
  phone: string;
  email: string;
  company_name?: string;
  message: string;
}) {
  const { data } = await api.post('/spa/landing/contact', payload);
  return data;
}

export async function fetchPublicLegal(type: 'terms' | 'privacy') {
  const { data } = await api.get<{ type: string; description: string }>(
    `/spa/landing/legal/${type}`,
  );
  return data;
}

// Admin CMS API
export async function fetchCmsFeatures(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<CmsFeature>>('/spa/admin/cms/features', {
    params,
  });
  return data;
}

export async function saveCmsFeature(
  id: number | null,
  formData: FormData,
) {
  if (id) {
    formData.append('_method', 'PUT');
    const { data } = await api.post(`/spa/admin/cms/features/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }
  const { data } = await api.post('/spa/admin/cms/features', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function toggleCmsFeatureStatus(id: number) {
  const { data } = await api.patch(`/spa/admin/cms/features/${id}/status`);
  return data;
}

export async function deleteCmsFeature(id: number) {
  const { data } = await api.delete(`/spa/admin/cms/features/${id}`);
  return data;
}

export async function fetchCmsBlogs(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<CmsBlog>>('/spa/admin/cms/blogs', { params });
  return data;
}

export async function saveCmsBlog(id: number | null, formData: FormData) {
  if (id) {
    formData.append('_method', 'PUT');
    const { data } = await api.post(`/spa/admin/cms/blogs/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }
  const { data } = await api.post('/spa/admin/cms/blogs', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function toggleCmsBlogStatus(id: number) {
  const { data } = await api.patch(`/spa/admin/cms/blogs/${id}/status`);
  return data;
}

export async function deleteCmsBlog(id: number) {
  const { data } = await api.delete(`/spa/admin/cms/blogs/${id}`);
  return data;
}

export async function fetchCmsBlogComments(blogId: number) {
  const { data } = await api.get<{ data: CmsComment[] }>(`/spa/admin/cms/blogs/${blogId}/comments`);
  return data.data;
}

export async function toggleCmsCommentStatus(id: number) {
  const { data } = await api.patch(`/spa/admin/cms/comments/${id}/status`);
  return data;
}

export async function deleteCmsComment(id: number) {
  const { data } = await api.delete(`/spa/admin/cms/comments/${id}`);
  return data;
}

export async function fetchCmsTestimonials(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<CmsTestimonial>>(
    '/spa/admin/cms/testimonials',
    { params },
  );
  return data;
}

export async function saveCmsTestimonial(id: number | null, formData: FormData) {
  if (id) {
    formData.append('_method', 'PUT');
    const { data } = await api.post(`/spa/admin/cms/testimonials/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }
  const { data } = await api.post('/spa/admin/cms/testimonials', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function deleteCmsTestimonial(id: number) {
  const { data } = await api.delete(`/spa/admin/cms/testimonials/${id}`);
  return data;
}

export async function fetchCmsInterfaces(page: number) {
  const { data } = await api.get<PaginatedResponse<CmsInterface>>('/spa/admin/cms/interfaces', {
    params: { page },
  });
  return data;
}

export async function uploadCmsInterface(formData: FormData) {
  const { data } = await api.post('/spa/admin/cms/interfaces', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function toggleCmsInterfaceStatus(id: number) {
  const { data } = await api.patch(`/spa/admin/cms/interfaces/${id}/status`);
  return data;
}

export async function deleteCmsInterface(id: number) {
  const { data } = await api.delete(`/spa/admin/cms/interfaces/${id}`);
  return data;
}

export async function fetchCmsMessages(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<CmsMessage>>('/spa/admin/cms/messages', {
    params,
  });
  return data;
}

export async function deleteCmsMessage(id: number) {
  const { data } = await api.delete(`/spa/admin/cms/messages/${id}`);
  return data;
}

export async function fetchCmsLegal() {
  const { data } = await api.get<{ term_condition: string; privacy_policy: string }>(
    '/spa/admin/cms/legal',
  );
  return data;
}

export async function updateCmsLegal(payload: {
  type: 'term-condition' | 'privacy-policy';
  description: string;
}) {
  const { data } = await api.put('/spa/admin/cms/legal', payload);
  return data;
}

export async function fetchWebsiteSettings() {
  const { data } = await api.get<{ data: { headings?: Record<string, string | string[] | null> } }>(
    '/spa/admin/cms/website-settings',
  );
  return data.data;
}

export async function updateWebsiteSettings(headings: Record<string, string>) {
  const { data } = await api.put('/spa/admin/cms/website-settings', { headings });
  return data;
}

export async function fetchCmsBanners(params: { page: number; search: string }) {
  const { data } = await api.get<PaginatedResponse<CmsBanner>>('/spa/admin/cms/banners', {
    params,
  });
  return data;
}

export async function saveCmsBanner(id: number | null, formData: FormData) {
  if (id) {
    formData.append('_method', 'PUT');
    const { data } = await api.post(`/spa/admin/cms/banners/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  }
  const { data } = await api.post('/spa/admin/cms/banners', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function toggleCmsBannerStatus(id: number) {
  const { data } = await api.patch(`/spa/admin/cms/banners/${id}/status`);
  return data;
}

export async function deleteCmsBanner(id: number) {
  const { data } = await api.delete(`/spa/admin/cms/banners/${id}`);
  return data;
}

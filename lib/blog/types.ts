export type BlogCategory =
  | 'AI Technology'
  | 'No-Code Solutions'
  | 'AI Chatbots'
  | 'Alternatives'
  | 'Knowledge Base'
  | 'How-To Guides'
  | 'Chatbots'
  | 'Business Growth'
  | 'Customer Support'
  | 'ECommerce';

export type BlogContentBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'callout'; title: string; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

export interface BlogSection {
  id: string;
  heading: string;
  blocks: BlogContentBlock[];
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  category: BlogCategory;
  featured?: boolean;
  publishedAt: string;
  readTime: string;
  author: string;
  sections: BlogSection[];
}

export const BLOG_CATEGORIES: BlogCategory[] = [
  'AI Chatbots',
  'AI Technology',
  'Customer Support',
  'How-To Guides',
  'Knowledge Base',
  'Chatbots',
  'ECommerce',
  'Alternatives',
  'No-Code Solutions',
  'Business Growth',
];

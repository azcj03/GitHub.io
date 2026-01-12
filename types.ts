
export type ResourceType = 'PDF' | '图片' | '视频' | '文档' | '外部链接';

export interface MedicalResource {
  id: string;
  title: string;
  category: string;
  disease: string; // 关联疾病
  type: ResourceType;
  description: string;
  content?: string;
  author: string;
  date: string;
  size?: string;
  tags: string[];
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  count: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  sources?: Array<{ title: string; uri: string }>;
}

export interface Setting {
  id: string;
  name: string;
  category: 'place' | 'item' | 'organization' | 'other';
  description: string;
}

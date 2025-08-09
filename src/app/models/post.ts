export interface Post {
  id?: string;           
  title: string;         
  permalink?: string;    
  categoryId: string;    
  category: string;      
  imageUrl?: string;     
  content: string;       
  isFeatured?: boolean; 
  status?: 'draft' | 'published' | 'archived'; 
  createdAt: any;        
  updatedAt?: any;       
  authorId?: string;     
  rating?: number;       
  ratingCount?: number;  
  ratedBy?: string[];
}
export interface Question {
  id: number;
  uuid?: string;
  text: string;
  options: string[];
  imageUrl?: string | null;
}

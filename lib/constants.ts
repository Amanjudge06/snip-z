import { Zap, TrendingUp, Rocket } from 'lucide-react'

export const NICHES = [
  'Personal Finance', 'Fitness & Health', 'Tech & AI', 'Productivity',
  'Business & Entrepreneurship', 'Mindset & Self-Help', 'Crypto & Web3',
  'Travel', 'Food & Cooking', 'Relationships', 'Gaming', 'Fashion & Style',
  'Real Estate', 'Education', 'Parenting', 'Entertainment',
]

export const VOICES = [
  { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam',    desc: 'Energetic · Social Media · American', gender: 'male'   },
  { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian',   desc: 'Deep · Resonant · American',          gender: 'male'   },
  { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel',  desc: 'Steady · Broadcaster · British',      gender: 'male'   },
  { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', desc: 'Confident · Energetic · Australian',  gender: 'male'   },
  { id: 'cjVigY5qzO86Huf0OWal', name: 'Eric',    desc: 'Smooth · Trustworthy · American',     gender: 'male'   },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah',   desc: 'Mature · Confident · American',       gender: 'female' },
  { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda', desc: 'Professional · Upbeat · American',    gender: 'female' },
  { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice',   desc: 'Clear · Educator · British',          gender: 'female' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', desc: 'Playful · Warm · American',           gender: 'female' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily',    desc: 'Velvety · Confident · British',       gender: 'female' },
]

export const AVATARS = [
  { id: 'Abigail_expressive_2024112501',  name: 'Abigail',  gender: 'female', style: 'Upper Body',   preview: 'https://files2.heygen.ai/avatar/v3/1ad51ab9fee24ae88af067206e14a1d8_44250/preview_target.webp' },
  { id: 'Aubrey_expressive_2024112701',   name: 'Aubrey',   gender: 'female', style: 'Upper Body',   preview: 'https://files2.heygen.ai/avatar/v3/c1794f8106eb4f9391b3f7283473ca9c_44710/preview_talk_1.webp' },
  { id: 'Bahar_expressive_2024112501',    name: 'Bahar',    gender: 'female', style: 'Upper Body',   preview: 'https://files2.heygen.ai/avatar/v3/2808dbe6335043d5b5d5215cc97c4d78_44540/preview_talk_2.webp' },
  { id: 'Annie_expressive10_public',      name: 'Annie',    gender: 'female', style: 'Grey Jacket',  preview: 'https://files2.heygen.ai/avatar/v3/b76b3d8f146c4a0ab7b2b865d87eb801_55500/preview_target.webp' },
  { id: 'Amanda_in_Blue_Shirt_Front',     name: 'Amanda',   gender: 'female', style: 'Blue Shirt',   preview: 'https://files2.heygen.ai/avatar/v3/74982c18df0f43fbbf304133b49b2170_35020/preview_target.webp' },
  { id: 'Aditya_public_4',               name: 'Aditya',   gender: 'male',   style: 'Brown Blazer', preview: 'https://files2.heygen.ai/avatar/v3/17ad4b824e5a47e8b4f61e6a9cd346e7_62180/preview_target.webp' },
  { id: 'Adrian_public_3_20240312',      name: 'Adrian',   gender: 'male',   style: 'Blue Shirt',   preview: 'https://files2.heygen.ai/avatar/v3/696e5afe51ee4794aa232753fa703fea_14947/preview_talk_2.webp' },
  { id: 'Andrew_public_pro1_20230614',   name: 'Alex',     gender: 'male',   style: 'Black Suit',   preview: 'https://files2.heygen.ai/avatar/v3/ed0577c3046545018aade5e35fc6e491_2750/preview_target.webp' },
  { id: 'Brandon_expressive2_public',    name: 'Brandon',  gender: 'male',   style: 'Grey Suit',    preview: 'https://files2.heygen.ai/avatar/v3/5f57202f32dc4604845dc3da6372e5e4_53100/preview_target.webp' },
  { id: 'Armando_Casual_Front_public',   name: 'Armando',  gender: 'male',   style: 'Casual',       preview: 'https://files2.heygen.ai/avatar/v3/fa717f667b7b4e41b0d7e4fd320ab080_43280/preview_talk_1.webp' },
]

export const PLANS = [
  { id: 'starter', name: 'Starter', icon: Zap,        color: '#06B6D4', videos: 3,  label: '3 videos / week', desc: 'Mon · Wed · Fri',              days: ['mon','wed','fri'] },
  { id: 'growth',  name: 'Growth',  icon: TrendingUp,  color: '#8B5CF6', videos: 7,  label: '1 video / day',   desc: 'Every day',                    days: ['mon','tue','wed','thu','fri','sat','sun'], popular: true },
  { id: 'pro',     name: 'Pro',     icon: Rocket,      color: '#EC4899', videos: 21, label: '3 videos / day',  desc: 'Morning · Afternoon · Evening', days: ['mon','tue','wed','thu','fri','sat','sun'] },
]

export const TIMEZONES = [
  'UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles',
  'Europe/London','Europe/Paris','Europe/Berlin',
  'Asia/Dubai','Asia/Kolkata','Asia/Singapore','Asia/Tokyo','Australia/Sydney',
]

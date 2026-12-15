import { Hero } from './sections/Hero';
import { LocalStory } from './sections/LocalStory';
import { ExperienceShowcase } from './sections/ExperienceShowcase';
import { StayAndDine } from './sections/StayAndDine';
import { Invitation, Journal } from './sections/Journal';

/**
 * Trang chủ – "Cinematic Storytelling & Editorial Luxury".
 * Nhịp cuộn: Hero điện ảnh → Câu chuyện bản địa → Trải nghiệm → Lưu trú & Ẩm thực → Nhật ký → Lời mời (Footer nằm trong layout).
 */
export default function HomePage() {
  return (
    <div className="font-body">
      <Hero />
      <LocalStory />
      <ExperienceShowcase />
      <StayAndDine />
      <Journal />
      <Invitation />
    </div>
  );
}

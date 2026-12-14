import type { BlogPost, Destination, ExperienceCategory, PropertyType, SceneKind } from '@/types/models';

/**
 * Nội dung nền cho dữ liệu demo.
 * - Tên cơ sở kinh doanh là HƯ CẤU, gắn nhãn Demo trên giao diện.
 * - Không dùng tên/thông tin của doanh nghiệp thật.
 * - Mô tả địa điểm mang tính chung; mục needsVerification = true cần xác minh trước khi dùng thật.
 */

export const DEMO_CENTER = { lat: 19.13, lng: 105.725 };

export const AREAS = ['Khu bãi tắm trung tâm (demo)', 'Khu làng chài (demo)', 'Khu bờ Bắc (demo)', 'Khu bờ Nam (demo)', 'Khu đồi phi lao (demo)'];

export const PROPERTY_SEEDS: { name: string; type: PropertyType; stars: number; scene: SceneKind }[] = [
  { name: 'Sóng Xanh Homestay', type: 'homestay', stars: 3, scene: 'room' },
  { name: 'Lam Hải Boutique Hotel', type: 'hotel', stars: 3, scene: 'beach' },
  { name: 'Bình Minh Beach Resort', type: 'resort', stars: 4, scene: 'pool' },
  { name: 'Nhà Gió Biển', type: 'homestay', stars: 2, scene: 'village' },
  { name: 'Cát Vàng Villa', type: 'villa', stars: 4, scene: 'villa' },
  { name: 'Hải Âu Hotel', type: 'hotel', stars: 2, scene: 'beach' },
  { name: 'Ngọc Biển Retreat', type: 'resort', stars: 4, scene: 'lagoon' },
  { name: 'Làng Chài Homestay', type: 'homestay', stars: 2, scene: 'boats' },
  { name: 'Mây Biển Apartment', type: 'apartment', stars: 3, scene: 'room' },
  { name: 'Thuyền Trăng Guesthouse', type: 'guesthouse', stars: 2, scene: 'night' },
  { name: 'Rặng Phi Lao Bungalow', type: 'resort', stars: 3, scene: 'camping' },
  { name: 'Bến Sóng Hotel', type: 'hotel', stars: 3, scene: 'sunrise' },
  { name: 'Vịnh Xanh Villa', type: 'villa', stars: 5, scene: 'villa' },
  { name: 'Nắng Sớm Homestay', type: 'homestay', stars: 3, scene: 'sunrise' },
  { name: 'Đá Ngầm Guesthouse', type: 'guesthouse', stars: 2, scene: 'beach' },
  { name: 'Hướng Đông Hotel', type: 'hotel', stars: 4, scene: 'aerial' },
  { name: 'San Hô Apartment', type: 'apartment', stars: 3, scene: 'room' },
  { name: 'Muối Biển Villa', type: 'villa', stars: 4, scene: 'pool' },
  { name: 'Gió Nồm Homestay', type: 'homestay', stars: 3, scene: 'sunset' },
  { name: 'Hải Đăng Resort & Spa', type: 'resort', stars: 5, scene: 'pool' },
];

export const ROOM_TYPE_SEEDS = [
  { name: 'Phòng Tiêu chuẩn', bed: '1 giường đôi', area: 22, adults: 2, children: 1, factor: 1 },
  { name: 'Phòng Deluxe hướng biển', bed: '1 giường King', area: 30, adults: 2, children: 1, factor: 1.45 },
  { name: 'Phòng Gia đình', bed: '2 giường đôi', area: 38, adults: 4, children: 2, factor: 1.8 },
  { name: 'Phòng Superior', bed: '2 giường đơn', area: 26, adults: 2, children: 1, factor: 1.2 },
  { name: 'Suite hướng biển', bed: '1 giường King + sofa', area: 48, adults: 3, children: 2, factor: 2.4 },
];

export const BASE_PRICE_BY_TYPE: Record<PropertyType, number> = {
  homestay: 450_000,
  guesthouse: 350_000,
  hotel: 650_000,
  apartment: 750_000,
  resort: 1_350_000,
  villa: 2_400_000,
};

export const RESTAURANT_SEEDS = [
  { name: 'Quán Hải Sản Mẹ Biển', cuisine: 'Hải sản tươi sống' },
  { name: 'Nhà Hàng Gió Khơi', cuisine: 'Hải sản & món Nghệ' },
  { name: 'Bếp Làng Chài', cuisine: 'Món dân dã ven biển' },
  { name: 'Quán Cháo Hàu Sớm Mai', cuisine: 'Cháo & món sáng' },
  { name: 'Nướng Bãi Cát', cuisine: 'Đồ nướng ngoài trời' },
  { name: 'Nhà Hàng Thuyền Rồng', cuisine: 'Tiệc & nhóm lớn' },
  { name: 'Quán Gỏi Cá Bến Đá', cuisine: 'Gỏi & lẩu' },
  { name: 'Cà Phê Sóng Vỗ', cuisine: 'Cà phê & ăn nhẹ' },
  { name: 'Bếp Mực Một Nắng', cuisine: 'Đặc sản phơi một nắng' },
  { name: 'Nhà Hàng Rạn San', cuisine: 'Hải sản cao cấp' },
  { name: 'Quán Bún Cá Chợ Sớm', cuisine: 'Bún, bánh canh' },
  { name: 'Lẩu Hải Sản Gió Đông', cuisine: 'Lẩu hải sản' },
  { name: 'Quán Ốc Hoàng Hôn', cuisine: 'Ốc & món nhậu' },
  { name: 'Bếp Chay Biển Lặng', cuisine: 'Món chay' },
  { name: 'Nhà Hàng Ngư Phủ', cuisine: 'Hải sản & món Việt' },
];

export const MENU_CATEGORY_NAMES = ['Món đặc sản', 'Món chính & lẩu'];

export const MENU_ITEM_SEEDS: { name: string; desc: string; price: number; unit: string; local: boolean }[] = [
  { name: 'Mực nhảy hấp gừng', desc: 'Mực tươi hấp gừng sả, chấm muối tiêu chanh', price: 280_000, unit: 'đĩa', local: true },
  { name: 'Ghẹ hấp bia', desc: 'Ghẹ tươi hấp bia thơm lừng', price: 320_000, unit: 'kg', local: true },
  { name: 'Cháo hàu', desc: 'Cháo hàu nấu hành gừng, món sáng dân dã', price: 45_000, unit: 'bát', local: true },
  { name: 'Cá nướng muối ớt', desc: 'Cá biển nướng than hoa, muối ớt xanh', price: 220_000, unit: 'con', local: true },
  { name: 'Gỏi cá trích', desc: 'Gỏi cá tươi cuốn bánh tráng, rau rừng', price: 180_000, unit: 'đĩa', local: true },
  { name: 'Lẩu hải sản thập cẩm', desc: 'Tôm, mực, ngao, cá – nước dùng chua cay', price: 450_000, unit: 'nồi', local: false },
  { name: 'Ngao hấp sả', desc: 'Ngao tươi hấp sả ớt', price: 120_000, unit: 'đĩa', local: false },
  { name: 'Tôm nướng mọi', desc: 'Tôm biển nướng giữ vị ngọt tự nhiên', price: 350_000, unit: 'kg', local: false },
  { name: 'Mực một nắng nướng', desc: 'Mực phơi một nắng nướng than, chấm tương ớt', price: 380_000, unit: 'đĩa', local: true },
  { name: 'Canh chua cá', desc: 'Canh chua cá biển nấu dọc mùng', price: 150_000, unit: 'bát lớn', local: false },
  { name: 'Ốc hương rang muối', desc: 'Ốc hương rang muối ớt', price: 260_000, unit: 'đĩa', local: false },
  { name: 'Bánh mướt', desc: 'Món bánh dân dã xứ Nghệ, ăn kèm chả', price: 35_000, unit: 'suất', local: true },
];

export const TOUR_SEEDS: { name: string; kind: 'tour' | 'experience'; category: ExperienceCategory; hours: number; adult: number; child: number; scene: SceneKind; max: number; time: string }[] = [
  { name: 'Đón bình minh trên biển', kind: 'experience', category: 'sunrise', hours: 2, adult: 150_000, child: 80_000, scene: 'sunrise', max: 20, time: '04:45' },
  { name: 'Khám phá làng chài buổi sớm', kind: 'tour', category: 'fishing_village', hours: 3, adult: 250_000, child: 120_000, scene: 'village', max: 15, time: '05:30' },
  { name: 'Một ngày làm ngư dân', kind: 'experience', category: 'fishing_with_locals', hours: 5, adult: 650_000, child: 350_000, scene: 'boats', max: 8, time: '04:00' },
  { name: 'Câu cá ven bờ hoàng hôn', kind: 'experience', category: 'angling', hours: 3, adult: 300_000, child: 150_000, scene: 'sunset', max: 10, time: '16:00' },
  { name: 'Food tour hải sản địa phương', kind: 'tour', category: 'seafood', hours: 4, adult: 550_000, child: 300_000, scene: 'seafood', max: 12, time: '17:30' },
  { name: 'Camping đêm bên biển', kind: 'experience', category: 'camping', hours: 14, adult: 890_000, child: 450_000, scene: 'camping', max: 16, time: '16:30' },
  { name: 'BBQ bãi biển dưới trăng', kind: 'experience', category: 'bbq', hours: 3, adult: 420_000, child: 220_000, scene: 'night', max: 24, time: '18:30' },
  { name: 'Chụp ảnh bình minh & làng chài', kind: 'experience', category: 'photography', hours: 3, adult: 700_000, child: 0, scene: 'aerial', max: 6, time: '05:00' },
  { name: 'Tour khám phá địa phương nửa ngày', kind: 'tour', category: 'local_tour', hours: 4, adult: 480_000, child: 260_000, scene: 'market', max: 15, time: '08:00' },
  { name: 'Tắm biển & trò chơi bãi cát cho gia đình', kind: 'experience', category: 'swimming', hours: 3, adult: 180_000, child: 120_000, scene: 'beach', max: 30, time: '15:00' },
  { name: 'Thuê xe máy tham quan (theo ngày)', kind: 'experience', category: 'vehicle_rental', hours: 24, adult: 150_000, child: 0, scene: 'aerial', max: 20, time: '07:00' },
  { name: 'Xe đưa đón ga Vinh – biển Quỳnh', kind: 'experience', category: 'transfer', hours: 2, adult: 200_000, child: 100_000, scene: 'lagoon', max: 7, time: '09:00' },
];

type DestSeed = Pick<Destination, 'name' | 'category' | 'shortDescription' | 'description' | 'highlights' | 'bestTime' | 'needsVerification'> & { scene: SceneKind };

export const DESTINATION_SEEDS: DestSeed[] = [
  { name: 'Bãi tắm trung tâm', category: 'beach', scene: 'beach', shortDescription: 'Bãi cát dài, sóng hiền – điểm tắm biển phổ biến.', description: 'Khu vực bãi tắm với dải cát rộng, phù hợp đi dạo, tắm biển và chơi thể thao bãi biển. Vui lòng tắm biển tại khu vực có cứu hộ.', highlights: ['Bãi cát rộng', 'Phù hợp gia đình', 'Ngắm bình minh'], bestTime: 'Sáng sớm & chiều muộn mùa hè', needsVerification: true },
  { name: 'Điểm ngắm bình minh trên bờ kè', category: 'viewpoint', scene: 'sunrise', shortDescription: 'Ngắm mặt trời mọc từ mặt biển.', description: 'Một trong những trải nghiệm đẹp nhất ở biển miền Trung là đón bình minh. Hãy đến trước giờ mặt trời mọc khoảng 20 phút.', highlights: ['Bình minh', 'Chụp ảnh', 'Không khí trong lành'], bestTime: '04:45 – 06:00', needsVerification: true },
  { name: 'Làng chài ven biển', category: 'village', scene: 'village', shortDescription: 'Nhịp sống ngư dân, thuyền về bến buổi sớm.', description: 'Quan sát cuộc sống làng chài: thuyền về bến, phân loại hải sản, vá lưới. Hãy giữ thái độ tôn trọng và hỏi ý kiến trước khi chụp ảnh người dân.', highlights: ['Văn hoá ngư dân', 'Thuyền thúng', 'Chợ cá'], bestTime: '05:00 – 07:30', needsVerification: true },
  { name: 'Chợ cá buổi sớm', category: 'food', scene: 'market', shortDescription: 'Hải sản tươi vừa cập bến.', description: 'Phiên chợ cá họp sớm khi thuyền về. Du khách có thể mua hải sản tươi và nhờ quán gần đó chế biến.', highlights: ['Hải sản tươi', 'Giá địa phương', 'Trải nghiệm bản địa'], bestTime: '05:00 – 07:00', needsVerification: true },
  { name: 'Đồi phi lao ven biển', category: 'nature', scene: 'camping', shortDescription: 'Rặng phi lao rợp bóng, mát mẻ.', description: 'Hàng phi lao chắn gió ven biển tạo không gian mát mẻ cho dã ngoại và cắm trại (cần tuân thủ quy định địa phương).', highlights: ['Dã ngoại', 'Cắm trại', 'Bóng mát'], bestTime: 'Chiều', needsVerification: true },
  { name: 'Cầu cảng thuyền cá', category: 'village', scene: 'boats', shortDescription: 'Nơi đoàn thuyền neo đậu rực rỡ sắc màu.', description: 'Hình ảnh hàng trăm con thuyền neo đậu là khung cảnh đặc trưng của vùng biển bãi ngang.', highlights: ['Thuyền cá', 'Nhiếp ảnh', 'Hoàng hôn'], bestTime: 'Chiều muộn', needsVerification: true },
  { name: 'Phố ẩm thực hải sản', category: 'food', scene: 'seafood', shortDescription: 'Dãy quán hải sản ven biển.', description: 'Các quán hải sản ven biển phục vụ món hấp, nướng, lẩu. Nên hỏi giá trước khi gọi món.', highlights: ['Hải sản', 'Món địa phương', 'Không khí biển'], bestTime: 'Buổi tối', needsVerification: true },
  { name: 'Bãi đá ngầm', category: 'nature', scene: 'lagoon', shortDescription: 'Bãi đá lộ ra khi thuỷ triều xuống.', description: 'Khi nước rút, bãi đá lộ ra với nhiều sinh vật biển nhỏ. Cẩn thận trơn trượt và theo dõi giờ thuỷ triều.', highlights: ['Thuỷ triều', 'Sinh vật biển', 'Khám phá'], bestTime: 'Khi triều xuống', needsVerification: true },
  { name: 'Đường ven biển ngắm hoàng hôn', category: 'viewpoint', scene: 'sunset', shortDescription: 'Cung đường đạp xe, đi dạo lúc chiều.', description: 'Cung đường ven biển thích hợp đạp xe, đi dạo và ngắm hoàng hôn buông trên làng chài.', highlights: ['Đạp xe', 'Hoàng hôn', 'Gió biển'], bestTime: '17:00 – 18:30', needsVerification: true },
  { name: 'Không gian văn hoá biển', category: 'culture', scene: 'village', shortDescription: 'Tìm hiểu tín ngưỡng, lễ hội của cư dân biển.', description: 'Các hoạt động văn hoá, tín ngưỡng gắn với biển của cư dân địa phương. Thông tin cụ thể về di tích, lễ hội cần được xác minh từ nguồn chính thống.', highlights: ['Văn hoá', 'Tín ngưỡng', 'Lễ hội'], bestTime: 'Theo mùa lễ hội', needsVerification: true },
  { name: 'Bãi biển hoang sơ phía Bắc', category: 'beach', scene: 'aerial', shortDescription: 'Đoạn bờ biển yên tĩnh, ít người.', description: 'Đoạn bờ biển còn hoang sơ, yên tĩnh dành cho người thích không gian riêng tư. Không có cứu hộ – không nên tắm biển.', highlights: ['Yên tĩnh', 'Hoang sơ', 'Chụp ảnh'], bestTime: 'Sáng sớm', needsVerification: true },
  { name: 'Ruộng muối ven biển', category: 'culture', scene: 'lagoon', shortDescription: 'Nghề làm muối truyền thống vùng biển.', description: 'Nghề làm muối là một nghề truyền thống ở nhiều vùng biển miền Trung. Thông tin về các cánh đồng muối cụ thể cần xác minh.', highlights: ['Nghề truyền thống', 'Nhiếp ảnh', 'Trải nghiệm'], bestTime: 'Mùa nắng', needsVerification: true },
  { name: 'Khu cắm trại bãi cát', category: 'nature', scene: 'camping', shortDescription: 'Cắm trại, đốt lửa trại theo nhóm.', description: 'Không gian cắm trại theo nhóm, ngắm sao đêm và nghe sóng vỗ. Tuân thủ quy định PCCC và vệ sinh môi trường.', highlights: ['Cắm trại', 'Ngắm sao', 'Nhóm bạn'], bestTime: 'Tối mùa hè', needsVerification: true },
  { name: 'Điểm check-in thuyền thúng', category: 'viewpoint', scene: 'boats', shortDescription: 'Thuyền thúng sắc màu trên bãi cát.', description: 'Những chiếc thuyền thúng được kéo lên bãi cát tạo nên khung hình đặc trưng của làng biển.', highlights: ['Check-in', 'Màu sắc', 'Làng biển'], bestTime: 'Sáng', needsVerification: true },
  { name: 'Đêm biển & chợ đêm', category: 'food', scene: 'night', shortDescription: 'Không khí biển về đêm, ăn vặt.', description: 'Buổi tối mùa hè, khu vực ven biển nhộn nhịp với các quán ăn vặt và hoạt động giải trí.', highlights: ['Ăn vặt', 'Giải trí', 'Gió đêm'], bestTime: '19:00 – 22:00', needsVerification: true },
];

type BlogSeed = Pick<BlogPost, 'title' | 'category' | 'excerpt' | 'tags'> & { scene: SceneKind; sections: [string, string][] };

export const BLOG_CATEGORIES = [
  'Kinh nghiệm du lịch',
  'Ẩm thực',
  'Chuẩn bị hành trang',
  'Lịch trình',
  'Văn hoá làng chài',
  'Du lịch gia đình',
  'Du lịch tiết kiệm',
  'Du lịch xanh',
  'An toàn',
];

export const BLOG_SEEDS: BlogSeed[] = [
  { title: 'Kinh nghiệm du lịch biển Quỳnh tự túc từ A đến Z', category: 'Kinh nghiệm du lịch', scene: 'beach', excerpt: 'Di chuyển, lưu trú, ăn uống và những lưu ý để chuyến đi biển Quỳnh trọn vẹn.', tags: ['tự túc', 'kinh nghiệm'], sections: [['Di chuyển', 'Bạn có thể di chuyển bằng ô tô, xe khách hoặc tàu hoả đến khu vực Nghệ An rồi bắt xe đến vùng biển. Hãy kiểm tra lịch trình phương tiện trước khi đi.'], ['Lưu trú', 'Chọn homestay để gần gũi với cuộc sống địa phương, hoặc resort nếu muốn nghỉ dưỡng trọn vẹn. Đặt trước vào mùa hè.'], ['Lưu ý', 'Mang kem chống nắng, mũ rộng vành và luôn tắm biển ở khu vực có cứu hộ.']] },
  { title: 'Ăn gì khi đến biển Quỳnh? 10 món nên thử', category: 'Ẩm thực', scene: 'seafood', excerpt: 'Từ cháo hàu buổi sớm đến mực một nắng nướng than – hành trình vị giác ven biển.', tags: ['hải sản', 'ẩm thực'], sections: [['Món sáng', 'Cháo hàu, bánh mướt, bún cá là những lựa chọn quen thuộc cho bữa sáng.'], ['Hải sản', 'Mực, ghẹ, tôm, ngao – chế biến đơn giản để giữ vị ngọt tự nhiên.'], ['Mẹo', 'Hỏi giá trước khi gọi món, ưu tiên quán đông khách địa phương.']] },
  { title: 'Chuẩn bị gì khi đi biển? Checklist đầy đủ', category: 'Chuẩn bị hành trang', scene: 'sunrise', excerpt: 'Danh sách đồ dùng cần thiết cho chuyến đi biển 2–3 ngày.', tags: ['checklist', 'hành lý'], sections: [['Trang phục', 'Đồ bơi, áo chống nắng, dép đi biển, áo khoác mỏng cho buổi tối.'], ['Đồ dùng', 'Kem chống nắng, kính râm, túi chống nước, thuốc cá nhân.'], ['Giấy tờ', 'CCCD, xác nhận đặt phòng, tiền mặt cho các quán nhỏ.']] },
  { title: 'Gợi ý lịch trình cuối tuần 2 ngày 1 đêm', category: 'Lịch trình', scene: 'sunset', excerpt: 'Lịch trình nhẹ nhàng: bình minh, làng chài, hải sản và hoàng hôn.', tags: ['lịch trình', 'cuối tuần'], sections: [['Ngày 1', 'Nhận phòng, tắm biển buổi chiều, ăn tối hải sản, dạo biển đêm.'], ['Ngày 2', 'Đón bình minh, ghé chợ cá, ăn sáng cháo hàu, trả phòng.']] },
  { title: 'Một buổi sáng ở làng chài', category: 'Văn hoá làng chài', scene: 'village', excerpt: 'Ghi chép nhẹ nhàng về nhịp sống ngư dân khi thuyền về bến.', tags: ['làng chài', 'văn hoá'], sections: [['Thuyền về', 'Khi trời còn tối, những ánh đèn thuyền đã lấp lánh ngoài khơi.'], ['Chợ cá', 'Không khí mua bán tấp nập, hải sản được phân loại ngay trên bãi cát.'], ['Tôn trọng', 'Hãy xin phép trước khi chụp ảnh và không cản trở công việc của ngư dân.']] },
  { title: 'Du lịch biển cùng gia đình có con nhỏ', category: 'Du lịch gia đình', scene: 'pool', excerpt: 'Chọn nơi ở, hoạt động và các lưu ý an toàn cho trẻ.', tags: ['gia đình', 'trẻ em'], sections: [['Nơi ở', 'Ưu tiên phòng gia đình, có hồ bơi và gần biển.'], ['Hoạt động', 'Xây lâu đài cát, thả diều, ngắm bình minh.'], ['An toàn', 'Luôn có người lớn đi kèm khi trẻ chơi gần nước.']] },
  { title: 'Du lịch biển Quỳnh tiết kiệm dưới 2 triệu', category: 'Du lịch tiết kiệm', scene: 'camping', excerpt: 'Mẹo tiết kiệm chi phí đi lại, lưu trú và ăn uống.', tags: ['tiết kiệm', 'sinh viên'], sections: [['Lưu trú', 'Chọn homestay/nhà nghỉ, đi nhóm để chia chi phí.'], ['Ăn uống', 'Mua hải sản ở chợ và nhờ chế biến.'], ['Di chuyển', 'Đi xe khách hoặc tàu, thuê xe máy tại chỗ.']] },
  { title: 'Du lịch xanh: giữ biển sạch từ những việc nhỏ', category: 'Du lịch xanh', scene: 'lagoon', excerpt: 'Những thói quen giúp bảo vệ môi trường biển khi đi du lịch.', tags: ['môi trường', 'du lịch xanh'], sections: [['Rác thải', 'Mang theo túi đựng rác, không để rác lại bãi biển.'], ['Nhựa', 'Dùng bình nước cá nhân, hạn chế ống hút nhựa.'], ['Sinh vật biển', 'Không bắt, không mua sinh vật biển quý hiếm.']] },
  { title: 'An toàn khi tắm biển: những điều phải nhớ', category: 'An toàn', scene: 'beach', excerpt: 'Nhận biết dòng rip, cờ báo hiệu và kỹ năng thoát hiểm cơ bản.', tags: ['an toàn', 'tắm biển'], sections: [['Trước khi xuống nước', 'Khởi động, không tắm khi no hoặc đã uống rượu bia.'], ['Dòng rip', 'Nếu bị cuốn ra xa, bơi song song bờ rồi mới bơi vào.'], ['Cứu hộ', 'Chỉ tắm tại khu vực có cứu hộ và tuân thủ biển báo.']] },
  { title: 'Săn bình minh: giờ nào, chỗ nào đẹp?', category: 'Kinh nghiệm du lịch', scene: 'sunrise', excerpt: 'Bí quyết để có bức ảnh bình minh ưng ý trên biển.', tags: ['bình minh', 'nhiếp ảnh'], sections: [['Giờ đẹp', 'Mùa hè mặt trời mọc sớm, nên có mặt từ khoảng 4h45.'], ['Bố cục', 'Kết hợp thuyền, người dân và đường chân trời.']] },
  { title: 'Hải sản mua ở đâu tươi và giá tốt?', category: 'Ẩm thực', scene: 'market', excerpt: 'Cách chọn hải sản tươi và mặc cả văn minh.', tags: ['hải sản', 'chợ'], sections: [['Chọn hải sản', 'Mực tươi có thân trong, mắt sáng; ghẹ chắc nặng tay.'], ['Mặc cả', 'Hỏi giá vài nơi và mua lượng vừa đủ.']] },
  { title: 'Lịch trình 3 ngày 2 đêm trọn vẹn', category: 'Lịch trình', scene: 'aerial', excerpt: 'Kết hợp nghỉ dưỡng, khám phá và ẩm thực.', tags: ['lịch trình', '3 ngày'], sections: [['Ngày 1', 'Nhận phòng, tắm biển, BBQ tối.'], ['Ngày 2', 'Bình minh, làng chài, food tour.'], ['Ngày 3', 'Dạo biển, mua đặc sản, trả phòng.']] },
  { title: 'Camping bên biển: chuẩn bị gì?', category: 'Chuẩn bị hành trang', scene: 'camping', excerpt: 'Lều, đèn, đồ ăn và những quy tắc khi cắm trại.', tags: ['camping'], sections: [['Dụng cụ', 'Lều chống gió, đèn pin, túi ngủ mỏng.'], ['Quy tắc', 'Không đốt lửa ở khu vực cấm, dọn sạch trước khi rời đi.']] },
  { title: 'Nghề biển và những câu chuyện của ngư dân', category: 'Văn hoá làng chài', scene: 'boats', excerpt: 'Lắng nghe những câu chuyện mưu sinh trên biển.', tags: ['ngư dân'], sections: [['Ra khơi', 'Thời gian ra khơi phụ thuộc con nước và thời tiết.'], ['Ghi chú', 'Các câu chuyện trong bài mang tính minh hoạ.']] },
  { title: 'Gợi ý homestay cho cặp đôi', category: 'Kinh nghiệm du lịch', scene: 'room', excerpt: 'Tiêu chí chọn homestay lãng mạn, yên tĩnh.', tags: ['cặp đôi', 'homestay'], sections: [['Tiêu chí', 'Gần biển, có ban công, yên tĩnh.'], ['Gợi ý', 'Xem các cơ sở có nhãn "Hướng biển" trên nền tảng.']] },
  { title: 'Một ngày ăn sạch, sống xanh ở biển', category: 'Du lịch xanh', scene: 'food', excerpt: 'Trải nghiệm ẩm thực địa phương theo mùa.', tags: ['ăn xanh'], sections: [['Ăn theo mùa', 'Ưu tiên nguyên liệu địa phương, theo mùa.'], ['Giảm rác', 'Mang hộp đựng thức ăn cá nhân.']] },
  { title: 'Biển đêm có gì vui?', category: 'Kinh nghiệm du lịch', scene: 'night', excerpt: 'Hoạt động buổi tối cho nhóm bạn và gia đình.', tags: ['buổi tối'], sections: [['Hoạt động', 'Dạo biển, BBQ, ngắm sao.'], ['Lưu ý', 'Không tắm biển vào ban đêm.']] },
  { title: 'Đi biển mùa thấp điểm: nên hay không?', category: 'Du lịch tiết kiệm', scene: 'sunset', excerpt: 'Ưu và nhược điểm khi du lịch ngoài mùa hè.', tags: ['thấp điểm'], sections: [['Ưu điểm', 'Giá tốt, vắng người, không gian yên tĩnh.'], ['Nhược điểm', 'Thời tiết có thể không phù hợp tắm biển.']] },
  { title: 'Trẻ em và biển: trò chơi gợi ý', category: 'Du lịch gia đình', scene: 'beach', excerpt: 'Những trò chơi an toàn, vui nhộn trên bãi cát.', tags: ['trẻ em', 'trò chơi'], sections: [['Trò chơi', 'Xây lâu đài cát, nhặt vỏ ốc, thả diều.'], ['An toàn', 'Che nắng và bổ sung nước thường xuyên.']] },
  { title: 'Cờ báo hiệu trên bãi biển nghĩa là gì?', category: 'An toàn', scene: 'aerial', excerpt: 'Hiểu đúng các tín hiệu cảnh báo khi tắm biển.', tags: ['an toàn', 'cờ báo'], sections: [['Ý nghĩa', 'Mỗi bãi tắm có thể dùng hệ thống biển báo riêng – hãy hỏi lực lượng cứu hộ tại chỗ.'], ['Nguyên tắc', 'Khi có cảnh báo, tuyệt đối không xuống nước.']] },
];

export const VN_LAST = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
export const VN_MID = ['Văn', 'Thị', 'Minh', 'Thu', 'Hoài', 'Đức', 'Ngọc', 'Thanh', 'Quang', 'Hải', 'Bảo', 'Khánh'];
export const VN_FIRST = ['An', 'Bình', 'Chi', 'Dũng', 'Giang', 'Hà', 'Hiếu', 'Hoa', 'Huy', 'Lan', 'Linh', 'Long', 'Mai', 'Nam', 'Nga', 'Phúc', 'Quân', 'Sơn', 'Tâm', 'Thảo', 'Trang', 'Trung', 'Tú', 'Vy', 'Yến'];
export const CITIES = ['Hà Nội', 'Vinh', 'Thanh Hoá', 'Hà Tĩnh', 'TP. Hồ Chí Minh', 'Hải Phòng', 'Đà Nẵng', 'Ninh Bình', 'Huế', 'Nam Định'];

export const REVIEW_TEMPLATES: { rating: number; title: string; content: string }[] = [
  { rating: 5, title: 'Tuyệt vời, sẽ quay lại', content: 'Phòng sạch sẽ, chủ nhà thân thiện, đi bộ ra biển rất gần. Bình minh ở đây đẹp không tả nổi.' },
  { rating: 5, title: 'Hải sản tươi ngon', content: 'Đồ ăn tươi, giá hợp lý, nhân viên nhiệt tình tư vấn món địa phương.' },
  { rating: 4, title: 'Hài lòng', content: 'Không gian yên tĩnh, phù hợp nghỉ ngơi cuối tuần. Wi-Fi hơi chậm vào buổi tối.' },
  { rating: 4, title: 'Trải nghiệm đáng nhớ', content: 'Hướng dẫn viên nhiệt tình, kể nhiều câu chuyện thú vị về làng chài.' },
  { rating: 5, title: 'Gia đình rất thích', content: 'Phòng rộng rãi, có chỗ cho trẻ con chơi. Các bé thích nhất là buổi BBQ trên bãi cát.' },
  { rating: 3, title: 'Tạm ổn', content: 'Vị trí đẹp nhưng cách âm chưa tốt. Giá cuối tuần hơi cao.' },
  { rating: 4, title: 'Đúng như mô tả', content: 'Mọi thứ đúng như hình ảnh và mô tả, check-in nhanh gọn.' },
  { rating: 5, title: 'Bình minh đẹp nhất từng thấy', content: 'Dậy sớm ra biển là quyết định đúng đắn nhất của chuyến đi.' },
  { rating: 2, title: 'Chưa như kỳ vọng', content: 'Phòng có mùi ẩm, phải đổi phòng. Nhân viên có hỗ trợ nhưng hơi chậm.' },
  { rating: 4, title: 'Giá hợp lý', content: 'So với chất lượng thì giá rất hợp lý, sẽ giới thiệu cho bạn bè.' },
];

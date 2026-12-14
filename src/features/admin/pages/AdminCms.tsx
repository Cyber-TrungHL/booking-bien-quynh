import { PageHeader, Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/primitives';
import { AboutEditor, ContactEditor, FaqEditor, GalleryEditor, HeroEditor, SeoEditor } from '@/features/cms/CmsEditors';
import { BannersEditor, BlogEditor, DestinationsEditor } from '@/features/cms/ContentEditors';

export default function AdminCms() {
  return (
    <div>
      <PageHeader
        eyebrow="UC40"
        title="CMS nội dung website"
        description="Chỉnh sửa nội dung website khách du lịch mà không cần sửa mã nguồn. Thay đổi phản ánh ngay trong cùng trình duyệt."
      />
      <Tabs defaultValue="hero">
        <TabsList className="mb-5">
          <TabsTrigger value="hero">Hero & Slogan</TabsTrigger>
          <TabsTrigger value="banners">Banner</TabsTrigger>
          <TabsTrigger value="about">Giới thiệu</TabsTrigger>
          <TabsTrigger value="destinations">Địa điểm</TabsTrigger>
          <TabsTrigger value="blog">Bài viết</TabsTrigger>
          <TabsTrigger value="gallery">Hình ảnh</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
          <TabsTrigger value="contact">Liên hệ & Footer</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
        </TabsList>
        <TabsContent value="hero"><HeroEditor /></TabsContent>
        <TabsContent value="banners"><BannersEditor /></TabsContent>
        <TabsContent value="about"><AboutEditor /></TabsContent>
        <TabsContent value="destinations"><DestinationsEditor /></TabsContent>
        <TabsContent value="blog"><BlogEditor /></TabsContent>
        <TabsContent value="gallery"><GalleryEditor /></TabsContent>
        <TabsContent value="faq"><FaqEditor /></TabsContent>
        <TabsContent value="contact"><ContactEditor /></TabsContent>
        <TabsContent value="seo"><SeoEditor /></TabsContent>
      </Tabs>
    </div>
  );
}

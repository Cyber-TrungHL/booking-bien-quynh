import { useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Keyboard, Navigation, Pagination, Zoom } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import * as Dialog from '@radix-ui/react-dialog';
import { Expand, X } from 'lucide-react';
import type { ImageRef } from '@/types/models';
import { SceneImage } from './SceneImage';
import { Button } from '@/components/ui/button';

/** Gallery: lưới ảnh (desktop) / swipe (mobile) + xem ảnh toàn màn hình. */
export function Gallery({ images }: { images: ImageRef[] }) {
  const [open, setOpen] = useState(false);
  const [start, setStart] = useState(0);
  const show = (i: number) => {
    setStart(i);
    setOpen(true);
  };
  const imgs = images.length ? images : [{ scene: 'beach' as const, seed: 1, alt: 'Ảnh minh hoạ' }];
  return (
    <>
      <div className="hidden h-[460px] grid-cols-4 grid-rows-2 gap-3 overflow-hidden rounded-[28px] md:grid">
        {imgs.slice(0, 5).map((img, i) => (
          <button key={i} onClick={() => show(i)} className={`group relative overflow-hidden ${i === 0 ? 'col-span-2 row-span-2' : ''}`} aria-label={`Xem ảnh ${i + 1} toàn màn hình`}>
            <SceneImage image={img} className="size-full transition-transform duration-700 group-hover:scale-105" label={i === 0} />
            {i === 4 && imgs.length > 5 && <span className="absolute inset-0 grid place-items-center bg-black/45 text-lg font-semibold text-white">+{imgs.length - 5} ảnh</span>}
          </button>
        ))}
      </div>
      <Button variant="outline" size="sm" className="mt-3 hidden md:inline-flex" onClick={() => show(0)}>
        <Expand /> Xem tất cả {imgs.length} ảnh
      </Button>
      <div className="md:hidden">
        <Swiper modules={[Pagination]} pagination={{ clickable: true }} className="overflow-hidden rounded-3xl">
          {imgs.map((img, i) => (
            <SwiperSlide key={i}>
              <button className="block aspect-[4/3] w-full" onClick={() => show(i)} aria-label={`Xem ảnh ${i + 1}`}>
                <SceneImage image={img} className="size-full" label />
              </button>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/95" />
          <Dialog.Content className="fixed inset-0 z-[71] flex items-center outline-none" data-lenis-prevent>
            <Dialog.Title className="sr-only">Thư viện ảnh</Dialog.Title>
            <Dialog.Description className="sr-only">Vuốt hoặc dùng phím mũi tên để xem ảnh</Dialog.Description>
            <Dialog.Close asChild>
              <button className="absolute top-4 right-4 z-10 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Đóng">
                <X />
              </button>
            </Dialog.Close>
            <Swiper modules={[Navigation, Pagination, Keyboard, Zoom]} initialSlide={start} navigation pagination={{ type: 'fraction' }} keyboard zoom className="h-full w-full [--swiper-navigation-color:#fff] [--swiper-pagination-color:#fff]">
              {imgs.map((img, i) => (
                <SwiperSlide key={i} className="!flex items-center justify-center p-4 sm:p-16">
                  <div className="swiper-zoom-container">
                    <SceneImage image={img} className="aspect-[16/10] w-[min(92vw,1200px)] rounded-2xl" label />
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

// One line per bomb: what it does, shown in the hand and in Sổ mỏ.
import type { BombId } from '../../core/dig/bombs'

export const ABOUT: Record<BombId, string> = {
  phao: 'Nổ hình chữ thập nhỏ.',
  tron: 'Nổ một khối 3×3.',
  day: 'Nổ dọc theo hàng của hố và khoét thêm hai đầu.',
  cot: 'Nổ dọc theo cột của hố và khoét thêm hai đầu.',
  chuthap: 'Nổ cả hàng lẫn cột.',
  cheo: 'Nổ hai đường chéo.',
  khoan: 'Kéo theo hướng nào thì khoan xuyên đá cứng theo hướng đó.',
  chum: 'Tách thành nhiều quả nhỏ rơi xung quanh.',
  hengio: 'Tự nổ sau 3 lần xếp, mạnh gấp đôi. Bấm Kích nổ sớm thì chỉ mạnh bình thường.',
  daychuyen: 'Kích luôn bom đã đặt gần đó và các mạch quặng nối nhau.',
  tu: 'Hút quặng quanh đó, quặng trả xu gấp đôi.',
  nhiet: 'Nung chảy: mạnh gấp 3 lên kim loại và băng.',
  song: 'Sóng tròn rỗng giữa, đập vào vòng ngoài.',
  lan: 'Lăn theo hướng kéo tới khi gặp đá cứng rồi nổ.',
  nay: 'Nảy nhiều lần theo hướng kéo, mỗi lần một vụ nổ.',
  tenlua: 'Bay tới tận rìa theo hướng kéo rồi nổ lớn.',
  hoden: 'Hút mọi thứ vào giữa rồi xóa một vùng 5×5.',
  phale: 'Đá bị nổ hóa thành xu.',
  muabom: 'Bom trút xuống khắp mép hố.',
  tia: 'Tia rộng 3 ô bắn xuyên bản đồ theo hướng kéo.',
  diachan: 'Rung nứt mọi ô đất đá sát hố.',
  nhanban: 'Lặp lại quả bom vừa nổ.',
  hatnhan: 'Nổ bán kính 5 ô, sức phá rất lớn.',
  phanvatchat: 'Xóa sạch vùng 7×7, kể cả lõi pha lê.',
}

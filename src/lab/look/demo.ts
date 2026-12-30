// Real content for the preview page: long titles, full diacritics, formulas.
import type { LookIcon } from './icons'

export interface DemoSet { id: string; title: string; subject: string; tone: string; icon: LookIcon; meta: string }
export interface DemoQuestion { q: string; options: string[]; correct: number; why: string }

export const SETS: readonly DemoSet[] = [
  { id: 'li', title: 'Sóng cơ và giao thoa sóng: ôn tập giữa học kì II, có lời giải chi tiết', subject: 'Vật lí 11', tone: 'var(--teal)', icon: 'atom', meta: 'Lần trước 8,5/10, sai 3 câu' },
  { id: 'toan', title: 'Tích phân từng phần và ứng dụng tính diện tích hình phẳng', subject: 'Toán 12', tone: 'var(--clay)', icon: 'math-operations', meta: '64 câu' },
  { id: 'hoa', title: 'Este, lipit và chất giặt rửa', subject: 'Hóa học 12', tone: 'var(--plum)', icon: 'flask', meta: 'Lần trước 9/10, sai 2 câu' },
]

export const QUESTIONS: readonly DemoQuestion[] = [
  {
    q: 'Một sóng ngang truyền trên sợi dây rất dài với tốc độ $v = 4$ m/s và tần số $f = 20$ Hz. Khoảng cách ngắn nhất giữa hai điểm trên cùng phương truyền sóng dao động **ngược pha** là',
    options: ['$5$ cm', '$10$ cm', '$20$ cm', '$40$ cm'],
    correct: 1,
    why: 'Bước sóng $\\lambda = \\dfrac{v}{f} = \\dfrac{4}{20} = 0{,}2$ m. Hai điểm gần nhau nhất dao động ngược pha cách nhau $\\dfrac{\\lambda}{2} = 10$ cm.',
  },
  {
    q: 'Sóng ngang là sóng có phương dao động của các phần tử môi trường',
    options: ['trùng với phương truyền sóng', 'luôn nằm ngang, không phụ thuộc vào nguồn phát sóng', 'vuông góc với phương truyền sóng', 'luôn thẳng đứng'],
    correct: 2,
    why: 'Theo định nghĩa, phần tử của sóng ngang dao động vuông góc với phương truyền sóng.',
  },
  {
    q: 'Trong thí nghiệm Y-âng, khoảng vân được tính bằng công thức nào sau đây?',
    options: ['$i = \\dfrac{\\lambda D}{a}$', '$i = \\dfrac{\\lambda a}{D}$', '$i = \\dfrac{a D}{\\lambda}$', '$i = \\dfrac{\\lambda}{a D}$'],
    correct: 0,
    why: 'Khoảng vân tỉ lệ thuận với bước sóng $\\lambda$ và khoảng cách $D$, tỉ lệ nghịch với khoảng cách hai khe $a$.',
  },
]

export const PARTS = [
  { title: 'Lí thuyết về dao động và sóng cơ', n: 12 },
  { title: 'Nhận biết: các đại lượng đặc trưng của sóng', n: 16 },
  { title: 'Thông hiểu: phương trình sóng, độ lệch pha giữa hai điểm trên phương truyền sóng', n: 14 },
  { title: 'Vận dụng: giao thoa sóng mặt nước với hai nguồn kết hợp cùng pha', n: 11 },
  { title: 'Sóng dừng trên dây hai đầu cố định', n: 7 },
  { title: 'Đúng sai', n: 4 },
]

export const LETTERS = 'ABCD'

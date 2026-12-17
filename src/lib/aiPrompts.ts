// Ready-made messages the user sends to their AI together with clinder-guide.md (shown in the Guide sheet).
// Keep in sync with public/clinder-guide.md §1 (the four ways of working).

export interface AiPrompt { id: 'quick' | 'plan' | 'convert' | 'summary'; name: string; text: string }

export const AI_PROMPTS: AiPrompt[] = [
  {
    id: 'quick',
    name: 'Làm ngay',
    text: `Làm theo file clinder-guide.md đính kèm: tạo bộ câu hỏi từ tài liệu mình gửi.
Môn: … · Lớp: … · Số câu: …`,
  },
  {
    id: 'plan',
    name: 'Lên kế hoạch trước',
    text: `Làm theo file clinder-guide.md đính kèm, cách "Lên kế hoạch": chưa tạo bộ bài, hãy đề xuất kế hoạch và hỏi mình những điểm cần duyệt.
Môn: … · Lớp: … · Số câu: …`,
  },
  {
    id: 'convert',
    name: 'Chuyển nguyên văn',
    text: `Làm theo file clinder-guide.md đính kèm, cách "Chuyển nguyên văn": giữ nguyên câu hỏi, đáp án và thứ tự của đề mình gửi.
Môn: … · Lớp: …`,
  },
  {
    id: 'summary',
    name: 'Tóm tắt bài học',
    text: `Làm theo file clinder-guide.md đính kèm, cách "Tóm tắt bài học": sơ đồ tư duy, lý thuyết ngắn, thẻ ghi nhớ và vài câu kiểm tra nhanh.
Môn: … · Lớp: … · Số câu kiểm tra: …`,
  },
]

# Quy tắc dự án cho AI & Lập trình viên

## 1. Quy tắc Đóng gói Nhạc Phòng Nhảy (BẮT BUỘC — Tránh bản quyền tối đa)
Khi người dùng gửi file nhạc (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`) để thêm vào Phòng nhảy:

1. **TUYỆT ĐỐI KHÔNG** giữ lại hoặc commit file âm thanh gốc (`.mp3`, `.wav`, `.m4a`, `.ogg`, `.flac`) trong `public/` (kể cả `public/assets/aistudio/`), `src/`, hoặc repo GitHub.
2. **LUÔN LUÔN** chuyển đổi file nhạc sang định dạng mã hóa nhị phân `.avapack` (`AVAP1` — đã xóa sạch ID3 tags và mã hóa rolling-XOR) bằng script có sẵn:
   ```bash
   node scripts/pack-audio.mjs <duong-dan-file-nhac> <so-thu-tu-bai>
   # Ví dụ:
   node scripts/pack-audio.mjs public/assets/aistudio/song.mp3 02
   ```
   Script sẽ tự xuất ra `public/assets/packs/ava_track_02.avapack` **và tự động xóa file `.mp3` gốc**.
3. **Đặt tên trung tính:** Đặt tên file là `ava_track_XX.avapack` (không chứa tên ca sĩ hay tên bài hát trong tên file).
4. **Khai báo bài hát trong `src/types/danceMusic.ts`:**
   - Thêm bài mới vào `DEFAULT_DANCE_SONGS` với `audioUrl: \`${PUBLIC_ASSET_BASE}assets/packs/ava_track_XX.avapack\``.
   - Đặt `artist: 'AVA Studio Pack'` (không ghi tên nghệ sĩ gốc hay link ngoài vào source code).
   - Nhạc sẽ được người chơi tự bấm tải theo yêu cầu và giải mã trong RAM lưu riêng vào `IndexedDB` của trình duyệt người chơi (không lưu file MP3 trên server/GitHub).
5. **Nhắc người dùng khi đồng bộ GitHub:** Chỉ hướng dẫn kéo thả `public/assets/packs/ava_track_XX.avapack` và các file `src/` đã sửa; luôn nhắc xóa `public/assets/aistudio/` trên GitHub nếu từng lỡ up nhầm.

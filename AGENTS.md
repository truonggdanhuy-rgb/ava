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

## 2. Ghi chú kỹ thuật cho AI (Không hiển thị ra UI người chơi)
- **Giao diện danh sách bài hát sạch:** Chỉ hiển thị tên bài hát, `BPM` và thời lượng (`mm:ss`). **KHÔNG** hiển thị thể loại, không lặp BPM vào tên bài hát, không hiện nhãn `"Có nghỉ 6s"` và **không** hiển thị thanh `"Nạp link songs.json / Chọn MP3 / Đóng gói .avapack"` ra giao diện người chơi.
- **Nhịp nghỉ giữa bài (tự động):** Mọi bài hát có `durationSec > 90` tự động có quãng nghỉ 6s kèm đếm ngược `3-2-1` ở giữa bài (logic nằm trong `DanceRoomOverlayHUD.tsx`, chạy ngầm không cần ghi nhãn trên thẻ bài hát).
- **Kho nhạc Cloud JSON & Codec (nội bộ):** Các hàm hỗ trợ nạp kho `songs.json` từ xa (`fetchRemoteSongCatalog`, `loadSavedRemoteCatalogUrl`), nạp nhạc cục bộ (`importLocalAudioSong`) và mã hóa trình duyệt (`encodeAudioToAvaPack`) vẫn có sẵn trong `src/utils/danceSongStore.ts` và `src/utils/dancePackCodec.ts` để AI sử dụng khi cần, không bày ra UI.


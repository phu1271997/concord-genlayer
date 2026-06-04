# QUY TRÌNH DEPLOY & VERIFY

Để triển khai các contract trên GenLayer Studio, bạn hãy thực hiện theo các bước chi tiết dưới đây:

## 1. Chuẩn bị môi trường Studio
1. Mở trình duyệt và truy cập: **[GenLayer Studio Run/Debug](https://studio.genlayer.com/run-debug)**
2. Nhấp vào biểu tượng **Settings** (hình bánh răng ở phía dưới bên trái hoặc góc trên).
3. Chọn **Reset Storage** và nhấn **Confirm**.
4. Thực hiện **Hard refresh** lại trang (nhấn tổ hợp phím `Cmd+Shift+R` trên macOS hoặc `Ctrl+Shift+F5` trên Windows/Linux).

## 2. Triển khai Sanity-Check Contract
1. Tạo một tab contract mới trên Studio.
2. Sao chép và dán toàn bộ nội dung file [storage_test.py](file:///Users/ai/bot%20AI/Concord/contracts/storage_test.py) vào khung soạn thảo.
3. Nhấp vào nút **Deploy**.
4. Khi giao dịch (transaction) được tạo, nhấp vào transaction đó ở thanh bên (sidebar) để xem thông tin chi tiết. Đợi transaction hoàn thành và xác nhận:
   - `Status`: `FINALIZED`
   - `Result`: `SUCCESS` (Đây là bước tối quan trọng để đảm bảo VM đã biên dịch và chạy thành công).
5. Gọi hàm `put(k="test_key", v="hello_genlayer")` trên giao diện Studio. Xác nhận transaction thành công.
6. Gọi hàm `get(k="test_key")` để kiểm tra kết quả trả về đúng `"hello_genlayer"`.

## 3. Triển khai Concord Contract chính
1. Sau khi contract sanity-check hoạt động ổn định, tạo một tab contract mới trên Studio.
2. Sao chép và dán toàn bộ nội dung file [concord.py](file:///Users/ai/bot%20AI/Concord/contracts/concord.py) vào khung soạn thảo.
3. Nhấp vào nút **Deploy**.
4. Tương tự bước trên, nhấp vào transaction vừa deploy ở sidebar để đảm bảo `Result: SUCCESS` chứ không chỉ dừng ở `Status: FINALIZED`.

---

## 4. Hướng dẫn sửa lỗi (Troubleshooting)

Nếu transaction deploy hoặc call của bạn hiển thị `Result: ERROR`, hãy kiểm tra lỗi chi tiết trong traceback của transaction và đối chiếu với các lỗi phổ biến sau:

| Lỗi gặp phải | Nguyên nhân | Cách khắc phục |
| :--- | :--- | :--- |
| `Contract Queues not found` hoặc `Contract IdlenessPhase not found` | Studio tự động fallback về phiên bản GenVM cũ hơn do thiếu khai báo phiên bản. | Đảm bảo dòng đầu tiên của file luôn là `# v0.2.16`. |
| `AssertionError: Is right the same storage type? TreeMap <- TreeMap` | Khởi tạo TreeMap/DynArray thủ công trong hàm khởi tạo `__init__`. | Không gán giá trị cho TreeMap/DynArray trong `__init__`. GenVM tự động khởi tạo chúng thành rỗng `{}`. |
| Lỗi biên dịch Schema hoặc Signature | Sử dụng kiểu dữ liệu không được hỗ trợ trong signature của method `@gl.public` hoặc khai báo storage sai. | Loại bỏ kiểu `float`, `list`, `dict` khỏi các tham số/kết quả trả về của hàm public. Sử dụng các kiểu dữ liệu hợp lệ: `str`, `bool`, `bytes`, `int`, sized ints (`u8`..`u256`, `i8`..`i256`), `Address`, `DynArray[T]`, `TreeMap[K, V]`. |
| `AttributeError: module 'genlayer' has no attribute 'Contract'` | Sử dụng cách import khác như `import genlayer as gl` hoặc `import genlayer` thủ công, làm ghi đè biến global đã được inject sẵn. | Chỉ được sử dụng duy nhất câu lệnh import: `from genlayer import *`. |
| Lỗi "Not deployed yet" dù transaction deploy đã hiển thị `FINALIZED` | Transaction deploy thất bại trong quá trình thực thi trên máy ảo. | Click trực tiếp vào transaction ở sidebar và kiểm tra trường `Result`. Nếu có lỗi, hãy sửa code theo các rule trên, sau đó **Reset Storage** và deploy lại. |
| Môi trường đột ngột không nhận diện hoặc lỗi không rõ nguyên nhân | Xung đột bộ nhớ tạm hoặc state cũ trên Studio. | Thực hiện **Reset Storage** trong Settings và **Hard Refresh** lại trình duyệt. |

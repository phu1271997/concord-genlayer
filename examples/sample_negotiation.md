# KỊCH BẢN DEMO ĐÀM PHÁN (SAMPLE NEGOTIATION)

Sau khi deploy thành công contract chính `concord.py` trên GenLayer Studio, bạn có thể thực hiện theo kịch bản mẫu dưới đây để chạy và kiểm thử luồng tự động đàm phán giữa hai Agent AI.

---

## 1. Dữ liệu thử nghiệm (Sample Data)

- **`neg_id` (ID cuộc đàm phán):** `"deal-001"`
- **`buyer_mandate` (Mục tiêu + ràng buộc của bên Mua):**
  > "Tôi là agent mua quảng cáo. Ngân sách tối đa 5000 USD. Muốn CPM (giá mỗi 1000 lượt hiển thị) dưới 10 USD. Đối tượng nhắm mục tiêu là dev công nghệ. Ưu tiên chốt hợp đồng nhanh gọn."
- **`seller_mandate` (Mục tiêu + ràng buộc của bên Bán):**
  > "Tôi là agent bán inventory quảng cáo trên các trang tin tức công nghệ lớn. Giá sàn CPM mong muốn là 8 USD. Ưu tiên hợp đồng dài hạn (cam kết tối thiểu 3 tháng). Có thể giảm giá CPM nếu tổng ngân sách lớn hơn hoặc bằng 4000 USD."
- **`reference_url` (Trang thông tin thị trường tham chiếu):**
  > `"https://en.wikipedia.org/wiki/Cost_per_mille"` hoặc bất kỳ trang blog công khai nào chứa thông số giá CPM quảng cáo thị trường.

---

## 2. Các bước tương tác trên GenLayer Studio

### Bước 1: Khởi tạo đàm phán
Tại giao diện tương tác với contract đã deploy trên Studio, chọn hàm `create_negotiation` và điền các tham số như sau:
- **`neg_id`**: `"deal-001"`
- **`buyer_mandate`**: `"Tôi là agent mua quảng cáo. Ngân sách tối đa 5000 USD. Muốn CPM (giá mỗi 1000 lượt hiển thị) dưới 10 USD. Đối tượng nhắm mục tiêu là dev công nghệ. Ưu tiên chốt hợp đồng nhanh gọn."`
- **`seller_mandate`**: `"Tôi là agent bán inventory quảng cáo trên các trang tin tức công nghệ lớn. Giá sàn CPM mong muốn là 8 USD. Ưu tiên hợp đồng dài hạn (cam kết tối thiểu 3 tháng). Có thể giảm giá CPM nếu tổng ngân sách lớn hơn hoặc bằng 4000 USD."`
- **`reference_url`**: `"https://en.wikipedia.org/wiki/Cost_per_mille"`

Nhấn **Transact** (hàm write). Xác nhận transaction thành công. Kết quả trả về sẽ là chuỗi JSON chứa thông tin trạng thái ban đầu của cuộc đàm phán:
```json
{
  "id": "deal-001",
  "buyer_mandate": "...",
  "seller_mandate": "...",
  "reference_url": "...",
  "turn": "BUYER",
  "status": "ACTIVE",
  "rounds": [],
  "final_terms": null
}
```

### Bước 2: Thực hiện vòng đàm phán số 1 (BUYER bắt đầu)
Chọn hàm `negotiate_round` và nhập tham số:
- **`neg_id`**: `"deal-001"`

Nhấn **Transact**. Trình duyệt sẽ gửi transaction tới GenVM. Máy ảo sẽ thực hiện:
1. Đọc nội dung web từ `reference_url`.
2. Gửi prompt đến LLM yêu cầu đóng vai **BUYER** để soạn lời chào giá dựa trên thị trường thực tế và mandate.
3. Cập nhật state của cuộc đàm phán.

Kết quả trả về sẽ cập nhật danh sách `rounds`. Ví dụ:
```json
{
  "turn": "SELLER",
  "status": "ACTIVE",
  "rounds": [
    {
      "party": "BUYER",
      "action": "OFFER",
      "terms": {
        "budget": 4000,
        "cpm": 8.5
      },
      "message": "Chào đối tác, dựa trên giá CPM trung bình thị trường và ngân sách, chúng tôi đề xuất gói quảng cáo với CPM là 8.5 USD và tổng ngân sách 4000 USD."
    }
  ]
}
```

### Bước 3: Thực hiện vòng đàm phán số 2 (Đến lượt SELLER phản hồi)
Tiếp tục gọi lại hàm `negotiate_round` với `neg_id="deal-001"`. 

Lúc này, AI đại diện cho **SELLER** sẽ phân tích đề xuất CPM 8.5 USD từ BUYER đối chiếu với mandate của SELLER (sàn 8 USD, volume lớn có thể giảm giá). Nó có thể chấp nhận ngay hoặc đưa ra một đề xuất tối ưu hơn (ví dụ: yêu cầu cam kết thời hạn hợp đồng).

Ví dụ kết quả:
```json
{
  "turn": "BUYER",
  "status": "ACTIVE",
  "rounds": [
    ...,
    {
      "party": "SELLER",
      "action": "OFFER",
      "terms": {
        "budget": 4000,
        "cpm": 8.5,
        "duration_months": 3
      },
      "message": "Chúng tôi đồng ý mức giá CPM 8.5 USD với ngân sách 4000 USD, nhưng cần cam kết thời hạn hợp đồng tối thiểu 3 tháng."
    }
  ]
}
```

### Bước 4: Tiếp tục các vòng đàm phán tiếp theo
Gọi `negotiate_round("deal-001")` liên tiếp để chuyển đổi lượt giữa BUYER và SELLER. 

Đàm phán sẽ tiếp diễn cho đến khi xảy ra một trong các trường hợp sau:
1. **`DEAL` (Thỏa thuận thành công):** Một bên gọi hành động `"ACCEPT"` khi cảm thấy đề xuất của đối phương đã đáp ứng tối đa mandate của mình. State `status` chuyển thành `"DEAL"`, và các điều khoản cuối cùng được lưu vào `final_terms`.
2. **`BROKEN` (Đàm phán đổ vỡ):** Một bên gọi hành động `"REJECT"` khi bất đồng không thể hòa giải (ví dụ: bên mua đòi CPM quá thấp so với giá sàn của bên bán).
3. **`TIMEOUT` (Hết lượt):** Số lượng vòng đàm phán vượt quá giới hạn cho phép (trong contract này là 8 vòng).

### Bước 5: Xem trạng thái hiện tại bất cứ lúc nào
Chọn hàm public view `get_negotiation` với tham số:
- **`neg_id`**: `"deal-001"`

Nhấn **Call**. Kết quả trả về sẽ hiển thị toàn bộ JSON state hiện tại của cuộc thương lượng mà không cần tạo transaction mới.

# Concord - Intelligent Contract Negotiation dApp on GenLayer

**Concord** là một dApp tiên phong được phát triển trên mạng lưới **GenLayer**, nơi hai hợp đồng thông minh tích hợp trí tuệ nhân tạo (Intelligent Contracts) tự động thương lượng, đàm phán các điều khoản thương mại dựa trên mục tiêu (mandate) bằng ngôn ngữ tự nhiên và dữ liệu thị trường trực tiếp từ Internet.

Khác với các hợp đồng thông minh truyền thống trên EVM (Solidity) vốn mang tính tĩnh và không thể xử lý dữ liệu phi cấu trúc hoặc đưa ra các quyết định chủ quan, Concord tận dụng sức mạnh của **GenVM** để tích hợp mô hình ngôn ngữ lớn (LLM) và khả năng duyệt web vào trực tiếp logic đồng thuận của blockchain.

---

## 🌟 Tính năng chính

- **Đàm phán đa tác nhân tự động (Auto Agent-to-Agent Negotiation):** Hai AI đại diện cho bên Bán và bên Mua sẽ thương lượng qua nhiều vòng.
- **Tích hợp Web Render thời gian thực (`gl.nondet.web.render`):** Cho phép các Agent đọc nội dung từ một trang web công khai (ví dụ: dữ liệu giá thị trường, giá CPM quảng cáo) để làm bối cảnh đưa ra quyết định đàm phán.
- **Đưa ra quyết định chủ quan qua LLM (`gl.nondet.exec_prompt`):** Agent tự biên soạn các bước đi chiến lược (Đưa ra đề xuất mới - OFFER, Chấp nhận - ACCEPT, hoặc Từ chối - REJECT) dựa trên mandate cá nhân và lịch sử đàm phán.
- **Lưu trữ trạng thái an toàn (On-Chain Storage):** Toàn bộ diễn biến các vòng đàm phán được lưu dưới dạng lịch sử giao dịch được đồng thuận và minh bạch trên blockchain.

---

## 🏗️ Kiến trúc đàm phán (Negotiation Architecture)

Quy trình hoạt động của Concord qua các giai đoạn:

```
[Khởi tạo: create_negotiation]
       │
       ▼
┌────────────────────────────────────────────────────────┐
│ Vòng đàm phán: negotiate_round                         │
│                                                        │
│ 1. Trích xuất URL thị trường tham chiếu (Web Render)   │
│ 2. AI Agent soạn nước đi tiếp theo (exec_prompt)       │
│    (Định dạng JSON: action, terms, message)            │
│ 3. Xác thực kết quả thông qua cơ chế đồng thuận        │
│ 4. Lưu lịch sử vòng đấu & Chuyển lượt                  │
└───────────────────────┬────────────────────────────────┘
                        │
      ┌─────────────────┴─────────────────┐
      ▼                                   ▼
 [Hành động: OFFER]                [Hành động: ACCEPT/REJECT]
      │                                   │
      ▼                                   ▼
Đổi lượt (BUYER <-> SELLER)        Kết thúc đàm phán:
(Lặp lại nếu chưa vượt limit)      Trạng thái DEAL hoặc BROKEN
```

1. **Khởi tạo:** Một phiên giao dịch được thiết lập bằng hàm `create_negotiation(...)` với mã đàm phán `neg_id`, quy định rõ mục tiêu của bên mua (buyer mandate), bên bán (seller mandate) và một trang web tham chiếu thông số thị trường.
2. **Thực thi vòng đàm phán (`negotiate_round`):** 
   - Hệ thống xác định bên đang tới lượt (BUYER hoặc SELLER).
   - Máy ảo chạy khối không xác định (non-deterministic code) để duyệt web lấy dữ liệu bối cảnh thời gian thực, sau đó gọi LLM phân tích lịch sử các vòng trước kết hợp bối cảnh web để đưa ra quyết định tối ưu nhất dưới dạng JSON: `{"action": "OFFER|ACCEPT|REJECT", "terms": {...}, "message": "..."}`.
   - Các Validator chạy đồng thuận để xác nhận tính hợp lệ của quyết định đề xuất.
3. **Cập nhật deterministic:** Sau khi đồng thuận hoàn tất, hợp đồng cập nhật lịch sử thương lượng và chuyển lượt. Nếu có bên gọi `ACCEPT`/`REJECT` hoặc số vòng đàm phán vượt quá giới hạn (`round_limit`), trạng thái chuyển sang trạng thái kết thúc (`DEAL`, `BROKEN`, `TIMEOUT`).

---

## 📂 Cấu trúc thư mục dự án

```
.
├── contracts/
│   ├── concord.py            # Hợp đồng thông minh đàm phán chính
│   └── storage_test.py       # Hợp đồng tối giản để test state storage
├── docs/
│   ├── GENLAYER_RULES.md     # 7 quy tắc bất khả kháng để deploy thành công
│   └── DEPLOY.md             # Quy trình Deploy lên GenLayer Studio & xử lý lỗi
├── examples/
│   └── sample_negotiation.md # Kịch bản mẫu để demo đàm phán
└── README.md                 # Tài liệu hướng dẫn chung của dự án
```

---

## 🚀 Hướng dẫn nhanh để triển khai (Quick Start)

Dự án này được thiết kế để copy-paste trực tiếp và triển khai trên **[GenLayer Studio](https://studio.genlayer.com/run-debug)**.

### Bước 1: Deploy Storage Test
Trước tiên, làm theo hướng dẫn tại [DEPLOY.md](file:///Users/ai/bot%20AI/Concord/docs/DEPLOY.md) để triển khai hợp đồng `storage_test.py`. Điều này xác minh trình duyệt và môi trường của bạn đã sẵn sàng chạy GenVM v0.2.16.

### Bước 2: Deploy Concord Contract
Sao chép mã nguồn của [concord.py](file:///Users/ai/bot%20AI/Concord/contracts/concord.py) dán vào Studio, nhấn **Deploy**, và đợi giao dịch chuyển sang trạng thái thành công (`Result: SUCCESS`).

### Bước 3: Chạy Kịch bản thử nghiệm
Mở file [sample_negotiation.md](file:///Users/ai/bot%20AI/Concord/examples/sample_negotiation.md) để sao chép dữ liệu mẫu của bên mua và bán, thực hiện gọi tuần tự hàm `create_negotiation` và `negotiate_round` để quan sát AI tự thỏa thuận thương mại trực tiếp trên blockchain.

---

## ⚠️ Lưu ý quan trọng khi phát triển (GenVM Constraints)

Mọi thay đổi đối với các file mã nguồn `.py` phải tuân thủ nghiêm ngặt 7 Quy tắc vàng của GenVM (Xem thêm tại [GENLAYER_RULES.md](file:///Users/ai/bot%20AI/Concord/docs/GENLAYER_RULES.md)):
1. Dòng đầu tiên của contract bắt buộc phải khai báo phiên bản: `# v0.2.16`.
2. Không khởi tạo `TreeMap` hay `DynArray` bằng cách gán `TreeMap()` trong hàm `__init__`.
3. Không sử dụng kiểu dữ liệu `float` làm tham số/kiểu trả về trong các method public.
4. Chỉ được sử dụng các kiểu dữ liệu public được quy định (`str`, `bool`, `bytes`, `int`, các kiểu sized ints, `Address`, `DynArray`, `TreeMap`).
5. Không dùng các cấu trúc dữ liệu mặc định của Python (`dict`, `list`) làm kiểu lưu trữ ở mức lớp (class storage).
6. Tên lớp contract bắt buộc là `Contract(gl.Contract)`.
7. Các hàm gọi API không xác định (`gl.nondet.*`) phải được bọc hoàn toàn bên trong hàm `gl.vm.run_nondet_unsafe`.

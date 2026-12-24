## Yêu cầu và quy tắc

3. Yêu cầu chức năng (Functional Requirements)	10

3.4. Quy tắc xử lý chung (General Business Rules)	18

1.1. Mục đích (Purpose)

Tài liệu Software Requirements Specification (SRS) này được xây dựng nhằm mô tả các yêu cầu chức năng và phi chức năng của ứng dụng di động hỗ trợ so sánh giá và đặt phòng lưu trú.

Tài liệu là cơ sở thống nhất giữa các thành viên phát triển, kiểm thử và các bên liên quan trong quá trình phân tích, thiết kế, xây dựng và đánh giá hệ thống. Cụ thể, tài liệu hướng đến các mục đích:

Xác định phạm vi, đối tượng sử dụng và các chức năng chính của hệ thống.

Mô tả các yêu cầu nghiệp vụ được chuyển thành yêu cầu phần mềm cụ thể.

Làm cơ sở cho việc thiết kế kiến trúc, cơ sở dữ liệu, giao diện người dùng và RESTful API.

Cung cấp căn cứ để xây dựng các trường hợp kiểm thử và nghiệm thu chức năng.

Hạn chế sự không thống nhất trong cách hiểu và triển khai yêu cầu giữa các thành viên.

Đối tượng sử dụng tài liệu bao gồm nhóm phát triển phần mềm, người thiết kế giao diện, người kiểm thử, quản trị viên hệ thống và các bên liên quan đến quá trình xây dựng ứng dụng.

1.5. Tổng quan tài liệu (Document Overview)

Tài liệu SRS được tổ chức thành các phần nhằm trình bày đầy đủ yêu cầu của ứng dụng:

Phần 1 – Giới thiệu: Trình bày mục đích, phạm vi sản phẩm, thuật ngữ và tài liệu tham khảo.

Phần 2 – Mô tả tổng quan: Trình bày bối cảnh hệ thống, các nhóm người dùng, môi trường vận hành, giới hạn kỹ thuật và các giả định.

Phần 3 – Yêu cầu chức năng: Đặc tả các chức năng của Admin, Đối tác và Người dùng theo từng module, bao gồm luồng xử lý và điều kiện nghiệp vụ.

Phần 4 – Yêu cầu giao diện bên ngoài: Mô tả giao diện người dùng, giao tiếp với backend, cơ sở dữ liệu và các dịch vụ liên quan.

Phần 5 – Yêu cầu phi chức năng: Xác định các yêu cầu về hiệu năng, bảo mật, độ tin cậy, khả năng sử dụng, tương thích và bảo trì.

Phần 6 – Yêu cầu dữ liệu và phụ lục: Trình bày các quy tắc dữ liệu, mô hình liên quan, thuật ngữ bổ sung và bảng truy vết yêu cầu.

2.5. Ràng buộc thiết kế và triển khai (Design and Implementation Constraints)

Hệ thống cần tuân thủ các ràng buộc sau:

Nền tảng: Ứng dụng được phát triển ưu tiên cho Android trong phạm vi đồ án 1.

Công nghệ: Frontend sử dụng React Native với Expo và TypeScript; Backend sử dụng Java Spring Boot; dữ liệu được lưu trữ trên Supabase PostgreSQL.

Giao tiếp: Frontend và Backend trao đổi dữ liệu thông qua RESTful API với định dạng JSON.

Dữ liệu so sánh: Trong đồ án 1, dữ liệu giá từ các nguồn bên ngoài được mô phỏng bằng Mock Data, chưa yêu cầu tích hợp API thực tế.

Phân quyền: Hệ thống phải phân biệt quyền truy cập và chức năng của User, Partner và Admin.

Ngôn ngữ: Giao diện và nội dung hệ thống cần hỗ trợ tiếng Việt và tiếng Anh.

Mở rộng: Thiết kế cần tạo điều kiện để bổ sung nguồn dữ liệu, nền tảng và chức năng mới trong các giai đoạn phát triển tiếp theo.

3. Yêu cầu chức năng (Functional Requirements)

Phần này mô tả các chức năng mà hệ thống cần cung cấp cho ba nhóm người dùng: User, Partner và Admin. Mỗi yêu cầu được gán mã định danh để thuận tiện cho việc thiết kế, lập trình, kiểm thử và truy vết.

Các yêu cầu dưới đây được chia theo nhóm chức năng, dựa trên phạm vi dự án đã cung cấp. Những chi tiết chưa được xác định như quy tắc nghiệp vụ cụ thể, thời hạn hay giới hạn dữ liệu sẽ cần được nhóm thống nhất trước khi triển khai.

3.1.1. Quản lý tài khoản

Mã

Tên yêu cầu

Mô tả

FR-USER-001

Đăng ký

Hệ thống cho phép người dùng tạo tài khoản để sử dụng ứng dụng.

FR-USER-002

Đăng nhập

Hệ thống cho phép người dùng đăng nhập bằng thông tin tài khoản hợp lệ.

FR-USER-003

Quản lý thông tin cá nhân

Người dùng có thể xem và cập nhật thông tin cá nhân của mình.

FR-USER-004

Đăng xuất

Người dùng có thể đăng xuất khỏi tài khoản hiện tại.

3.1.2. Tìm kiếm và khám phá nơi lưu trú

Mã

Tên yêu cầu

Mô tả

FR-USER-005

Tìm kiếm nơi lưu trú

Hệ thống cho phép người dùng tìm kiếm cơ sở lưu trú theo địa điểm hoặc từ khóa.

FR-USER-006

Lọc kết quả

Người dùng có thể lọc kết quả theo mức giá, số sao, đánh giá, tiện ích và các tiêu chí được hỗ trợ.

FR-USER-007

Sắp xếp kết quả

Hệ thống cho phép sắp xếp danh sách kết quả theo tiêu chí phù hợp, nếu được cấu hình.

FR-USER-008

Xem danh sách

Hệ thống hiển thị danh sách cơ sở lưu trú phù hợp với yêu cầu tìm kiếm.

FR-USER-009

Xem chi tiết

Người dùng có thể xem thông tin, hình ảnh, tiện ích, chính sách và thông tin phòng của một cơ sở lưu trú.

FR-USER-010

Xem vị trí trên bản đồ

Hệ thống hiển thị vị trí cơ sở lưu trú trên bản đồ khi có dữ liệu vị trí phù hợp.

3.1.3. So sánh giá

Mã

Tên yêu cầu

Mô tả

FR-USER-011

Xem giá từ nhiều nguồn

Hệ thống hiển thị các mức giá mô phỏng của cùng một cơ sở lưu trú từ nhiều nguồn dữ liệu.

FR-USER-012

So sánh giá

Người dùng có thể xem và đối chiếu các mức giá được cung cấp cho cơ sở lưu trú đang quan tâm.

FR-USER-013

Xem thông tin nguồn giá

Hệ thống hiển thị tên nguồn dữ liệu và mức giá tương ứng để người dùng nhận biết dữ liệu so sánh.

3.1.4. Đặt phòng và thanh toán

Mã

Tên yêu cầu

Mô tả

FR-USER-014

Chọn phòng

Người dùng có thể chọn loại phòng và thông tin đặt phòng phù hợp.

FR-USER-015

Nhập thông tin đặt phòng

Hệ thống cho phép người dùng cung cấp các thông tin cần thiết để tạo yêu cầu đặt phòng.

FR-USER-016

Xác nhận đặt phòng

Hệ thống hiển thị thông tin đặt phòng để người dùng kiểm tra trước khi xác nhận.

FR-USER-017

Tạo đơn đặt phòng

Hệ thống ghi nhận đơn đặt phòng của người dùng đối với cơ sở lưu trú được hỗ trợ đặt trực tiếp trên ứng dụng.

FR-USER-018

Thanh toán mô phỏng

Hệ thống cung cấp quy trình thanh toán mô phỏng để minh họa nghiệp vụ thanh toán trong đồ án 1.

FR-USER-019

Xem lịch sử đặt phòng

Người dùng có thể xem danh sách các đơn đặt phòng đã tạo và thông tin liên quan.

FR-USER-020

Xem chi tiết đặt phòng

Người dùng có thể xem thông tin chi tiết của từng đơn đặt phòng.

3.1.5. Đánh giá và tương tác

Mã

Tên yêu cầu

Mô tả

FR-USER-021

Đánh giá cơ sở lưu trú

Người dùng có thể gửi đánh giá cho cơ sở lưu trú theo chức năng được cung cấp.

FR-USER-022

Bình luận

Người dùng có thể đăng bình luận hoặc nội dung phản hồi liên quan.

FR-USER-023

Xem đánh giá

Hệ thống hiển thị đánh giá và bình luận của người dùng.

FR-USER-024

Quản lý yêu thích

Người dùng có thể thêm hoặc xóa cơ sở lưu trú khỏi danh sách yêu thích.

3.1.6. Điểm thưởng và ưu đãi

Mã

Tên yêu cầu

Mô tả

FR-USER-025

Xem điểm thưởng

Người dùng có thể xem số điểm thưởng hiện có.

FR-USER-026

Xem ưu đãi

Hệ thống hiển thị các chương trình ưu đãi mà người dùng có thể tham khảo.

FR-USER-027

Đổi điểm

Người dùng có thể sử dụng điểm thưởng để đổi các ưu đãi được hệ thống hỗ trợ.

3.1.7. Gợi ý và ngôn ngữ

Mã

Tên yêu cầu

Mô tả

FR-USER-028

Nhận gợi ý

Hệ thống đề xuất cơ sở lưu trú dựa trên giá, số sao, lịch sử tìm kiếm và xem của người dùng.

FR-USER-029

Chuyển đổi ngôn ngữ

Người dùng có thể lựa chọn tiếng Việt hoặc tiếng Anh trong ứng dụng.

3.2.1. Quản lý cơ sở lưu trú

Mã

Tên yêu cầu

Mô tả

FR-PARTNER-001

Thêm cơ sở lưu trú

Đối tác có thể tạo thông tin cơ sở lưu trú mới trên hệ thống.

FR-PARTNER-002

Cập nhật cơ sở lưu trú

Đối tác có thể chỉnh sửa thông tin cơ sở lưu trú do mình quản lý.

FR-PARTNER-003

Xóa cơ sở lưu trú

Đối tác có thể gửi yêu cầu xóa hoặc thực hiện xóa theo quyền được cấp.

FR-PARTNER-004

Quản lý hình ảnh

Đối tác có thể thêm, thay đổi hoặc xóa hình ảnh cơ sở lưu trú.

FR-PARTNER-005

Quản lý tiện ích

Đối tác có thể cập nhật danh sách tiện ích của cơ sở lưu trú.

FR-PARTNER-006

Quản lý chính sách

Đối tác có thể cập nhật các chính sách liên quan đến lưu trú.

3.2.2. Quản lý phòng, giá và tình trạng phòng

Mã

Tên yêu cầu

Mô tả

FR-PARTNER-007

Thêm loại phòng

Đối tác có thể tạo loại phòng thuộc cơ sở lưu trú mình quản lý.

FR-PARTNER-008

Cập nhật loại phòng

Đối tác có thể chỉnh sửa thông tin loại phòng.

FR-PARTNER-009

Xóa loại phòng

Đối tác có thể xóa loại phòng theo quyền và điều kiện hệ thống.

FR-PARTNER-010

Cập nhật giá

Đối tác có thể cập nhật giá phòng được cung cấp trên hệ thống.

FR-PARTNER-011

Cập nhật tình trạng phòng

Đối tác có thể cập nhật tình trạng phòng hoặc khả năng cung cấp phòng.

3.2.3. Khuyến mãi và phản hồi

Mã

Tên yêu cầu

Mô tả

FR-PARTNER-012

Quản lý khuyến mãi

Đối tác có thể tạo, chỉnh sửa hoặc ngừng chương trình khuyến mãi của cơ sở lưu trú.

FR-PARTNER-013

Phản hồi đánh giá

Đối tác có thể phản hồi các đánh giá liên quan đến cơ sở lưu trú mình quản lý.

3.3.1. Quản lý tài khoản và dữ liệu hệ thống

Mã

Tên yêu cầu

Mô tả

FR-ADMIN-001

Quản lý người dùng

Admin có thể xem và quản lý tài khoản người dùng theo quyền được cấp.

FR-ADMIN-002

Quản lý đối tác

Admin có thể xem và quản lý tài khoản đối tác.

FR-ADMIN-003

Quản lý danh mục

Admin có thể quản lý danh mục và dữ liệu dùng chung của hệ thống.

3.3.2. Kiểm duyệt nội dung

Mã

Tên yêu cầu

Mô tả

FR-ADMIN-004

Kiểm duyệt cơ sở lưu trú

Admin có thể xem xét và kiểm duyệt thông tin cơ sở lưu trú được đăng tải.

FR-ADMIN-005

Kiểm duyệt đánh giá

Admin có thể xem xét và xử lý đánh giá, bình luận theo quy định hệ thống.

FR-ADMIN-006

Kiểm duyệt nội dung

Admin có thể kiểm duyệt nội dung được đăng tải trên hệ thống.

3.3.3. Thống kê và báo cáo

Mã

Tên yêu cầu

Mô tả

FR-ADMIN-007

Xem thống kê

Admin có thể xem các số liệu tổng quan về hoạt động hệ thống.

FR-ADMIN-008

Xem báo cáo

Admin có thể truy cập các báo cáo được hệ thống cung cấp.

3.3.4. Quản lý điểm thưởng và ưu đãi

Mã

Tên yêu cầu

Mô tả

FR-ADMIN-009

Quản lý điểm thưởng

Admin có thể quản lý cấu hình hoặc dữ liệu liên quan đến điểm thưởng.

FR-ADMIN-010

Quản lý ưu đãi

Admin có thể tạo, cập nhật hoặc ngừng các chương trình ưu đãi.

FR-ADMIN-011

Quản lý đổi điểm

Admin có thể quản lý các lựa chọn và điều kiện đổi điểm được hệ thống hỗ trợ.

3.4. Quy tắc xử lý chung (General Business Rules)

Các quy tắc dưới đây là những nguyên tắc cần được áp dụng khi triển khai các chức năng đã nêu. Những quy tắc nghiệp vụ chưa có trong tài liệu dự án được ghi ở mức nguyên tắc, chưa tự đặt ngưỡng hoặc điều kiện cụ thể.

Mã

Quy tắc

Mô tả

BR-001

Phân quyền

Người dùng chỉ được truy cập chức năng phù hợp với vai trò và quyền được cấp.

BR-002

Quyền sở hữu dữ liệu

Đối tác chỉ được quản lý cơ sở lưu trú và dữ liệu thuộc phạm vi mình phụ trách.

BR-003

Nguồn dữ liệu so sánh

Giá từ các nguồn bên ngoài trong đồ án 1 là dữ liệu mô phỏng, không phải dữ liệu API trực tiếp.

BR-004

Đặt phòng

Chỉ các cơ sở lưu trú được hỗ trợ đặt trực tiếp trên hệ thống mới có thể tạo đơn đặt phòng qua ứng dụng.

BR-005

Thanh toán

Thanh toán trong phạm vi đồ án 1 là mô phỏng, không được hiểu là giao dịch tiền thật.

BR-006

Kiểm duyệt

Nội dung và thông tin cần kiểm duyệt được xử lý bởi Admin theo chức năng quản trị.

BR-007

Ngôn ngữ

Hệ thống hỗ trợ tiếng Việt và tiếng Anh cho các nội dung giao diện đã được bản địa hóa.

4.1.1. Yêu cầu chung đối với giao diện

Ứng dụng phải cung cấp giao diện trực quan, dễ sử dụng và phù hợp với thiết bị Android. Giao diện cần được tổ chức theo từng vai trò và nhóm chức năng, đảm bảo người dùng có thể thực hiện các thao tác chính mà không cần đi qua quá nhiều bước không cần thiết.

Giao diện phải đáp ứng các yêu cầu sau:

Mã

Yêu cầu

UI-001

Giao diện phải tương thích với thiết bị Android thuộc phạm vi triển khai của đồ án.

UI-002

Các chức năng phải được tổ chức theo từng nhóm nghiệp vụ rõ ràng.

UI-003

Giao diện phải phân biệt các chức năng theo vai trò User, Partner và Admin.

UI-004

Các thao tác nhập liệu phải có nhãn, hướng dẫn hoặc placeholder phù hợp.

UI-005

Các trường bắt buộc phải được nhận diện rõ ràng.

UI-006

Khi dữ liệu nhập không hợp lệ, hệ thống phải hiển thị thông báo giúp người dùng xác định vấn đề.

UI-007

Khi thực hiện một thao tác có khả năng làm thay đổi dữ liệu, giao diện phải hiển thị kết quả thành công hoặc thất bại.

UI-008

Giao diện phải có trạng thái hiển thị khi đang tải dữ liệu.

UI-009

Khi không có dữ liệu, giao diện phải hiển thị trạng thái rỗng thay vì để màn hình trống không có thông tin.

UI-010

Khi xảy ra lỗi kết nối hoặc lỗi xử lý, giao diện phải hiển thị thông báo phù hợp.

UI-011

Giao diện phải hỗ trợ tiếng Việt và tiếng Anh theo yêu cầu của hệ thống.

UI-012

Các thông tin về giá, phòng, đặt phòng và trạng thái phải được trình bày rõ ràng để hạn chế nhầm lẫn.

4.1.2. Giao diện xác thực tài khoản

Hệ thống cần cung cấp nhóm giao diện phục vụ xác thực người dùng. Theo kế hoạch triển khai của dự án, nhóm chức năng này bao gồm đăng nhập, đăng ký, quên mật khẩu và ghi nhớ phiên đăng nhập.

a. Giao diện đăng ký

Giao diện đăng ký phải cho phép người dùng nhập thông tin cần thiết để tạo tài khoản.

Các thành phần giao diện tối thiểu:

Trường thông tin tài khoản.

Trường thông tin xác thực cần thiết.

Nút đăng ký.

Liên kết chuyển sang giao diện đăng nhập.

Thông báo lỗi khi thông tin nhập không hợp lệ.

Khi đăng ký thành công, hệ thống phải thông báo kết quả cho người dùng và thực hiện quy trình chuyển tiếp phù hợp theo thiết kế xác thực của hệ thống.

b. Giao diện đăng nhập

Giao diện đăng nhập phải cho phép người dùng nhập thông tin đăng nhập.

Các thành phần:

Trường thông tin đăng nhập.

Trường mật khẩu.

Chức năng ghi nhớ phiên đăng nhập.

Nút đăng nhập.

Chức năng chuyển sang đăng ký.

Chức năng quên mật khẩu.

Hệ thống phải xử lý ít nhất các trường hợp:

Thông tin đăng nhập không hợp lệ.

Tài khoản không tồn tại.

Thông tin bị bỏ trống.

Lỗi kết nối đến Backend.

c. Giao diện quên mật khẩu

Giao diện phải cho phép người dùng bắt đầu quy trình khôi phục tài khoản khi không nhớ thông tin xác thực.

Chi tiết phương thức gửi mã xác thực hoặc liên kết khôi phục hiện chưa được quy định trong tài liệu nguồn và cần được nhóm thống nhất trước khi triển khai.

4.1.3.1. Giao diện tìm kiếm

Giao diện tìm kiếm là giao diện chính phục vụ quá trình khám phá các cơ sở lưu trú.

Người dùng phải có khả năng:

Nhập địa điểm hoặc từ khóa tìm kiếm.

Thực hiện tìm kiếm.

Lọc kết quả.

Xem danh sách kết quả.

Chọn một cơ sở lưu trú để xem chi tiết.

Các tiêu chí lọc được hỗ trợ theo phạm vi dự án bao gồm:

Địa điểm.

Mức giá.

Số sao.

Điểm đánh giá.

Tiện ích.

Các tiêu chí tìm kiếm khác mà hệ thống triển khai.

Sau khi người dùng thực hiện tìm kiếm, hệ thống phải hiển thị danh sách kết quả tương ứng.

Nếu không có kết quả, hệ thống phải hiển thị trạng thái không tìm thấy dữ liệu và cho phép người dùng thay đổi điều kiện tìm kiếm.

4.1.3.2. Giao diện danh sách cơ sở lưu trú

Mỗi phần tử trong danh sách nên cung cấp tối thiểu các thông tin có liên quan trực tiếp đến quyết định lựa chọn của người dùng, chẳng hạn:

Tên cơ sở lưu trú.

Hình ảnh đại diện.

Vị trí hoặc địa chỉ.

Mức giá.

Số sao.

Điểm đánh giá.

Một số tiện ích nổi bật.

Thông tin liên quan đến khả năng đặt phòng.

Khi chọn một phần tử, hệ thống phải chuyển người dùng đến giao diện chi tiết của cơ sở lưu trú tương ứng.

4.1.5. Giao diện bản đồ

Hệ thống phải có giao diện hoặc thành phần giao diện cho phép hiển thị vị trí của cơ sở lưu trú trên bản đồ. Đây là một trong các kết quả mong đợi của dự án và nhóm có kế hoạch nghiên cứu, kiểm thử tính năng hiển thị vị trí trên bản đồ thông qua API.

Giao diện bản đồ phải:

Hiển thị vị trí cơ sở lưu trú khi dữ liệu tọa độ hợp lệ.

Có thể được truy cập từ giao diện chi tiết cơ sở lưu trú.

Cho phép người dùng nhận biết vị trí tương đối của cơ sở lưu trú.

Xử lý trường hợp dữ liệu vị trí không có hoặc không hợp lệ.

Hiển thị thông báo khi dịch vụ bản đồ không thể tải.

Nhà cung cấp bản đồ/API cụ thể chưa được xác định trong tài liệu nguồn, do đó không ghi cố định tên dịch vụ ở cấp SRS này.

4.1.6. Giao diện đặt phòng

Giao diện đặt phòng phải cho phép người dùng thực hiện quy trình từ lựa chọn phòng đến xác nhận đơn đặt phòng.

Quy trình giao diện tối thiểu:

Chọn cơ sở lưu trú → Chọn loại phòng → Nhập thông tin → Kiểm tra thông tin → Xác nhận → Thanh toán mô phỏng → Nhận kết quả

Giao diện phải hiển thị rõ:

Tên cơ sở lưu trú.

Loại phòng.

Giá phòng.

Thông tin ngày lưu trú.

Số lượng phòng.

Thông tin người đặt.

Tổng giá trị đơn.

Thông tin liên quan đến thanh toán mô phỏng.

Trước khi tạo đơn, hệ thống phải cho phép người dùng kiểm tra lại thông tin.

Sau khi xác nhận, giao diện phải hiển thị kết quả tạo đơn và trạng thái tương ứng.

4.1.8. Giao diện lịch sử và chi tiết đặt phòng

Người dùng phải có khả năng xem các đơn đặt phòng của mình.

Giao diện lịch sử phải hiển thị tối thiểu:

Mã đơn.

Cơ sở lưu trú.

Loại phòng.

Thời gian đặt/lưu trú nếu được lưu.

Tổng giá trị.

Trạng thái đơn.

Khi chọn một đơn, hệ thống phải hiển thị giao diện chi tiết gồm các thông tin liên quan đến đơn đó.

4.1.9. Giao diện đánh giá, bình luận và báo cáo

Người dùng phải có khả năng xem đánh giá và bình luận liên quan đến cơ sở lưu trú.

Đối với chức năng gửi đánh giá:

Hiển thị thành phần nhập điểm đánh giá nếu hệ thống sử dụng điểm số.

Cho phép nhập nội dung nhận xét.

Kiểm tra dữ liệu trước khi gửi.

Thông báo kết quả gửi.

Hiển thị trạng thái khi đánh giá đang chờ hoặc đã được xử lý nếu hệ thống áp dụng cơ chế kiểm duyệt.

Đối với báo cáo nội dung, hệ thống phải cung cấp cách để người dùng báo cáo nội dung theo phạm vi chức năng được triển khai.

4.2.1. Thiết bị Android

Thiết bị phải cung cấp môi trường đủ để chạy ứng dụng React Native/Expo.

Hệ thống phải sử dụng:

Màn hình cảm ứng để thao tác.

Bộ nhớ để lưu dữ liệu ứng dụng cục bộ cần thiết.

Kết nối mạng để giao tiếp với Backend và các dịch vụ cần thiết.

Khả năng hiển thị bản đồ khi chức năng bản đồ được sử dụng.

4.2.2. GPS và vị trí

Chức năng hiện tại yêu cầu hiển thị vị trí của cơ sở lưu trú trên bản đồ.

Tài liệu nguồn chưa xác định rõ rằng ứng dụng bắt buộc phải lấy vị trí hiện tại của người dùng. Vì vậy, trong phạm vi SRS này:

Hệ thống phải hỗ trợ dữ liệu vị trí của cơ sở lưu trú.

Việc truy cập GPS hiện tại của người dùng chỉ được xem là yêu cầu bắt buộc khi nhóm quyết định triển khai chức năng định vị người dùng.

Nếu sử dụng vị trí người dùng trong các phiên bản sau, ứng dụng phải yêu cầu quyền truy cập vị trí phù hợp.

4.3.3. Giao diện với Supabase PostgreSQL

Supabase được sử dụng làm nền tảng cơ sở dữ liệu PostgreSQL của hệ thống.

Các yêu cầu:

Backend phải có cơ chế kết nối đến cơ sở dữ liệu.

Thông tin kết nối không được hard-code trực tiếp trong mã nguồn công khai.

Các thao tác dữ liệu phải tuân thủ quyền truy cập tương ứng.

Hệ thống phải xử lý trường hợp database không thể truy cập.

Các thao tác cập nhật dữ liệu quan trọng phải đảm bảo dữ liệu không rơi vào trạng thái không nhất quán.

4.3.4. Giao diện với dữ liệu Multi-source

Kiến trúc Multi-source cho phép hệ thống mô hình hóa dữ liệu từ nhiều nguồn thông qua một giao diện chung.

Trong đồ án 1, các nguồn ngoài hệ thống được mô phỏng bằng Mock Data.

Do đó, hệ thống phải có khả năng biểu diễn một nguồn dữ liệu theo cấu trúc chung, ví dụ:

Thuộc tính

Ý nghĩa

Source ID

Định danh nguồn

Source Name

Tên nguồn

Accommodation

Cơ sở lưu trú tương ứng

Room Type

Loại phòng

Price

Mức giá

Availability

Tình trạng/khả năng cung cấp nếu có

Retrieved/Generated Time

Thời điểm dữ liệu được tạo/lấy nếu có

Cấu trúc thực tế cần được thống nhất trong phần thiết kế database/API.

4.4.5. Xử lý lỗi giao tiếp

Hệ thống phải xử lý tối thiểu các trường hợp:

Lỗi kết nối

Khi Frontend không thể kết nối Backend:

Hiển thị thông báo.

Không làm ứng dụng bị đóng bất thường.

Cho phép người dùng thử lại khi phù hợp.

Lỗi Backend

Nếu Backend trả về lỗi:

Frontend phải xử lý response lỗi.

Không hiển thị dữ liệu không hợp lệ.

Hiển thị thông báo phù hợp.

Lỗi dữ liệu

Nếu JSON không đúng cấu trúc mong đợi:

Frontend không được tiếp tục xử lý dữ liệu một cách không kiểm soát.

Phải xử lý trường hợp thiếu trường dữ liệu.

Có thể yêu cầu tải lại dữ liệu hoặc thông báo lỗi.

Lỗi Timeout

Nếu request vượt quá thời gian chờ:

Hiển thị trạng thái lỗi.

Cho phép thực hiện lại request khi phù hợp.

4.4.6. Tính nhất quán của dữ liệu truyền nhận

Frontend và Backend phải thống nhất:

Tên trường dữ liệu.

Kiểu dữ liệu.

Giá trị có thể null hay không.

Đơn vị của giá tiền.

Định dạng ngày/giờ.

Các giá trị trạng thái.

Quy tắc phân trang nếu có.

Quy tắc sắp xếp và lọc dữ liệu.

Đặc biệt đối với dữ liệu giá, hệ thống phải thống nhất cách lưu trữ và hiển thị để không xảy ra sai lệch khi so sánh giữa các nguồn.

4.4.7. Giao tiếp với người dùng trong điều kiện mạng không ổn định

Ứng dụng phải có khả năng xử lý trường hợp kết nối mạng yếu hoặc tạm thời mất kết nối.

Các chức năng không thể hoàn tất khi không có dữ liệu từ Server phải:

Thông báo rõ cho người dùng.

Không ghi nhận thao tác thành công khi Backend chưa xác nhận.

Không tạo nhiều đơn đặt phòng do người dùng nhấn lại nhiều lần trong thời gian chờ.

Hiển thị lại trạng thái phù hợp sau khi request hoàn thành.

Đặc biệt đối với đặt phòng và thanh toán mô phỏng, hệ thống phải tránh tạo nhiều bản ghi ngoài ý muốn do request được gửi lặp lại.

5.1.1. Hiệu năng ứng dụng

Ứng dụng phải cung cấp trải nghiệm sử dụng phù hợp trên thiết bị Android thuộc phạm vi hỗ trợ.

Các yêu cầu:

Mã

Yêu cầu

NFR-PERF-001

Ứng dụng phải phản hồi phù hợp với thao tác của người dùng và không được gây treo giao diện trong các thao tác thông thường.

NFR-PERF-002

Các màn hình phải có trạng thái loading khi cần lấy dữ liệu từ Backend.

NFR-PERF-003

Ứng dụng không được thực hiện các tác vụ xử lý nặng trên giao diện theo cách làm cản trở thao tác của người dùng.

NFR-PERF-004

Danh sách dữ liệu lớn cần có cơ chế hiển thị phù hợp để tránh làm giảm hiệu năng giao diện.

NFR-PERF-005

Việc chuyển đổi giữa các màn hình chính phải diễn ra ổn định và không gây hiện tượng ứng dụng đóng bất thường.

NFR-PERF-006

Chức năng tìm kiếm và lọc phải trả về kết quả trong thời gian phù hợp với khả năng xử lý của Backend và dữ liệu hiện có.

NFR-PERF-007

Chức năng so sánh giá phải xử lý được dữ liệu từ nhiều nguồn Mock Data mà không làm mất tính ổn định của ứng dụng.

NFR-PERF-008

Khi dữ liệu từ một nguồn không khả dụng, hệ thống phải hạn chế ảnh hưởng đến việc hiển thị dữ liệu từ các nguồn còn lại.

5.1.3. Hiệu năng cơ sở dữ liệu

Hệ thống phải hạn chế các truy vấn dư thừa hoặc truy vấn không có điều kiện cần thiết.

Các truy vấn thường xuyên sử dụng như:

Tìm kiếm cơ sở lưu trú.

Lọc theo giá.

Lọc theo số sao.

Truy vấn phòng.

Truy vấn đơn đặt phòng.

Truy vấn đánh giá.

Truy vấn dữ liệu so sánh.

cần được thiết kế phù hợp với cấu trúc cơ sở dữ liệu.

5.2.1. Tính dễ sử dụng

Mã

Yêu cầu

NFR-USE-001

Các chức năng chính phải dễ nhận biết và có thể truy cập từ các khu vực phù hợp của ứng dụng.

NFR-USE-002

Giao diện phải sử dụng cách đặt tên và thuật ngữ nhất quán.

NFR-USE-003

Các nút thao tác phải có nội dung hoặc biểu tượng đủ rõ để người dùng hiểu chức năng.

NFR-USE-004

Các biểu mẫu phải hướng dẫn người dùng nhập thông tin đúng định dạng.

NFR-USE-005

Thông báo lỗi phải dễ hiểu và chỉ ra vấn đề ở mức người dùng có thể xử lý.

NFR-USE-006

Các thao tác quan trọng như xác nhận đặt phòng phải có bước kiểm tra thông tin trước khi hoàn tất.

NFR-USE-007

Hệ thống phải có trạng thái rõ ràng cho loading, thành công, lỗi và không có dữ liệu.

NFR-USE-008

Thông tin giá, phòng, trạng thái đặt phòng và các thông tin quan trọng phải được trình bày rõ ràng.

5.3. Tính tin cậy và ổn định

Dự án đặt mục tiêu hệ thống hoạt động ổn định và có khả năng kiểm thử, triển khai và bảo trì.

Mã

Yêu cầu

NFR-REL-001

Ứng dụng không được tự đóng đối với các lỗi xử lý thông thường.

NFR-REL-002

Lỗi của một chức năng không được làm mất dữ liệu không liên quan đến chức năng đó.

NFR-REL-003

Khi Backend không khả dụng, ứng dụng phải xử lý lỗi một cách có kiểm soát.

NFR-REL-004

Khi Database xảy ra lỗi, Backend phải trả về trạng thái lỗi phù hợp thay vì ngừng hoạt động bất thường.

NFR-REL-005

Dữ liệu đặt phòng phải được lưu chính xác sau khi Backend xác nhận thao tác thành công.

NFR-REL-006

Hệ thống phải hạn chế việc tạo trùng đơn đặt phòng do người dùng gửi yêu cầu lặp lại.

NFR-REL-007

Các thao tác cập nhật dữ liệu phải được xử lý theo cách tránh tạo ra dữ liệu không nhất quán.

NFR-REL-008

Hệ thống phải có khả năng xử lý dữ liệu thiếu hoặc không hợp lệ mà không gây lỗi toàn bộ ứng dụng.

5.4. Bảo mật

SRS dự án hiện xác định ba vai trò Admin, Partner và User, do đó hệ thống phải bảo đảm quyền truy cập được phân tách theo vai trò.

5.4.1. Xác thực

Mã

Yêu cầu

NFR-SEC-001

Chỉ tài khoản hợp lệ mới được truy cập các chức năng yêu cầu đăng nhập.

NFR-SEC-002

Thông tin đăng nhập phải được truyền và xử lý theo cơ chế bảo vệ phù hợp.

NFR-SEC-003

Phiên đăng nhập phải được quản lý để tránh truy cập trái phép.

NFR-SEC-004

Khi người dùng đăng xuất, phiên hiện tại phải được xử lý theo thiết kế xác thực của hệ thống.

5.4.2. Phân quyền

Hệ thống phải phân quyền tối thiểu theo:

User → Partner → Admin

Mỗi request tới chức năng có kiểm soát quyền phải được Backend xác minh.

Ví dụ:

User không được thực hiện chức năng quản lý cơ sở lưu trú của Partner.

Partner không được thực hiện chức năng quản trị hệ thống dành cho Admin.

Partner chỉ được quản lý dữ liệu thuộc phạm vi mình được cấp quyền.

Admin có quyền quản trị theo phạm vi được định nghĩa.

5.4.3. Bảo vệ dữ liệu

Hệ thống phải:

Không lưu thông tin nhạy cảm theo cách không an toàn.

Không đưa thông tin cấu hình bảo mật vào mã nguồn công khai.

Không để thông tin kết nối Database hoặc khóa bí mật xuất hiện trực tiếp trong source code được chia sẻ.

Kiểm tra dữ liệu đầu vào trước khi xử lý.

Không tin tưởng dữ liệu do Client gửi lên mà không kiểm tra ở Backend.

5.5. Toàn vẹn dữ liệu

Do hệ thống xử lý các dữ liệu như User, Partner, cơ sở lưu trú, phòng, giá, đặt phòng, đánh giá và điểm thưởng, tính toàn vẹn dữ liệu là yêu cầu quan trọng.

Mã

Yêu cầu

NFR-DATA-001

Mỗi bản ghi phải có định danh phù hợp.

NFR-DATA-002

Quan hệ giữa các thực thể phải được kiểm soát theo thiết kế cơ sở dữ liệu.

NFR-DATA-003

Không được tạo bản ghi con tham chiếu đến dữ liệu cha không tồn tại.

NFR-DATA-004

Dữ liệu bắt buộc phải được kiểm tra trước khi lưu.

NFR-DATA-005

Giá trị dữ liệu phải phù hợp với kiểu dữ liệu và quy tắc nghiệp vụ tương ứng.

NFR-DATA-006

Thay đổi dữ liệu phải được xử lý nhất quán giữa Backend và Database.

NFR-DATA-007

Dữ liệu đặt phòng phải duy trì quan hệ chính xác với User, cơ sở lưu trú và phòng tương ứng.

NFR-DATA-008

Dữ liệu so sánh từ nhiều nguồn phải được phân biệt rõ nguồn dữ liệu.

5.9. Khả năng triển khai

Tài liệu dự án đặt mục tiêu hệ thống dễ triển khai và có kế hoạch triển khai ứng dụng trên nền tảng Android.

Hệ thống phải:

Có cấu hình môi trường rõ ràng.

Phân biệt cấu hình phát triển và triển khai.

Có quy trình cấu hình Backend.

Có quy trình kết nối Database.

Có thể tạo bản build Android từ source code theo quy trình thống nhất.

Có tài liệu hướng dẫn cần thiết để thành viên khác trong nhóm có thể thiết lập môi trường.

5.10. Khả năng kiểm thử

Khả năng kiểm thử là yêu cầu quan trọng vì dự án có nhiều sprint dành cho kiểm thử và sửa lỗi, đồng thời kế hoạch có đề cập kiểm thử Backend bằng Postman/Swagger.

Hệ thống phải được thiết kế sao cho có thể kiểm thử độc lập từng nhóm chức năng.

5.11. Hỗ trợ đa ngôn ngữ

Tài liệu xác định hệ thống hỗ trợ tiếng Việt và English.

Mã

Yêu cầu

NFR-LOC-001

Hệ thống phải hỗ trợ tiếng Việt.

NFR-LOC-002

Hệ thống phải hỗ trợ tiếng Anh.

NFR-LOC-003

Người dùng có thể chuyển đổi ngôn ngữ trong ứng dụng.

NFR-LOC-004

Thành phần giao diện cần được quản lý theo cơ chế hỗ trợ nhiều ngôn ngữ.

NFR-LOC-005

Việc thay đổi ngôn ngữ không được làm mất dữ liệu người dùng đang nhập nếu hệ thống không yêu cầu tải lại.

NFR-LOC-006

Nội dung giao diện phải sử dụng thuật ngữ nhất quán giữa hai ngôn ngữ.

5.12. Yêu cầu về khả năng phục hồi lỗi

Khi xảy ra lỗi, hệ thống phải đảm bảo:

Không đóng ứng dụng bất thường nếu lỗi có thể được xử lý.

Không ghi dữ liệu chưa hoàn tất.

Không hiển thị thao tác thất bại như thao tác thành công.

Cho phép người dùng thử lại các request phù hợp.

Không tạo bản ghi trùng khi request được gửi lại.

Không làm mất dữ liệu đã được xác nhận thành công trước khi xảy ra lỗi tiếp theo.

Đối với các thao tác có nhiều bước như đặt phòng, hệ thống phải xử lý rõ trạng thái của từng bước.

6.9. Review và Comment

Hệ thống cho phép User đánh giá và bình luận về cơ sở lưu trú.

Dữ liệu có thể gồm:

Review ID.

User ID.

Accommodation ID.

Điểm đánh giá.

Nội dung.

Thời gian tạo.

Trạng thái kiểm duyệt.

Đối với phản hồi của Partner, dữ liệu phải cho phép xác định Review nào đang được phản hồi và Partner nào thực hiện phản hồi.

Admin có quyền kiểm duyệt review/comment theo chức năng quản trị được xác định trong tài liệu gốc.

6.12. Loyalty Point

Hệ thống có chức năng tích điểm thưởng và sử dụng điểm để nhận ưu đãi hoặc giảm giá cho các lần đặt tiếp theo.

Dữ liệu cần hỗ trợ:

Tài khoản sở hữu điểm.

Số điểm hiện tại.

Điểm được cộng.

Điểm được sử dụng.

Nguồn phát sinh điểm.

Thời điểm phát sinh.

Nội dung giao dịch điểm nếu có.

Quy tắc tính điểm cụ thể chưa được tài liệu nguồn xác định nên sẽ được đặc tả riêng trong Business Rules/thiết kế nghiệp vụ.

6.17. Quy tắc toàn vẹn dữ liệu

Hệ thống phải đảm bảo:

## Use case

6.19. Yêu cầu truy vết yêu cầu

Mỗi yêu cầu chức năng chính phải có khả năng truy vết đến:

Requirement → Use Case → Thiết kế → API/Module → Test Case

Ví dụ:

Requirement

Use Case

Module

API

Test

FR-USER-005

Tìm kiếm lưu trú

Search

Search API

TC-SEARCH-001

FR-USER-012

So sánh giá

Price Comparison

Comparison API

TC-COMP-001

FR-USER-017

Tạo đơn đặt phòng

Booking

Booking API

TC-BOOK-001

FR-PARTNER-010

Cập nhật giá

Partner Room Management

Room/Price API

TC-PRICE-001

FR-ADMIN-001

Quản lý User

Admin User Management

Admin API

TC-ADMIN-001

Bảng trên là mẫu truy vết; mã Use Case, API và Test Case chính thức sẽ được nhóm điền khi các tài liệu tương ứng được xây dựng.

6.20.1. Use Case Diagram

Thể hiện ba actor:

User.

Partner.

Admin.

Và các chức năng tương ứng.

Vị trí đề xuất: Phần 3 hoặc đầu phần yêu cầu chức năng.

Use Case Diagram

Mô tả chức năng theo Actor

Use Case Specification

Đặc tả chi tiết từng Use Case

ERD

Thiết kế dữ liệu

System Architecture

Mô tả kiến trúc

API Specification

Mô tả Endpoint và JSON

UI/UX Design

Thiết kế giao diện

Sequence Diagram

Mô tả tương tác giữa các thành phần

Activity Diagram

Mô tả quy trình nghiệp vụ

Test Case

Kiểm thử yêu cầu

Requirements Traceability Matrix

Truy vết yêu cầu

6.25. Kết luận tài liệu SRS

SRS mô tả hệ thống ứng dụng di động hỗ trợ tìm kiếm, so sánh giá và đặt phòng lưu trú với ba nhóm quyền User, Partner và Admin.

Hệ thống được định hướng triển khai trên Android, sử dụng React Native/Expo và TypeScript cho Frontend, Java Spring Boot cho Backend, Supabase PostgreSQL cho cơ sở dữ liệu và RESTful API/JSON cho giao tiếp dữ liệu. Trong phạm vi đồ án 1, chức năng so sánh giá sử dụng Mock Data theo kiến trúc Multi-source; việc tích hợp nguồn dữ liệu/API thực là hướng phát triển trong tương lai.

Các yêu cầu trong SRS là cơ sở để nhóm tiếp tục thực hiện:

SRS → Use Case → ERD → UI/UX → Architecture → API → Implementation → Test

Tài liệu cần được cập nhật khi nhóm có thay đổi về phạm vi, chức năng, công nghệ hoặc quy tắc nghiệp vụ. Mỗi thay đổi quan trọng cần được truy vết đến yêu cầu liên quan để đảm bảo tính nhất quán giữa đặc tả, thiết kế, mã nguồn và kiểm thử.
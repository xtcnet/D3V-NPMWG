+++
title = "Giới thiệu D3V-Server: Gateway, Forgejo, Blog và cách bắt đầu"
date = 2026-03-19T14:20:00+07:00
draft = false
slug = "gioi-thieu-d3v-server"
summary = "Giới thiệu các tính năng chính của D3V-Server và hướng dẫn cài đặt từng phần: Gateway, Forgejo, Blog, cùng quy trình đăng bài lên blog."
tags = ["d3v-server", "gateway", "wireguard", "forgejo", "blog"]
categories = ["guides"]
+++

`D3V-Server` là một bộ công cụ triển khai gọn cho VPS nhỏ, được thiết kế để gom những nhu cầu phổ biến nhất của một hệ thống tự host vào cùng một nơi: reverse proxy, SSL, VPN, Git server, CI/CD và blog tĩnh. Mục tiêu của dự án không phải là chất thêm thật nhiều dịch vụ, mà là tạo ra một nền tảng đủ thực dụng để bạn dựng hạ tầng nhanh, quản lý dễ và mở rộng từng bước khi cần.

Nếu bạn muốn xem mã nguồn hoặc dùng script cài đặt chính thức, repo của dự án nằm tại:

- [D3V-Server](https://github.com/xtcnet/D3V-NPMWG)

## D3V-Server có những gì?

### Gateway

`Gateway` là lõi của hệ thống. Đây là nơi bạn quản lý các tác vụ công khai ra Internet:

- reverse proxy cho website và dịch vụ nội bộ
- SSL với Let's Encrypt
- proxy host, redirection host và stream
- giao diện quản trị web
- quản lý port stream tùy chỉnh
- chặn hoặc mở truy cập public vào cổng admin

### WireGuard

`WireGuard` được tích hợp để VPS có thể trở thành một điểm truy cập VPN nhẹ, nhanh và dễ quản lý. Các khả năng chính gồm:

- tạo và xóa client
- bật và tắt client
- tải file cấu hình `.conf`
- tạo QR code cho thiết bị di động
- theo dõi trạng thái kết nối
- đặt hạn sử dụng cho client
- đồng bộ cấu hình WireGuard tự động
- cô lập client khi cần

### Forgejo

`Forgejo` là lựa chọn Git server tự host đi kèm rất hợp lý cho hệ sinh thái này. Nó phù hợp khi bạn muốn tự giữ mã nguồn, issue, workflow và runner trên cùng một VPS hoặc trong cùng một cụm nhỏ.

Các vai trò chính của Forgejo trong hệ thống này là:

- lưu trữ source code riêng
- quản lý repository và quyền truy cập
- chạy CI/CD thông qua Forgejo Actions và Runner
- làm nơi quản trị nội dung blog bằng Git

### Blog

Phần `Blog` được thiết kế theo hướng nhẹ và an toàn: dùng `Hugo` để build site tĩnh, sau đó phục vụ nội dung bằng container web mỏng phía sau Gateway. Với cách này, blog không cần cơ sở dữ liệu riêng, không cần panel quản trị public, và rất phù hợp với VPS cấu hình thấp.

## Cài đặt từng phần như thế nào?

## 1. Cài D3V-Server

Bắt đầu bằng script cài đặt chính:

```bash
curl -sSL https://raw.githubusercontent.com/xtcnet/D3V-NPMWG/master/install.sh -o install.sh
chmod +x install.sh
sudo ./install.sh
```

Khi menu hiện ra, vào:

- `Gateway`
- `Install Gateway`

Sau khi cài xong, bạn sẽ có nền tảng chính để:

- chạy Gateway
- quản lý SSL và reverse proxy
- dùng WireGuard nếu bật trong hệ thống
- vận hành các phần mở rộng như Forgejo và Blog phía sau cùng một điểm quản trị

### Cấu hình hostname trên Gateway sau khi cài

Ngay sau khi cài Gateway, hãy mở trình duyệt và truy cập:

- `http://<IP-VPS>:81`

Đây là cổng quản trị ban đầu để bạn vào giao diện Gateway. Tại đây, bạn nên lần lượt thực hiện:

1. đăng nhập vào giao diện quản trị
2. tạo `Proxy Host` cho các dịch vụ bạn muốn public ra ngoài
3. trỏ domain hoặc subdomain về IP của VPS
4. bật `SSL` và xin chứng chỉ Let's Encrypt
5. kiểm tra truy cập bằng domain thay vì IP

Ví dụ cho Forgejo:

- domain public: `git.d3v.ac`
- scheme/forward host nội bộ: `forgejo`
- forward port: `3000`
- bật `Block Common Exploits`
- bật `Websockets Support` nếu cần
- tab SSL: bật `Request a new SSL Certificate`
- bật `Force SSL`
- bật `HTTP/2 Support`

Sau khi các hostname chính đã hoạt động ổn định, nên quay lại installer và đóng port admin `81` để giảm bề mặt tấn công công khai:

- `Gateway`
- `Toggle Admin Port 81`

Đây là một bước bảo mật nên làm sau khi đã cấu hình xong Gateway bằng domain và SSL.

Nếu cần bảo trì sau này, cùng menu Gateway cũng có các mục:

- `Update Gateway`
- `Reset Admin Password`
- `Manage Custom Stream Ports`
- `Toggle Admin Port 81`

## 2. Cài Forgejo

Từ menu chính của installer, vào:

- `Forgejo`
- `Install Forgejo`

Sau khi cài xong, bạn sẽ có một Git server tự host. Nếu muốn chạy workflow build và deploy từ chính hệ thống của mình, cài thêm runner:

- `Forgejo`
- `Install Runner`

Luồng dùng phổ biến là:

1. tạo repo trên Forgejo
2. push source code lên đó
3. dùng Actions để build và deploy
4. dùng cùng hệ thống này để quản lý repo blog

### Tạo hostname để truy cập Forgejo

Sau khi Forgejo chạy xong, bạn vẫn cần tạo hostname trên Gateway để truy cập bằng domain đẹp thay vì IP và port nội bộ.

Ví dụ cấu hình:

- domain: `git.d3v.ac`
- forward host: `forgejo`
- forward port: `3000`
- SSL: bật Let's Encrypt và `Force SSL`

Sau khi lưu cấu hình, bạn sẽ truy cập Forgejo qua:

- `https://git.d3v.ac`

## 3. Cài Blog

Từ menu chính của installer, vào:

- `Blog`
- `Install Blog`

Phần này sẽ dựng static blog host để phục vụ site Hugo. Sau khi cài xong, bạn cần thêm một proxy host trong Gateway hoặc Nginx Proxy Manager để domain blog trỏ vào dịch vụ blog nội bộ.

Ví dụ:

- domain public: `blog.d3v.ac`
- forward host nội bộ: `d3v-blog`
- port: `80`
- SSL: bật Let's Encrypt và `Force SSL`

Nếu bạn muốn deploy blog qua Forgejo Actions, hãy chạy thêm:

```bash
sudo ./install.sh blog-deploy-info
```

Lệnh này in ra các giá trị cần nạp vào repo blog trên Forgejo, gồm host, port, user, path và private key deploy.

## 4. Tạo repo Blog trên Forgejo

Sau khi đã có Forgejo và Blog host, bước tiếp theo là tạo repo blog để chứa source Hugo.

Trong Forgejo:

1. đăng nhập vào `https://git.d3v.ac`
2. bấm `New Repository`
3. đặt tên repo, ví dụ: `d3vblog`
4. push source blog vào repo này

Ví dụ remote:

```bash
git remote add origin https://src.d3v.ac/d3v/d3vblog.git
git push -u origin main
```

### Cấu hình secrets deploy cho repo blog

Trong repo blog trên Forgejo, thêm các secret sau cho workflow deploy:

- `BLOG_DEPLOY_HOST=blog.d3v.ac`
- `BLOG_DEPLOY_PORT=22`
- `BLOG_DEPLOY_USER=blogdeploy`
- `BLOG_DEPLOY_PATH=/opt/blog`
- `BLOG_DEPLOY_KEY=<private key do install.sh blog-deploy-info in ra>`
- `BLOG_DEPLOY_KNOWN_HOSTS=<tùy chọn>`

Các thông số trên là ví dụ rất gần với mô hình triển khai chuẩn của dự án.

## 5. Đăng bài lên Blog

Cách nhẹ và hợp với mô hình của dự án nhất là quản lý blog bằng Git trên Forgejo.

Repo blog hiện tại dùng `Hugo + LoveIt` và được tổ chức theo mô hình song ngữ. Mỗi bài viết nên có hai file:

- `content/posts/<slug>.vi.md`
- `content/posts/<slug>.en.md`

Có hai cách đăng bài:

### Cách 1: đăng bài từ giao diện Forgejo

Trong repo blog, mở `Actions` và chạy workflow `Create Blog Post`. Workflow này sẽ tạo sẵn cặp file bài viết tiếng Việt và tiếng Anh để bạn chỉnh sửa tiếp trên web.

Sau khi commit được tạo, workflow deploy sẽ build Hugo và chép thư mục `public/` lên server.

### Cách 2: viết bài trực tiếp trong repo

Bạn cũng có thể tạo file Markdown bằng tay trong repo blog, miễn là giữ đúng các quy tắc sau:

- dùng TOML front matter với `+++`
- lưu file UTF-8 không BOM
- giữ cùng một `slug` cho cả hai ngôn ngữ
- đặt `draft = false` khi sẵn sàng xuất bản

Ví dụ cấu trúc bài:

- `content/posts/gioi-thieu-d3v-server.vi.md`
- `content/posts/gioi-thieu-d3v-server.en.md`

## Vì sao cách triển khai này hợp với VPS nhỏ?

Điểm mạnh của `D3V-Server` không chỉ nằm ở việc gom nhiều dịch vụ vào một chỗ, mà còn ở cách chọn giải pháp đủ nhẹ cho máy nhỏ:

- Gateway gom reverse proxy và SSL về một nơi
- WireGuard nhẹ hơn nhiều VPN stack nặng nề khác
- Forgejo phù hợp cho Git server tự host quy mô nhỏ
- Hugo cho blog tĩnh nên gần như không tốn tài nguyên khi chạy

Nếu bạn cần một hạ tầng nhỏ nhưng muốn tự nắm quyền kiểm soát, `D3V-Server` là một cách bắt đầu gọn, rõ ràng và thực dụng.
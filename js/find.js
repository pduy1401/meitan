/* Tìm công cụ theo tên hoặc theo cách gọi thường ngày.
   build(nguồn) dựng danh sách từ chính các định nghĩa trong app.js, nên thêm công cụ ở đó là ở đây tự có. SYN chỉ thêm cách gọi khác, gắn theo khoá:
   'jowl' (thanh kéo), 'face/Mắt' (mục nhỏ), 'skin' (mục lớn, nút ở màn chính), 'Làm mờ/Trái tim' (kiểu có sẵn), '#undo' (nút). Khoá không còn thì bỏ qua.
   search(danh sách, chữ) không đụng tới trang nên thử được bằng node. open() chỉ hiện bảng; mở công cụ là việc của app.js. */
(function () {
'use strict';
const SYN = {
  // mặt
  auto:'làm đẹp nhanh, làm đẹp tự động, tự làm đẹp, một chạm, chỉnh nhanh, làm đẹp hết, xinh hơn, beauty, auto',
  face:'chỉnh mặt, nắn mặt, sửa mặt, khuôn mặt, gương mặt, thon mặt',
  natural:'thon mặt tự nhiên, thon gọn mặt, gọn mặt, ốm mặt, mặt nhỏ gọn, mặt thon', balance:'mặt lệch, mặt méo, mặt không đều, hai bên mặt đều nhau, đối xứng, cân mặt, lệch hàm',
  slim:'bóp má, má phính, má bánh bao, má hóp, gọn má, má nhỏ, má to, mặt béo, mặt tròn, mặt ốm, mặt gầy, bóp mặt, thon má, hóp má',
  jaw:'xương quai hàm, quai hàm, góc chéo xương quai hàm, xương hàm, hàm vuông, hàm bạnh, gọt hàm, hàm to, hàm nhỏ, góc cạnh, jawline', vface:'mặt v line, v face, vline, mặt trái xoan, mặt nhọn, mặt chữ v', vline:'cằm nhọn, cằm chữ v, cằm thon, vline',
  dchin:'xoá nọng, cằm đôi, hai cằm, nọng, cằm chẻ đôi mỡ, cổ nọng, hết nọng, mỡ cằm, ngấn cằm', jowl:'mỡ hàm, mỡ dưới cằm, má chảy xệ, chảy xệ, da chùng, mặt xệ, nâng cơ mặt, căng da mặt, viền hàm rõ, mỡ quai hàm',
  chinLen:'cằm dài, cằm ngắn, kéo dài cằm, độn cằm, thu ngắn cằm, cằm lẹm', chinSharp:'cằm nhọn, cằm tròn, cằm tù, cằm vuông, đầu cằm nhọn', cheek:'gò má cao, lưỡng quyền, hạ gò má, xương má, gò má to', temple:'thái dương hóp, độn thái dương, lấp thái dương, đầy thái dương',
  forehead:'trán cao, trán thấp, trán dồ, trán hói, trán ngắn, hạ trán, đường chân tóc, trán rộng', faceSize:'mặt nhỏ, mặt to, thu nhỏ mặt, mặt nhỏ lại, phóng to mặt, small face', headSize:'đầu nhỏ, đầu to, thu nhỏ đầu, cho cái đầu bé lại, đầu bé, nguyên cái đầu, cả đầu, small head',
  'face/Mắt':'chỉnh mắt, sửa mắt, đôi mắt', eyeSize:'mắt to, mắt nhỏ, phóng to mắt, to mắt, mở to mắt, mắt nhắm, mắt bé, big eyes', eyeHeight:'mắt tròn, mắt híp, mở mắt, mắt cao, mắt ti hí', eyeWidth:'mắt dài, kéo dài mắt, mắt rộng, mắt ngang', eyeDist:'hai mắt xa nhau, hai mắt gần nhau, mắt xa, mắt gần',
  eyeTilt:'mắt xếch, đuôi mắt cụp, mắt cáo, mắt mèo, đuôi mắt xếch, mắt cụp', eyeInner:'mở góc mắt, mở khoé mắt, góc trong mắt, đầu mắt', iris:'tròng mắt, lòng đen, con ngươi to, đồng tử, tròng đen', eyeBright:'mắt sáng, mắt long lanh, mắt có hồn, làm sáng mắt, mắt trong',
  'face/Mũi':'chỉnh mũi, sửa mũi, mũi', noseLift:'mũi cao, nâng mũi cao, mũi tẹt, mũi thấp, sửa mũi, làm mũi cao', noseSize:'mũi nhỏ, mũi to, thu nhỏ mũi, thu gọn mũi', noseLen:'mũi dài, mũi ngắn, mũi hếch', noseWing:'cánh mũi, mũi bè, thu cánh mũi, lỗ mũi, mũi rộng, cánh mũi to', noseRoot:'gốc mũi, sơn căn, đầu sống mũi', noseBridge:'sống mũi thẳng, thon sống mũi, sống mũi nhỏ, sống mũi gọn', noseTip:'mũi nhọn, chóp mũi, mũi cà chua, đầu mũi to, đầu mũi nhỏ',
  'face/Môi':'chỉnh môi, sửa môi, miệng, chỉnh miệng', mouthSize:'môi dày, môi mỏng, miệng nhỏ, miệng to, môi to, môi nhỏ, môi tều', mouthWidth:'miệng rộng, môi rộng, miệng hẹp', mouthTilt:'miệng lệch, môi lệch, miệng méo, méo miệng', lipUpper:'môi trên dày, môi trên mỏng', lipLower:'môi dưới dày, môi dưới mỏng', lipBow:'môi trái tim, viền môi, môi chữ m', lipRoll:'môi căng mọng, bơm môi, môi mọng, môi đầy, môi tều',
  smile:'cười, khoé miệng, nhếch miệng, mặt buồn, làm cho cười, mỉm cười, cong khoé miệng, smile', teeth:'răng trắng, làm trắng răng, tẩy trắng răng, răng vàng, răng ố', teethTone:'màu răng, răng vàng, răng xanh',
  'face/Mày':'lông mày, chân mày, chỉnh lông mày, sửa mày', brow:'lông mày cao, lông mày thấp, nâng chân mày, vị trí lông mày', browDist:'hai lông mày xa nhau, lông mày gần', browTilt:'lông mày ngang, lông mày xếch, đuôi lông mày, lông mày cong',
  // da
  skin:'làn da, chỉnh da, da đẹp, skin', smooth:'làm mịn da, da mịn, láng da, mướt da, da láng mịn, xoá lỗ chân lông, mờ lỗ chân lông, mài da, da sần, da xấu, da đẹp, smooth', texture:'giữ lỗ chân lông, da thật, da tự nhiên, vân da, bớt giả', wrinkle:'xoá nếp nhăn, nếp nhăn, hết nhăn, trẻ hoá, trẻ ra, rãnh cười, vết chân chim, làm trẻ, da già, nhăn trán, chống già',
  dark:'thâm mắt, bọng mắt, mắt thâm, bọng mỡ mắt, mắt gấu trúc, thâm quầng, thiếu ngủ', shine:'da dầu, da bóng, bóng nhờn, khử bóng, mặt bóng, mặt đổ dầu, căng bóng, da nhờn', 'skin/Nhăn':'xoá ngấn cằm, xoá đường nọng, xoá hẳn nếp, quét nếp nhăn, cọ xoá nhăn, chấm nếp nhăn, nếp nhăn cổ, nhăn trán', 'skin/Màu da':'đổi màu da, tông da, sáng da, da đen, da ngăm',
  white:'da trắng, làm trắng da, trắng da mặt, dưỡng trắng, sáng da, bật tông, da đen, da sáng, trắng ra, trắng hồng, da ngăm', pink:'da hồng hào, da hồng, trắng hồng, da xanh xao, hồng da', warm:'da vàng, da ấm, da lạnh, tông da, da rám nắng', sat:'da đậm, da nhạt, da ngăm, độ đậm da', even:'đều màu da, da không đều màu, da loang, nám, da xỉn, da cháy nắng',
  'skin/Mụn':'xoá mụn, mụn, trị mụn, tàn nhang, nốt ruồi, xoá nốt ruồi, vết thâm, sẹo, xoá sẹo, vết thâm mụn, tì vết, nám, mụn đầu đen, đốm nâu, acne',
  // trang điểm
  makeup:'son phấn, make up, mỹ phẩm, trang điểm mặt, tô điểm',
  'makeup/Trọn bộ':'trang điểm nhanh, trang điểm trọn bộ, trang điểm một chạm, trang điểm sẵn, kiểu trang điểm, mẫu trang điểm, make up nhanh, makeup, layout trang điểm', mkAmt:'độ đậm trang điểm, trang điểm đậm, trang điểm nhạt', 'Trọn bộ/Tự nhiên':'trang điểm nhẹ, trang điểm tự nhiên', 'Trọn bộ/Hàn trong trẻo':'trang điểm hàn quốc, kiểu hàn', 'Trọn bộ/Nhật má đào':'trang điểm nhật, má đào', 'Trọn bộ/Trung Hoa đỏ':'trang điểm trung quốc, kiểu trung, douyin, môi đỏ', 'Trọn bộ/Tây nâu':'trang điểm tây, kiểu tây, âu mỹ', 'Trọn bộ/Dự tiệc':'trang điểm đi tiệc, trang điểm cô dâu, trang điểm đậm, đám cưới', 'Trọn bộ/Nude':'trang điểm nude, tông nude',
  'makeup/Kẻ mày':'kẻ mày, kẻ lông mày, kẻ chân mày, tô mày, tô lông mày, vẽ mày, vẽ lông mày, tán mày, chì mày, bột mày, màu lông mày, mày nhạt, lông mày thưa, phun mày, eyebrow', browFill:'mày đậm, mày nhạt, lông mày đậm', browW:'mày dày, mày mỏng, lông mày dày, lông mày mỏng, mày rậm',
  'makeup/Kính áp tròng':'lens, đeo lens, len mắt, kính giãn tròng, đổi màu mắt, màu mắt, mắt nâu, mắt xanh, mắt xám, tròng mắt màu, contact lens', lens:'đeo lens, màu mắt đậm',
  'makeup/Phấn mắt':'phấn mắt, màu mắt trang điểm, đánh mắt, tô mắt, đánh phấn mắt, tán phấn mắt, bảng phấn mắt, nhũ mắt, mắt khói, trang điểm mắt, kẻ bầu mắt, bầu mắt, eyeshadow, eye shadow', shade:'phấn mắt đậm, phấn mắt nhạt, đánh mắt đậm', glit:'nhũ mắt, kim tuyến mắt, mắt lấp lánh, phấn nhũ, nhũ bầu mắt, lấp lánh',
  'makeup/Bọng mắt cười':'bọng mắt, bọng mắt cười, mắt cười, bọng cười, mí dưới cười, tạo bọng mắt, aegyo sal, aegyosal, mắt hàn quốc, ngoạ tàm, nằm tằm', aegyo:'bọng mắt rõ, mắt cười rõ',
  'makeup/Son môi':'tô son, đánh son, màu son, son đỏ, đổi màu môi, son, lipstick', lipTint:'son đậm, son nhạt, độ đậm son', lipGloss:'son bóng, môi bóng, son lì', 'makeup/Má hồng':'đánh má hồng, phấn má, má đỏ, blush', blush:'má hồng đậm, má hồng nhạt',
  'makeup/Tạo khối':'đánh khối, tạo khối mặt, contour, highlight, bắt sáng', cCheek:'đánh khối má', cJaw:'đánh khối hàm, đánh khối quai hàm', cFore:'đánh khối trán', cNose:'đánh khối mũi, tạo khối sống mũi', hCheek:'highlight má', hNose:'highlight mũi', hFore:'highlight trán, highlight cằm',
  'makeup/Mắt hai mí':'cắt mí, hai mí, mắt 2 mí, mí mắt, một mí, mắt một mí, bấm mí', lid:'hai mí rõ, mí rõ', lidHeight:'mí to, mí rộng, mí nhỏ', 'makeup/Lông mi':'nối mi, mi giả, gắn mi, chuốt mi, mi dài, mascara, làm dài mi', lash:'mi dài', lashDense:'mi dày', lashCurl:'mi cong, uốn mi, bấm mi', lashLow:'lông mi dưới', liner:'eyeliner, kẻ viền mắt, kẻ mí',
  hair:'nhuộm tóc, đổi màu tóc, tóc nâu, tóc vàng, màu nhuộm, hair', 'hair/Màu tóc':'nhuộm tóc, đổi màu tóc', hairShine:'tóc bóng, tóc mượt, tóc óng', hairLight:'tóc sáng, tóc tối, tóc đen hơn',
  // dáng
  body:'nắn dáng, chỉnh người, vóc dáng, thân hình, dáng đẹp, body, cơ thể', weight:'giảm cân, gầy đi, ốm đi, thon người, béo lên, mập, người gầy, người thon, giảm béo, mảnh mai, người ốm lại, tăng cân, slim', waist:'bóp eo, eo thon, vòng eo, eo nhỏ, vòng hai, thắt eo, eo con kiến, siết eo', belly:'bụng mỡ, bụng to, giảm bụng, xoá mỡ bụng, bụng phẳng, bụng bầu, bụng nhỏ, hóp bụng, mỡ bụng', bust:'vòng một, nâng ngực, ngực to, ngực nhỏ, ngực đầy', hip:'mông, vòng ba, mông to, nâng mông, hông rộng, hông nhỏ, mông cong',
  arm:'tay nhỏ bớt, bắp tay, cánh tay, tay to, tay thon, bắp tay to, bóp tay, mỡ tay', handSize:'bàn tay nhỏ, bàn tay to, tay nhỏ bớt, ngón tay, tay thô, thu nhỏ bàn tay', thigh:'đùi nhỏ, đùi to, bóp đùi, chân thon, chân nhỏ, thon đùi', calf:'bắp chuối, bắp chân to, bắp chân nhỏ, chân thon, bóp chân, cẳng chân, chân nhỏ',
  'body/Chiều cao':'cao lên, tăng chiều cao, người cao', height:'cao lên, kéo cao người, tăng chiều cao, người cao, người lùn, thấp xuống, kéo dài người, cho cao hơn', legLen:'kéo chân, chân dài ra, kéo dài chân, chân ngắn, cặp chân dài', 'body/Vai và cổ':'chỉnh vai, chỉnh cổ',
  shoulderSq:'vai xuôi, vai ngang, nâng vai, vai móc áo', shoulderW:'vai rộng, vai hẹp, vai nhỏ, vai to, thu vai', shoulderLv:'vai lệch, lệch vai, vai đều, vai không đều', neck:'cổ cao, cổ dài, cổ ngắn, cổ thon, kéo cổ, cổ thiên nga',
  brush:'nắn bóp bằng tay, bóp méo, đẩy, kéo, bóp tự do, tự nắn, chỉnh tay, liquify, hoá lỏng', 'brush/Phồng':'phóng to một chỗ, làm phồng, phồng tóc', 'brush/Thu nhỏ':'bóp nhỏ một chỗ, thu nhỏ một chỗ', 'brush/Đẩy':'đẩy vào, đẩy mỡ', 'brush/Trả lại':'xoá nét nắn',
  // màu, ánh sáng
  preset:'filter, lọc màu, màu phim, chỉnh màu đẹp, màu ảnh, bộ màu, preset', 'preset/Hợp ảnh này':'gợi ý bộ lọc, bộ lọc hợp ảnh, chọn bộ lọc giúp', 'preset/Công thức của tôi':'lưu công thức, công thức màu, lưu bộ màu, sao chép chỉnh sửa, lưu kiểu chỉnh', 'preset/Yêu thích':'bộ lọc yêu thích, bộ lọc đã lưu', 'preset/Gần đây':'bộ lọc vừa dùng', 'preset/Fujifilm':'fuji, máy ảnh fuji, màu fuji', 'preset/Hàn Quốc':'màu hàn, kiểu hàn', 'preset/Nhật Bản':'màu nhật, kiểu nhật', 'preset/Phim':'film, kodak, ảnh phim, máy phim', 'preset/Đồ ăn':'món ăn, chụp đồ ăn, thức ăn',
  'preset/Lấy màu ảnh mẫu':'lấy màu, copy màu, màu giống ảnh khác, giống màu ảnh khác, sao chép màu, chép màu, bắt chước màu, chỉnh màu giống ảnh mẫu, màu theo ảnh, ảnh mẫu, lấy bộ lọc từ ảnh, lấy filter từ ảnh khác, đồng bộ màu',
  'preset/Áp cho nhiều ảnh':'chỉnh hàng loạt, nhiều ảnh cùng lúc, chỉnh nhiều ảnh', 'preset/Lưu toàn bộ':'lưu hết chỉnh sửa, sao chép chỉnh sửa, áp sang ảnh khác, copy chỉnh sửa, lưu cả mặt', '#galMenu':'ảnh đã chỉnh, ảnh cũ, lịch sử, chỉnh tiếp, mở lại ảnh, xoá ảnh cũ', 'preset/Sao lưu, chuyển máy':'sao lưu, khôi phục, backup, icloud, chuyển sang máy khác, chuyển công thức, chuyển điện thoại, gửi công thức, tài khoản', 'preset/Lưu bản này':'lưu công thức',
  'sharpen/Chỉnh thêm':'chỉnh độ nét', 'body/Vóc dáng':'thon gọn người, chỉnh dáng người', 'color/Ánh sáng':'chỉnh sáng tối', 'color/Màu sắc':'chỉnh màu ảnh', 'bg/Màu nền':'chỉnh màu nền', bgSize:'vùng nét to nhỏ',
  color:'chỉnh màu, chỉnh sáng, chỉnh ảnh, thông số', bright:'sáng ảnh, làm sáng, ảnh tối, tăng sáng, sáng lên, ảnh bị tối, phơi sáng, tối ảnh, độ phơi sáng, brightness, exposure', contrast:'độ tương phản, contrast, ảnh nhạt, đậm nhạt', high:'vùng sáng cháy, cháy sáng, chói, highlights, giảm chói', shadow:'vùng tối, bóng tối, mở vùng tối, ngược sáng, mặt bị tối, shadows', fade:'phai, ảnh cũ, màu nhạt, bạc màu, fade',
  temp:'ấm lạnh, ảnh vàng, ảnh ấm, ảnh lạnh, cân bằng trắng, ám vàng, bớt vàng, ảnh bị vàng, ngả xanh, nhiệt độ màu', tint:'ám xanh, ám hồng, ám tím, ngả hồng, khử ám màu', satur:'màu đậm, đen trắng, ảnh đen trắng, trắng đen, rực rỡ, màu rực, độ đậm màu, saturation', vib:'màu tươi, tươi tắn, màu tươi hơn, vibrance', hue:'đổi màu, xoay màu, hue', 'color/Từng màu':'chỉnh riêng một màu, đổi màu áo, màu lá cây, hsl, chỉnh màu xanh, chỉnh màu đỏ, từng màu riêng', 'color/Đường cong':'curve, curves, đường cong màu',
  sharp:'nét, sắc nét, độ sắc nét, làm nét, sharpen', clarity:'trong trẻo, ảnh trong, ảnh đục, rõ chi tiết, clarity, khử sương mù', vignette:'tối viền, bốn góc tối, viền đen, tối bốn góc, vignette', grain:'hạt phim, noise phim, nhiễu hạt, grain, hạt',
  // khung cảnh
  bg:'nền, hậu cảnh, phông nền, background, phía sau', 'bg/Làm mờ':'xoá phông, làm mờ hậu cảnh, mờ nền, mờ hậu cảnh, làm mờ phía sau, làm mờ phông, chụp chân dung, blur', bgBlur:'làm mờ hậu cảnh, xoá phông, mờ nền, độ mờ nền, mờ phông, làm mờ nền, blur', bgHl:'bokeh sáng, loé đèn',
  'bg/Đổi nền':'thay nền, thay phông, đổi phông nền, ghép nền, xoá nền, tách nền, nền trắng, nền xanh, đổi hậu cảnh, thay hậu cảnh, đổi background, cắt nền', 'Đổi nền/Ảnh của bạn':'ảnh nền riêng, chọn ảnh nền, ghép vào ảnh khác', bgEdge:'viền người, viền mềm, viền tóc', 'bg/Đèn bokeh':'đốm sáng, bóng đèn mờ, bokeh, đốm đèn', bgLight:'nhiều đốm sáng', 'bg/Ánh sáng':'hiệu ứng ánh sáng, chiếu sáng, đánh sáng, tia nắng, ánh nắng', scAmt:'độ mạnh ánh sáng', scFace:'ánh sáng lên mặt', 'Ánh sáng/Nắng xiên':'nắng, tia nắng',
  bgBright:'nền sáng, nền tối, làm tối nền', bgSat:'nền đen trắng, màu nền đậm', bgTemp:'nền ấm, nền lạnh', bgDim:'tối xung quanh, làm tối xung quanh', 'bg/Vùng nét':'chọn chỗ nét, chỗ giữ nét, lấy nét, tiêu điểm',
  flash:'flash, bật flash, đèn, chụp flash, đèn nháy, ánh đèn', flashBg:'flash tối nền', flashShadow:'bóng đổ flash, bóng người', flashTone:'màu flash, đèn ấm, đèn lạnh',
  // sửa ảnh
  erase:'xoá người, xoá người đi đường, xoá người phía sau, tự tìm người, xoá khách du lịch, chạm để xoá, tự khoanh vật, xoá vật thể, xoá chữ, xoá người thừa, tẩy, cục tẩy, xoá đồ vật, xoá logo, bỏ người phía sau, xoá dây điện, eraser, magic', 'erase/Khắc phục':'đóng dấu, chép da, clone, chép chỗ này sang chỗ kia, che khuyết điểm, sửa chỗ hỏng, healing',
  sharpen:'làm nét, rõ nét, ảnh mờ, ảnh nhoè, làm rõ ảnh, hd, 4k, nâng chất lượng, tăng độ phân giải, ảnh vỡ, ảnh bể, ảnh rung, nét hơn, upscale', 'sharpen/Làm nét ảnh':'làm nét, ảnh mờ, làm rõ ảnh, rõ mặt', deblur:'làm nét, khử nhoè, ảnh nhoè, chống rung', denoise:'khử nhiễu, giảm nhiễu, ảnh nhiễu, ảnh sạn, ảnh hạt, noise, khử noise', 'sharpen/Cỡ ảnh lưu':'độ phân giải, lưu 4k, lưu full hd, kích thước ảnh, cỡ ảnh',
  crop:'cắt ảnh, xoay ảnh, lật ảnh, tỉ lệ ảnh, ảnh nghiêng, ảnh vuông, ảnh bị nghiêng, lật gương, chỉnh thẳng, cắt bớt, crop, xén, ảnh ngược, ảnh nằm ngang, ảnh đứng', idphoto:'ghép áo, mặc áo, áo vest, áo sơ mi, thay áo, phông nền, kiểm tra ảnh thẻ, ảnh chuẩn, mất tai, cân vai, ảnh chứng minh thư, ảnh căn cước, ảnh hộ chiếu, ảnh visa, ảnh hồ sơ, ảnh thẻ, chụp thẻ, passport', 'idphoto/Cỡ ảnh':'cỡ ảnh thẻ, ảnh 3x4, ảnh 4x6', 'idphoto/Nền ảnh':'nền ảnh thẻ, nền trắng ảnh thẻ, nền xanh ảnh thẻ, phông ảnh thẻ', 'idphoto/Tờ in':'in ảnh thẻ, in ảnh, tờ in ảnh thẻ',
  text:'viết chữ, chèn chữ, thêm chữ, ghi chữ, ghi ngày, chữ lên ảnh, ngày tháng, chữ ký, text', sticker:'sticker, icon, hình dán, biểu tượng, emoji, dán hình, trái tim, nhãn', pen:'bút vẽ, vẽ lên ảnh, tô màu, viết tay, bút, cọ vẽ', hide:'che mặt, làm mờ mặt, mosaic, che biển số, che thông tin, ô vuông mờ, làm mờ chữ, che chữ, làm mờ một chỗ', frame:'khung ảnh, viền ảnh, khung viền, viền trắng, thêm viền, polaroid',
  collage:'ghép nhiều ảnh, ghép hình, ghép 2 ảnh, ghép khung, ảnh ghép, nối ảnh, collage, ghép lưới',
  // nút
  '#undo':'quay lại, lùi lại, bỏ bước vừa rồi, làm lại từ trước, undo, lỡ tay', '#redo':'làm lại bước, tiến tới, redo', '#reset':'xoá hết chỉnh sửa, bỏ hết, làm lại từ đầu, trở về ban đầu, reset', '#open':'mở ảnh khác, chọn ảnh khác, thêm ảnh, đổi ảnh, ảnh mới, thư viện', '#cmp':'trước và sau, so trước sau, so sánh, before after', '#eye':'ảnh ban đầu, ảnh gốc, xem trước khi chỉnh', '#save':'lưu, tải ảnh, tải về, xuất ảnh, lưu về máy, chia sẻ, gửi ảnh, đăng ảnh, download, save', '#jpg':'lưu jpg, lưu nhẹ, jpeg, chia sẻ ảnh', '#png':'lưu png, lưu nét nhất, không giảm chất lượng',
};
/* các nút nằm thẳng trong bảng, không có trong định nghĩa: [mục lớn, nhóm, chữ trên nút] */
const MORE = [['brush', '', 'Đẩy'], ['brush', '', 'Phồng'], ['brush', '', 'Thu nhỏ'], ['brush', '', 'Trả lại'], ['preset', 'Tất cả', 'Lấy màu ảnh mẫu'], ['preset', 'Công thức của tôi', 'Lưu bản này'], ['preset', 'Công thức của tôi', 'Lưu toàn bộ'], ['preset', 'Công thức của tôi', 'Áp cho nhiều ảnh'], ['preset', 'Công thức của tôi', 'Sao lưu, chuyển máy']];
/* ô trống thì gợi ý các mục này */
const TOP = ['auto', 'makeup/Trọn bộ', 'face/jowl', 'face/dchin', 'face/natural', 'face/headSize', 'skin/smooth', 'skin/Mụn', 'body/waist', 'bg/Làm mờ', 'erase', 'sharpen', 'flash'];

/* ---------- chữ ---------- */
const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
/* một từ: n không dấu, b còn mũ và móc (â ê ô ă ơ ư đ), t là dấu thanh. Để riêng dấu thanh nên hoà hay hòa đều như nhau */
const memo = new Map();
function word(w) { let o = memo.get(w); if (!o) { const d = w.toLowerCase().normalize('NFD'), b = d.replace(/[\u0300\u0301\u0303\u0309\u0323]/g, ''); o = { n:norm(w), b, t:(/[\u0300\u0301\u0303\u0309\u0323]/.exec(d) || [''])[0], q:/[\u0302\u0306\u031bđ]/.test(b) }; if (memo.size > 6000) memo.clear(); memo.set(w, o); } return o; }
const words = t => String(t).normalize('NFC').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(word).filter(w => w.n);
/* gõ có dấu mà khác dấu thì hạ điểm chứ không bỏ: nhiều người gõ sai dấu */
const agree = (q, w) => !(q.t && q.t !== w.t) && !(q.q && !w.b.startsWith(q.b));
/* số lỗi gõ giữa hai từ (thừa, thiếu, sai, đảo hai chữ cạnh nhau); quá max thì thôi */
function slips(a, b, max) {
  if (Math.abs(a.length-b.length) > max) return 9; let p2, p = [...Array(b.length+1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j]+1, c[j-1]+1, p[j-1]+(a[i-1] !== b[j-1])); if (i > 1 && j > 1 && a[i-1] === b[j-2] && a[i-2] === b[j-1]) c[j] = Math.min(c[j], p2[j-2]+1); } if (Math.min(...c) > max) return 9; p2 = p; p = c; }
  return p[b.length];
}
/* chữ Telex chưa bỏ dấu: mawts, cawmf, ddau */
const telex = n => n.replace(/w/g, '').replace(/([aeod])\1/g, '$1').replace(/([aeiouy][a-z]*?)[sfrxj]([a-z]{0,2})$/, '$1$2');

/* ---------- danh sách ---------- */
/* o: { tabs, home, icon, kinds, hairs, backs, ids, sizes, groups, presets, btns } lấy từ app.js; phần nào thiếu thì bỏ qua */
function build(o) {
  const L = [], seen = new Set(), dot = o.icon.autoAmt || '';
  const add = (id, keys, name, path, icon, kind, act) => { if (!name || seen.has(id)) return; seen.add(id); path = path.filter((p, i) => p && p !== path[i-1]);
    const syn = keys.map(k => SYN[k]).filter(Boolean).join(',').split(',').map(words).filter(p => p.length), P = words(name), rest = words(path.slice(0, -1).join(' ')); L.push({ id, name, path:path.join(' > '), icon:icon || dot, kind, act, docs:[P, ...syn], rest, all:syn.flat() }); };
  for (const T of o.home) {
    const one = T.subs && T.subs[0][0] === T.name; // mục nhỏ đầu tiên trùng tên mục lớn thì gộp làm một
    add(T.id, [T.id], T.name, [T.name], T.icon, 'tab', T.go ? { go:T.go } : { tab:T.id, ...(one ? { sub:0 } : {}) });
    (T.subs || []).forEach(([sn, items], si) => {
      const to = { tab:T.id, sub:si }, at = (n, look, keys = []) => add(`${T.id}/${sn}/${n}`, [`${sn}/${n}`, ...keys], n, [T.name, sn, n], T.icon, 'style', { ...to, label:n });
      if (sn !== T.name) add(`${T.id}/${sn}`, [`${T.id}/${sn}`], sn, [T.name, sn], T.icon, 'sub', to);
      for (const d of items) {
        if (d.k) add(`${T.id}/${d.k}`, [`${T.id}/${d.k}`, ...(d.k === T.id ? [] : [d.k])], d.label, [T.name, sn, d.label], d.icon || o.icon[d.k], 'tool', { ...to, k:d.k, name:d.label });
        const S = d.kinds ? o.kinds[d.kinds] : d.choice ? d.list.map(x => [x[1]]) : d.hairs ? o.hairs : d.backs ? [['Ảnh của bạn'], ...o.backs] : d.ids ? o.ids : d.size ? o.sizes : null;
        for (const [n] of S || []) if (n !== 'Tắt') at(n);
      }
    });
  }
  const tabOf = id => o.home.find(t => t.id === id);
  if (o.frame) add('frame', ['frame'], 'Khung', [(tabOf('text') || {}).name, 'Khung'], 'M4 4h16v16H4zM8 8h8v8H8z', 'tool', { go:o.frame });
  for (const [id, g, n] of MORE) { const T = tabOf(id); if (T) add(`${id}/${n}`, [`${id}/${n}`], n, [T.name, g, n], T.icon, 'style', { tab:id, label:n, ...(g ? { group:g } : {}) }); }
  for (const b of o.btns || []) add('#'+b.id, ['#'+b.id], b.name, [...b.path, b.name], b.icon, 'btn', { btn:b.id, menu:!!b.menu });
  const F = tabOf('preset'); if (F) {
    for (const g of o.groups || []) add(`preset/${g}`, [`preset/${g}`], g, [F.name, g], F.icon, 'group', { tab:'preset', group:g });
    for (const p of o.presets || []) if (p.id !== 'none') add(`preset:${p.id}`, [], p.name, [F.name, p.group, p.name], F.icon, 'preset', { tab:'preset', group:p.group, preset:p.id }); }
  // vốn từ: để biết từ nào gõ sai, và từ nào quá phổ biến
  const df = new Map(); for (const e of L) for (const n of new Set([...e.docs.flat(), ...e.rest].map(w => w.n))) df.set(n, (df.get(n) || 0)+1);
  for (const e of L) e.join = e.docs.map(P => P.map(w => w.n).join('')); L.df = df; return L;
}

/* ---------- tìm ---------- */
const SKIP = new Set('o cho cai con nguyen bi toi minh muon la nhu bot cua va vao het giup a ah oi chut qua thi duoc dc ko khong nao sao tim nay kia do voi hay cach cong cu app nhe nha voi may the hon lai di ra len'.split(' ')), SOFT = new Set('lam chinh sua anh hinh nguoi be nho to lon hai mot do doi mau bo chup'.split(' '));
const PLUS = { tool:.05, tab:.04, sub:.045, btn:-.02, style:-.06, group:-.04, preset:-.05 };
function search(L, text, { tools = 14, presets = 6 } = {}) {
  text = String(text).slice(0, 80).normalize('NFC').toLowerCase().replace(/(^|\s)(?:(?:ở|o|nằm|nam|chỗ) (?:đâu|dau)|(?:chỗ|cho|thế|the|như|nhu) (?:nào|nao))(?![\p{L}\p{M}])/gu, '$1');
  const Q = words(text); if (!Q.length) return { tools:[], presets:[], none:false }; const typing = !/\s$/.test(text), full = Q.map(q => q.n).join(' ');
  Q.forEach((q, i) => { const last = typing && i === Q.length-1; let known = L.df.has(q.n), near = null; if (!known && !(last && [...L.df.keys()].some(n => n.startsWith(q.n)))) {
      near = new Map(); const x = telex(q.n), m = q.n.length > 7 ? 2 : q.n.length > 2 ? 1 : 0; for (const n of L.df.keys()) { if (n === x) { near.set(n, .9); continue; } if (!m || n.length < 2) continue; const e = slips(q.n, n, m); if (e <= m) near.set(n, (n[0] === q.n[0] ? .7 : .55)-(e-1)*.15); } }
    const stop = SKIP.has(q.n) && !(q.n === 'cho' && q.t); Q[i] = { ...q, last, near, known, w:(stop ? .08 : SOFT.has(q.n) || (near && !near.size) ? .5 : 1)*(1-.45*Math.log(L.df.get(q.n) || 1)/Math.log(L.length)) }; });
  const W = Q.reduce((a, q) => a+q.w, 0), hit = (q, w) => { let v = 0; if (w.n === q.n) v = 1; else if (w.n.startsWith(q.n) && (q.last || q.n.length > 1)) v = (q.last ? .55 : .35)+.35*q.n.length/w.n.length; else if (q.near) return q.near.get(w.n) || 0; else if (q.known && q.n.length > 3 && w.n.length > 3 && slips(q.n, w.n, 1) === 1) return .35; return v && !agree(q, w) ? v*.6 : v; };
  const out = [];
  for (const e of L) {
    const rest = Q.map(q => { let v = 0; for (const w of e.rest) v = Math.max(v, hit(q, w)*.6); for (const w of e.docs[0]) v = Math.max(v, hit(q, w)*.65); for (const w of e.all) v = Math.max(v, hit(q, w)*.5); return v; }); let best = 0;
    e.docs.forEach((P, di) => {
      let gain = 0; const got = P.map(() => 0); Q.forEach((q, i) => { let v = 0; P.forEach((w, j) => { const h = hit(q, w); if (h > got[j]) got[j] = h; if (h > v) v = h; }); gain += q.w*Math.max(v, rest[i]); });
      const cov = got.reduce((a, b) => a+b, 0)/P.length, J = e.join[di]; let s = gain/W*(.72+.28*cov); if (cov < .05) s *= .8;
      if (Q.length === 1 && Q[0].n.length > 4 && P.length > 1 && !Q[0].known) { const n = Q[0].n; s = Math.max(s, J === n ? .95 : J.startsWith(n) ? .8 : J.includes(n) ? .65 : 0); } // gõ liền không cách: lamnet, xoamun
      const ph = P.map(w => w.n).join(' '); if (ph === full) s += Q.every((q, i) => agree(q, P[i])) ? .25 : .05; else if (P.length > 1 && (' '+full+' ').includes(' '+ph+' ')) s += .1; if (!di) s += .03; if (s > best) best = s; });
    if (best >= .4) out.push([best+(PLUS[e.kind] || 0)+(e.id === 'sharpen/Làm nét ảnh' ? .06 : 0), e]);
  }
  out.sort((a, b) => b[0]-a[0]); const top = out.length ? out[0][0] : 0, // dưới .5 chỉ là khớp một phần: cũng đưa ra khi không có gì hơn
    is = e => e.kind === 'group' || e.kind === 'preset', pick = (f, n) => out.filter(x => f(x[1]) && x[0] > top*.6).slice(0, n), A = pick(e => !is(e), tools), B = pick(is, presets);
  return { tools:A.map(x => x[1]), presets:B.map(x => x[1]), first:B.length && (!A.length || B[0][0] > A[0][0]+.1) ? 'presets' : 'tools', none:!out.length, score:out };
}
const top = L => TOP.map(id => L.find(e => e.id === id)).filter(Boolean);

/* ---------- bảng tìm ---------- */
let shown = false;
/* go(act, bằng phím): app.js mở công cụ sau khi bảng đã đóng */
function open({ list, back, go }) {
  if (shown) return; shown = true; const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }, r = el('div', 'fd'), vv = window.visualViewport;
  for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', 'Tìm công cụ']]) r.setAttribute(k, v);
  r.innerHTML = `<div class="fd-card"><div class="fd-top"><label class="fd-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.300 15.300L20.500 20.500"/></svg><input type="search" enterkeyhint="search" aria-label="Tìm công cụ" placeholder="Ví dụ: nọng cằm" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="80"></label><button type="button" class="fd-x">Đóng</button></div><p class="fd-say" role="status"></p><div class="fd-list"></div></div>`;
  const $ = s => r.querySelector(s), inp = $('input'), box = $('.fd-list'), say = $('.fd-say'), card = $('.fd-card'), peers = [...document.body.children].filter(e => !e.inert);
  // bàn phím của điện thoại đẩy hoặc che trang: bảng luôn nằm gọn trong phần còn nhìn thấy
  const fit = () => { card.style.setProperty('--h', vv ? Math.round(vv.height)+'px' : '100%'); card.style.setProperty('--y', vv ? Math.round(Math.max(0, vv.offsetTop))+'px' : '0px'); };
  const close = keys => { shown = false; if (vv) for (const n of ['resize', 'scroll']) vv.removeEventListener(n, fit); inp.blur(); r.remove(); scrollTo(0, 0); peers.forEach(e => { e.inert = false; }); if (back && back.isConnected) back.focus({ preventScroll:true, focusVisible:!!keys }); };
  function row(e) { const b = el('button', 'fd-row'), t = el('span'); b.type = 'button'; b.dataset.id = e.id; b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${e.icon}"/></svg>`; t.append(el('b', '', e.name)); if (e.path !== e.name) t.append(el('small', '', e.path)); b.append(t); b.onclick = v => { const keys = !v.detail; close(keys); go(e.act, keys); }; return b; }
  function show() {
    const R = search(list, inp.value), blank = !norm(inp.value), n = R.tools.length+R.presets.length; box.textContent = ''; const part = (t, L) => { if (!L.length) return; if (t) box.append(el('h2', '', t)); const g = el('div', 'fd-rows'); g.append(...L.map(row)); box.append(g); };
    if (blank || !n) { say.textContent = blank ? '' : 'Chưa thấy công cụ nào như vậy. Bạn thử từ ngắn hơn, như “cằm”, “da” hay “nền”.'; part('Hay tìm', top(list)); }
    else { say.textContent = ''; const A = () => part(R.presets.length ? 'Công cụ' : '', R.tools), B = () => part('Bộ lọc', R.presets); if (R.first === 'presets') { B(); A(); } else { A(); B(); } }
    say.classList.toggle('sr', blank || n > 0); if (!blank && n) say.textContent = `${n} kết quả`; box.scrollTop = 0;
  }
  inp.oninput = show; $('.fd-x').onclick = e => close(!e.detail); r.onclick = e => { if (e.target === r) close(); };
  r.onkeydown = e => { e.stopPropagation(); if (e.isComposing) return; const L = [...box.querySelectorAll('button')], i = L.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const j = i+(e.key === 'ArrowDown' ? 1 : -1); (j < 0 ? inp : L[Math.min(j, L.length-1)] || inp).focus(); }
    else if (e.key === 'Enter' && e.target === inp) { e.preventDefault(); if (matchMedia('(pointer:coarse)').matches) inp.blur(); else if (norm(inp.value) && !say.textContent.startsWith('Chưa') && L[0]) L[0].click(); } // điện thoại: phím Tìm chỉ cất bàn phím để thấy hết kết quả
    else if (e.key === 'Tab') { const A = [inp, $('.fd-x'), ...L], k = A.indexOf(document.activeElement); if (k < 0 || k === (e.shiftKey ? 0 : A.length-1)) { e.preventDefault(); A[e.shiftKey ? A.length-1 : 0].focus(); } } };
  if (vv) for (const n of ['resize', 'scroll']) vv.addEventListener(n, fit);
  fit(); show(); peers.forEach(e => { e.inert = true; }); document.body.append(r); inp.focus({ preventScroll:true }); // phải gọi ngay trong cú chạm thì iPhone mới bật bàn phím
}
window.Find = { norm, build, search, top, open, SYN, MORE, TOP };
})();

import type { LearnLocale } from "@/lib/learn/i18n";
import type { SituationCategory } from "./types";

export interface DialogueCourseI18n {
  world: string;
  title: string;
  tagline: string;
  badge: string;
}

export const SITUATIONAL_COURSE_I18N: Record<string, Record<string, DialogueCourseI18n>> = {
  english: {
    vi: {
      world: "Quảng trường Hội thoại Tình huống",
      title: "🌟 19 Tình huống Hội thoại Tiếng Anh Thực tế",
      tagline: "Thành thạo giao tiếp thực tế trong 19 tình huống thiết yếu hàng ngày",
      badge: "Hội thoại thực tế · 19 tình huống",
    },
    ko: {
      world: "실전 생활 회화 광장",
      title: "🌟 19대 상황별 실전 영어 회화",
      tagline: "병원, 공항, 상점, 호텔, 관공서, 직장 등 19대 필수 실생활 상황 완벽 마스터",
      badge: "실전 회화 · 19대 상황",
    },
    en: {
      world: "Situational Dialogue Plaza",
      title: "🌟 19 Comprehensive Situational English Dialogues",
      tagline: "Master real-life conversations across 19 essential everyday situations",
      badge: "Practical Dialogue · 19 Situations",
    },
  },
  korean: {
    vi: {
      world: "Quảng trường Hội thoại Đời sống",
      title: "🌟 19 Tình huống Hội thoại Tiếng Hàn Thực tế",
      tagline: "Thành thạo giao tiếp trong 19 tình huống thiết yếu: bệnh viện, sân bay, cửa hàng, khách sạn, cơ quan công quyền và nơi làm việc",
      badge: "Lam ngọc đêm khuya · 19 tình huống thực tế",
    },
    ko: {
      world: "실전 생활 회화 광장",
      title: "🌟 19대 상황별 실전 한국어 회화",
      tagline: "병원, 공항, 상점, 호텔, 관공서, 직장 등 19대 필수 실생활 상황 완벽 마스터",
      badge: "심야 사파이어 · 19대 실전 상황",
    },
    en: {
      world: "Situational Dialogue Plaza",
      title: "🌟 19 Essential Situational Korean Dialogues",
      tagline: "Master conversations across 19 essential everyday situations: hospital, airport, store, hotel, public office, and workplace",
      badge: "Late-Night Sapphire · 19 Real Situations",
    },
  },
};

export const SITUATIONAL_UNIT_TITLES: Record<SituationCategory, Record<string, string>> = {
  hospital: {
    vi: "🏥 Đối thoại Bệnh viện & Nhà thuốc",
    ko: "🏥 병원·약국 회화",
    en: "🏥 Hospital & Pharmacy Dialogues",
  },
  airport: {
    vi: "✈️ Đối thoại Sân bay & Xuất nhập cảnh",
    ko: "✈️ 공항·출입국 회화",
    en: "✈️ Airport & Immigration Dialogues",
  },
  store: {
    vi: "🛍️ Đối thoại Cửa hàng Tiện lợi & Mua sắm",
    ko: "🛍️ 상점·쇼핑 회화",
    en: "🛍️ Convenience Store & Shopping Dialogues",
  },
  classroom: {
    vi: "🏫 Đối thoại Lớp học & Đời sống Học đường",
    ko: "🏫 교실·학교생활 회화",
    en: "🏫 Classroom & School Life Dialogues",
  },
  amusement_park: {
    vi: "🎡 Đối thoại Công viên Giải trí & Trò chơi",
    ko: "🎡 놀이공원 회화",
    en: "🎡 Amusement Park & Rides Dialogues",
  },
  restaurant: {
    vi: "🍽️ Đối thoại Nhà hàng & Gọi món",
    ko: "🍽️ 식당·주문 회화",
    en: "🍽️ Casual Dining & Restaurant Dialogues",
  },
  wedding: {
    vi: "💒 Đối thoại Thiệp cưới & Nghi thức Văn hóa",
    ko: "💒 결혼식·문화예절 회화",
    en: "💒 Wedding Invitation & Etiquette Dialogues",
  },
  hotel: {
    vi: "🏨 Đối thoại Khách sạn & Lưu trú",
    ko: "🏨 호텔·숙박 회화",
    en: "🏨 Hotel Check-in & Stay Dialogues",
  },
  transport: {
    vi: "🚇 Đối thoại Tàu điện, Taxi & Giao thông",
    ko: "🚇 대중교통·길찾기 회화",
    en: "🚇 Subway, Taxi & Transit Dialogues",
  },
  bank: {
    vi: "🏦 Đối thoại Ngân hàng & Đổi ngoại tệ",
    ko: "🏦 은행·금융 회화",
    en: "🏦 Bank Account & Currency Exchange Dialogues",
  },
  post_office: {
    vi: "📮 Đối thoại Bưu điện & Chuyển phát nhanh",
    ko: "📮 우체국·택배 회화",
    en: "📮 Post Office & Express Parcel Dialogues",
  },
  housing: {
    vi: "🏠 Đối thoại Thuê phòng & Đời sống Nhà ở",
    ko: "🏠 부동산·주거생활 회화",
    en: "🏠 Studio Rental & Apartment Life Dialogues",
  },
  public_office: {
    vi: "🏛️ Đối thoại Cơ quan Công quyền & Hành chính Xuất nhập cảnh",
    ko: "🏛️ 관공서·이민행정 회화",
    en: "🏛️ District Office & Immigration Dialogues",
  },
  workplace: {
    vi: "💼 Đối thoại Công sở & Hợp tác Công việc",
    ko: "💼 직장·비즈니스 회화",
    en: "💼 Office Work & Collaboration Dialogues",
  },
  salon: {
    vi: "💇 Đối thoại Tiệm làm tóc & Chăm sóc Tóc",
    ko: "💇 미용실·헤어 회화",
    en: "💇 Hair Salon & Styling Dialogues",
  },
  lost_found: {
    vi: "🔍 Đối thoại Trung tâm Tìm đồ thất lạc & Hỗ trợ",
    ko: "🔍 분실물·도움요청 회화",
    en: "🔍 Lost & Found Center Dialogues",
  },
  fitness: {
    vi: "🏋️ Đối thoại Phòng tập Gym & Thể hình",
    ko: "🏋️ 체육관·피트니스 회화",
    en: "🏋️ Fitness Gym & Health Dialogues",
  },
  library_museum: {
    vi: "📚 Đối thoại Thư viện & Bảo tàng",
    ko: "📚 도서관·박물관 회화",
    en: "📚 Library & Museum Dialogues",
  },
  car_rental: {
    vi: "🚗 Đối thoại Thuê xe & Trạm xăng",
    ko: "🚗 렌터카·주유소 회화",
    en: "🚗 Rental Car & Gas Station Dialogues",
  },
};

export const ENGLISH_DIALOGUE_TITLES: Record<string, { vi: string; ko: string; en: string }> = {
  "en-dlg-hosp-1": { vi: "Mua thuốc cảm tại hiệu thuốc", ko: "약국에서 감기약 구매하기", en: "Buying Cold Medicine at a Pharmacy" },
  "en-dlg-hosp-2": { vi: "Khám bệnh nội khoa và mô tả triệu chứng đau bụng", ko: "내과 병원 진료와 증상 설명", en: "Clinic Doctor Consultation on Stomach Pain" },
  "en-dlg-hosp-3": { vi: "Tư vấn dùng thuốc theo đơn và cảnh báo buồn ngủ", ko: "처방약 복약 주의사항 상담", en: "Prescription Counseling & Drowsiness Warning" },
  "en-dlg-airp-1": { vi: "Hỏi đường tại ga sân bay và tàu tốc hành", ko: "공항 터미널 길 찾기와 급행열차 문의", en: "Airport Express Train & Terminal Directions" },
  "en-dlg-airp-2": { vi: "Làm thủ tục chuyến bay và ký gửi hành lý", ko: "항공사 체크인과 위탁 수하물 부치기", en: "Flight Check-in & Checked Baggage Drop" },
  "en-dlg-airp-3": { vi: "Phỏng vấn nhập cảnh và trả lời mục đích lưu trú", ko: "입국심사 인터뷰와 체류 목적 답변", en: "Immigration Interview & Purpose of Visit" },
  "en-dlg-stor-1": { vi: "Mua đồ uống và thanh toán tại cửa hàng tiện lợi", ko: "편의점에서 음료수 구매와 결제", en: "Buying a Drink at a Convenience Store" },
  "en-dlg-stor-2": { vi: "Chọn kích cỡ và thử đồ trong phòng thay đồ ở cửa hàng quần áo", ko: "옷가게에서 사이즈 확인과 피팅룸 착용", en: "Trying Sizes in a Clothing Store" },
  "en-dlg-stor-3": { vi: "Yêu cầu đổi hoặc hoàn tiền sản phẩm kèm hóa đơn", ko: "영수증 지참 후 제품 교환 및 환불 요청", en: "Product Exchange & Refund at Customer Service" },
  "en-dlg-cls-1": { vi: "Mượn đồ dùng học tập từ bạn cùng bàn trong lớp", ko: "교실에서 짝꿍과 학용품 빌리기", en: "Borrowing Stationery from a Desk Partner" },
  "en-dlg-cls-2": { vi: "Hỏi bài giáo viên và xác nhận hạn nộp bài luận", ko: "선생님께 문제 질문과 에세이 제출일 확인", en: "Asking the Teacher Questions & Essay Deadline" },
  "en-dlg-cls-3": { vi: "Chuẩn bị thuyết trình nhóm và phân chia công việc", ko: "조별 과제 발표 준비와 역할 분담", en: "Group Project Coordination & Role Division" },
  "en-dlg-park-1": { vi: "Mua vé trọn gói tại quầy vé công viên giải trí", ko: "놀이공원 매표소에서 자유이용권 발권", en: "Ticket Booth & All-Day Ride Passes" },
  "en-dlg-park-2": { vi: "Thời gian chờ tàu lượn siêu tốc và quy tắc an toàn khi đi tàu", ko: "롤러코스터 대기 시간과 탑승 안전 수칙", en: "Roller Coaster Wait Time & Boarding Safety" },
  "en-dlg-park-3": { vi: "Bản đồ công viên giải trí, khu ẩm thực và tiện ích", ko: "테마파크 지도와 식음료 및 편의시설 안내", en: "Theme Park Map & Food Court Amenities" },
  "en-dlg-rest-1": { vi: "Gọi món ăn trưa cho 2 người tại nhà hàng bình dân", ko: "캐주얼 레스토랑에서 2인 식사 주문", en: "Ordering Lunch for Two at a Casual Diner" },
  "en-dlg-rest-2": { vi: "Hỏi món gợi ý và yêu cầu chế độ ăn uống riêng", ko: "추천 메뉴 문의와 식단 맞춤 요청", en: "Menu Recommendations & Custom Dietary Requests" },
  "en-dlg-rest-3": { vi: "Yêu cầu hóa đơn và chia tiền thanh toán bằng thẻ", ko: "계산서 요청과 카드 분할 결제", en: "Requesting the Bill & Split Card Payment" },
  "en-dlg-wed-1": { vi: "Trao thiệp mời đám cưới và gửi lời chúc mừng", ko: "결혼식 청첩장 전달과 축하 인사", en: "Delivering Wedding Invitation & RSVP Reply" },
  "en-dlg-wed-2": { vi: "Bàn đón tiếp tiệc cưới và nghi thức gửi quà chúc mừng", ko: "예식장 안내 데스크와 축하 선물 전달", en: "Wedding Welcome Desk & Gift Table Etiquette" },
  "en-dlg-wed-3": { vi: "Gửi lời chúc phúc chân thành đến cô dâu và chú rể", ko: "신랑·신부에게 전하는 정중한 축하 덕담", en: "Warm Wishes & Sincere Congratulations to Newlyweds" },
  "en-dlg-hot-1": { vi: "Nhận phòng khách sạn và nhận thẻ từ phòng", ko: "호텔 체크인과 객실 카드키 수령", en: "Hotel Check-in & Room Key Card" },
  "en-dlg-hot-2": { vi: "Yêu cầu thêm đồ dùng tiện nghi và trả phòng trễ", ko: "객실 편의용품 추가 요청과 레이트 체크아웃", en: "Requesting Extra Amenities & Late Checkout" },
  "en-dlg-hot-3": { vi: "Thanh toán minibar và đặt xe buýt đưa đón sân bay", ko: "미니바 정산과 공항 셔틀 예약", en: "Mini-bar Settlement & Airport Shuttle Booking" },
  "en-dlg-tr-1": { vi: "Nạp tiền thẻ giao thông tàu điện ngầm và tìm lối ra", ko: "지하철 교통카드 충전과 출구 찾기", en: "Buying Transit Card & Finding Subway Exit" },
  "en-dlg-tr-2": { vi: "Đi taxi, chỉ dẫn điểm đến và thanh toán cước", ko: "택시 탑승과 목적지 및 결제 안내", en: "Taking a Taxi, Giving Directions & Payment" },
  "en-dlg-tr-3": { vi: "Chuyển tàu cao tốc và đổi chỗ ngồi", ko: "고속철도 환승과 좌석 변경", en: "High-Speed Train Transfer & Seat Change" },
  "en-dlg-bnk-1": { vi: "Đổi ngoại tệ tại quầy ngân hàng và ưu đãi tỷ giá", ko: "은행 창구 외화 환전과 환율 우대", en: "Currency Exchange at Bank Counter" },
  "en-dlg-bnk-2": { vi: "Mở tài khoản thanh toán và phát hành thẻ ghi nợ", ko: "입출금 통장과 체크카드 개설", en: "Opening Checking Account & Debit Card" },
  "en-dlg-bnk-3": { vi: "Đăng ký chuyển tiền quốc tế và kiểm tra mã SWIFT", ko: "해외 송금 신청과 SWIFT 코드 확인", en: "International Wire Transfer & SWIFT Code" },
  "en-dlg-post-1": { vi: "Mua tem bưu chính và gửi thư bảo đảm", ko: "우체국 우표 구매와 등기 우편 접수", en: "Buying Postage Stamps & Sending Registered Letter" },
  "en-dlg-post-2": { vi: "Đóng gói thùng bưu kiện và dán nhãn hàng dễ vỡ", ko: "택배 상자 포장과 완충재 사용", en: "Packaging Parcel Box & Fragile Sticker" },
  "en-dlg-post-3": { vi: "Viết tờ khai hải quan chuyển phát nhanh quốc tế và gửi hàng", ko: "국제특송 세관 신고서 작성과 발송", en: "International Express Shipping & Customs Declaration" },
  "en-dlg-hsg-1": { vi: "Hỏi thuê phòng trọ một phòng tại văn phòng môi giới bất động sản", ko: "부동산 중개업소 원룸 월세 문의", en: "Studio Apartment Rental & Maintenance Fee Inquiry" },
  "en-dlg-hsg-2": { vi: "Báo hỏng bình nóng lạnh/nồi hơi và nhờ chủ nhà sửa chữa", ko: "보일러 온수 고장과 집주인 수리 요청", en: "Heating Boiler Malfunction & Landlord Repair Request" },
  "en-dlg-hsg-3": { vi: "Thông báo hết hạn hợp đồng thuê và hoàn trả tiền đặt cọc", ko: "임대차 계약 만료와 보증금 반환 합의", en: "Lease Expiration Notice & Security Deposit Settlement" },
  "en-dlg-pub-1": { vi: "Đăng ký chuyển đến và khai báo thay đổi nơi cư trú tại trung tâm hành chính", ko: "주민센터 전입신고와 체류지 변경 접수", en: "Submitting Address Change Report at Local Center" },
  "en-dlg-pub-2": { vi: "Nộp đơn xin gia hạn thời gian lưu trú tại Văn phòng Quản lý Xuất nhập cảnh", ko: "출입국외국인청 체류 기간 연장 신청", en: "Immigration Office: Visa & Resident Card Extension" },
  "en-dlg-pub-3": { vi: "Cấp giấy tờ tại ki-ốt tự phục vụ và xác thực danh tính", ko: "무인민원발급기 서류 발급과 본인인증", en: "Self-Service Civil Kiosk & Official Certificate Issuance" },
  "en-dlg-wrk-1": { vi: "Giới thiệu nhân viên mới vào ngày đầu đi làm và định hướng công việc", ko: "신입사원 첫 출근 팀 소개와 오리엔테이션", en: "Welcoming New Teammate & Workspace Setup" },
  "en-dlg-wrk-2": { vi: "Họp tiến độ sprint hàng tuần và báo cáo tiến độ dự án", ko: "주간 스프린트 회의와 프로젝트 진척 보고", en: "Weekly Sprint Status Meeting & QA Milestone" },
  "en-dlg-wrk-3": { vi: "Phối hợp lịch trình hợp tác giữa các phòng ban và yêu cầu hỗ trợ", ko: "부서 간 협업 일정 조율과 업무 협조 요청", en: "Cross-Team Roadmap Coordination & Resource Negotiation" },
  "en-dlg-sal-1": { vi: "Tư vấn kiểu tóc bằng ảnh mẫu và điều chỉnh độ dài", ko: "헤어 스타일 사진 상담과 기장 조정", en: "Haircut Consultation with Reference Photo" },
  "en-dlg-sal-2": { vi: "Cắt tỉa tóc mái, kiểm tra nhiệt độ nước gội và mát-xa da đầu", ko: "샴푸실 수온 확인과 두피 마사지", en: "Trimming Bangs & Checking Shampoo Water Temperature" },
  "en-dlg-sal-3": { vi: "Tư vấn màu nhuộm tự nhiên và hướng dẫn chăm sóc tóc tại nhà", ko: "자연스러운 염색 컬러 상담과 홈케어 안내", en: "Hair Coloring Consultation & Post-Color Care Tips" },
  "en-dlg-lost-1": { vi: "Hỏi tìm ô thất lạc tại trung tâm tiếp nhận đồ thất lạc ga tàu điện ngầm", ko: "지하철 분실물 센터 우산 습득 문의", en: "Reporting Lost Umbrella at Subway Station Customer Center" },
  "en-dlg-lost-2": { vi: "Viết đơn báo mất ví và khóa thẻ ngân hàng tại quầy thông tin du lịch", ko: "관광지 안내소 지갑 분실 신고서 작성", en: "Reporting Lost Wallet & Cancelling Bank Cards" },
  "en-dlg-lost-3": { vi: "Xác minh danh tính chủ sở hữu và ký nhận lại thiết bị điện tử đã tìm thấy", ko: "습득물 신원 확인과 물품 수령 서명", en: "Proving Ownership & Claiming Stored Electronic Device" },
  "en-dlg-fit-1": { vi: "Đăng ký thẻ hội viên phòng gym 3 tháng và sử dụng tủ đồ cá nhân", ko: "헬스장 3개월 회원권 등록과 라커 이용", en: "Gym 3-Month Membership & Locker Inquiry" },
  "en-dlg-fit-2": { vi: "Hướng dẫn sử dụng máy chạy bộ và kẹp dừng khẩn cấp an toàn", ko: "러닝머신 기구 사용법과 안전 정지 버튼", en: "Treadmill Incline & Emergency Stop Safety Clip" },
  "en-dlg-fit-3": { vi: "Đặt chỗ lớp Pilates theo nhóm và chính sách đổi lịch học", ko: "그룹 필라테스 수업 예약과 수업 일정 변경", en: "Booking Group Pilates Class & Cancellation Policy" },
  "en-dlg-lib-1": { vi: "Làm thẻ thư viện thành phố và mượn sách", ko: "시립도서관 회원증 발급과 도서 대출", en: "Registering for Library Card & Borrowing Books" },
  "en-dlg-lib-2": { vi: "Thuê thiết bị thuyết minh tự động tại bảo tàng và xem theo lộ trình", ko: "국립박물관 오디오 가이드 대여와 관람 순서", en: "Museum Audio Guide Rental & Chronological Viewing Route" },
  "en-dlg-lib-3": { vi: "Quy định chụp ảnh và văn hóa tham quan tại triển lãm nghệ thuật đặc biệt", ko: "특별 기획전 사진 촬영 규정과 관람 에티켓", en: "Art Gallery Photo Etiquette & Using Free Lockers" },
  "en-dlg-car-1": { vi: "Nhận xe thuê và mua bảo hiểm thân vỏ toàn diện", ko: "렌터카 차량 인수와 완전 자차 보험", en: "Rental Car Pickup & Collision Damage Waiver Insurance" },
  "en-dlg-car-2": { vi: "Đổ đầy bình xăng không chì tại trạm xăng và tích điểm thẻ", ko: "주유소 휘발유 가득 주유와 보너스 카드", en: "Gas Station Refueling: Fill It Up with Unleaded" },
  "en-dlg-car-3": { vi: "Kiểm tra bàn giao lại xe và thanh toán phí cầu đường cao tốc", ko: "차량 반납 검사와 주행거리 최종 영수증", en: "Car Return Inspection & Highway Toll Settlement" },
};

export function getSituationalCourseI18n(siteOrCourseId: string, locale?: string): DialogueCourseI18n | null {
  const loc = locale || "en";
  const siteKey = siteOrCourseId.includes("korean") ? "korean" : "english";
  const siteMap = SITUATIONAL_COURSE_I18N[siteKey];
  if (!siteMap) return null;
  return siteMap[loc] || siteMap["en"] || null;
}

export function getSituationalUnitTitle(cat: SituationCategory, locale?: string): string | null {
  const loc = locale || "en";
  const catMap = SITUATIONAL_UNIT_TITLES[cat];
  if (!catMap) return null;
  return catMap[loc] || catMap["en"] || null;
}

export function getSituationalLessonTitle(dlgId: string, locale?: string): string | null {
  const loc = locale || "en";
  const item = ENGLISH_DIALOGUE_TITLES[dlgId];
  if (!item) return null;
  if (loc === "vi") return item.vi;
  if (loc === "ko") return item.ko;
  return item.en;
}

export function getSituationalBadge(site: string, locale?: string): string {
  const info = getSituationalCourseI18n(site, locale);
  return info?.badge || (site.includes("korean") ? "심야 사파이어 · 19대 실전 상황" : "실전 회화 · 19대 상황");
}

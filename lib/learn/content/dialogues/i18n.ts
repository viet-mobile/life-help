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

export const ALL_DIALOGUE_TITLES: Record<string, { vi: string; ko: string; en: string }> = {
  "en-dlg-hosp-1": {
    "vi": "Mua thuốc cảm tại hiệu thuốc",
    "ko": "약국에서 감기약 구매하기",
    "en": "Buying Cold Medicine at a Pharmacy"
  },
  "en-dlg-hosp-2": {
    "vi": "Khám bệnh nội khoa và mô tả triệu chứng đau bụng",
    "ko": "내과 병원 진료와 증상 설명",
    "en": "Clinic Doctor Consultation on Stomach Pain"
  },
  "en-dlg-hosp-3": {
    "vi": "Tư vấn dùng thuốc theo đơn và cảnh báo buồn ngủ",
    "ko": "처방약 복약 주의사항 상담",
    "en": "Prescription Counseling & Drowsiness Warning"
  },
  "en-dlg-airp-1": {
    "vi": "Hỏi đường tại ga sân bay và tàu tốc hành",
    "ko": "공항 터미널 길 찾기와 급행열차 문의",
    "en": "Airport Express Train & Terminal Directions"
  },
  "en-dlg-airp-2": {
    "vi": "Làm thủ tục chuyến bay và ký gửi hành lý",
    "ko": "항공사 체크인과 위탁 수하물 부치기",
    "en": "Flight Check-in & Checked Baggage Drop"
  },
  "en-dlg-airp-3": {
    "vi": "Phỏng vấn nhập cảnh và trả lời mục đích lưu trú",
    "ko": "입국심사 인터뷰와 체류 목적 답변",
    "en": "Immigration Interview & Purpose of Visit"
  },
  "en-dlg-stor-1": {
    "vi": "Mua đồ uống và thanh toán tại cửa hàng tiện lợi",
    "ko": "편의점에서 음료수 구매와 결제",
    "en": "Buying a Drink at a Convenience Store"
  },
  "en-dlg-stor-2": {
    "vi": "Chọn kích cỡ và thử đồ trong phòng thay đồ ở cửa hàng quần áo",
    "ko": "옷가게에서 사이즈 확인과 피팅룸 착용",
    "en": "Trying Sizes in a Clothing Store"
  },
  "en-dlg-stor-3": {
    "vi": "Yêu cầu đổi hoặc hoàn tiền sản phẩm kèm hóa đơn",
    "ko": "영수증 지참 후 제품 교환 및 환불 요청",
    "en": "Product Exchange & Refund at Customer Service"
  },
  "en-dlg-cls-1": {
    "vi": "Mượn đồ dùng học tập từ bạn cùng bàn trong lớp",
    "ko": "교실에서 짝꿍과 학용품 빌리기",
    "en": "Borrowing Stationery from a Desk Partner"
  },
  "en-dlg-cls-2": {
    "vi": "Hỏi bài giáo viên và xác nhận hạn nộp bài luận",
    "ko": "선생님께 문제 질문과 에세이 제출일 확인",
    "en": "Asking the Teacher Questions & Essay Deadline"
  },
  "en-dlg-cls-3": {
    "vi": "Chuẩn bị thuyết trình nhóm và phân chia công việc",
    "ko": "조별 과제 발표 준비와 역할 분담",
    "en": "Group Project Coordination & Role Division"
  },
  "en-dlg-park-1": {
    "vi": "Mua vé trọn gói tại quầy vé công viên giải trí",
    "ko": "놀이공원 매표소에서 자유이용권 발권",
    "en": "Ticket Booth & All-Day Ride Passes"
  },
  "en-dlg-park-2": {
    "vi": "Thời gian chờ tàu lượn siêu tốc và quy tắc an toàn khi đi tàu",
    "ko": "롤러코스터 대기 시간과 탑승 안전 수칙",
    "en": "Roller Coaster Wait Time & Boarding Safety"
  },
  "en-dlg-park-3": {
    "vi": "Bản đồ công viên giải trí, khu ẩm thực và tiện ích",
    "ko": "테마파크 지도와 식음료 및 편의시설 안내",
    "en": "Theme Park Map & Food Court Amenities"
  },
  "en-dlg-rest-1": {
    "vi": "Gọi món ăn trưa cho 2 người tại nhà hàng bình dân",
    "ko": "캐주얼 레스토랑에서 2인 식사 주문",
    "en": "Ordering Lunch for Two at a Casual Diner"
  },
  "en-dlg-rest-2": {
    "vi": "Hỏi món gợi ý và yêu cầu chế độ ăn uống riêng",
    "ko": "추천 메뉴 문의와 식단 맞춤 요청",
    "en": "Menu Recommendations & Custom Dietary Requests"
  },
  "en-dlg-rest-3": {
    "vi": "Yêu cầu hóa đơn và chia tiền thanh toán bằng thẻ",
    "ko": "계산서 요청과 카드 분할 결제",
    "en": "Requesting the Bill & Split Card Payment"
  },
  "en-dlg-wed-1": {
    "vi": "Trao thiệp mời đám cưới và gửi lời chúc mừng",
    "ko": "결혼식 청첩장 전달과 축하 인사",
    "en": "Delivering Wedding Invitation & RSVP Reply"
  },
  "en-dlg-wed-2": {
    "vi": "Bàn đón tiếp tiệc cưới và nghi thức gửi quà chúc mừng",
    "ko": "예식장 안내 데스크와 축하 선물 전달",
    "en": "Wedding Welcome Desk & Gift Table Etiquette"
  },
  "en-dlg-wed-3": {
    "vi": "Gửi lời chúc phúc chân thành đến cô dâu và chú rể",
    "ko": "신랑·신부에게 전하는 정중한 축하 덕담",
    "en": "Warm Wishes & Sincere Congratulations to Newlyweds"
  },
  "en-dlg-hot-1": {
    "vi": "Nhận phòng khách sạn và nhận thẻ từ phòng",
    "ko": "호텔 체크인과 객실 카드키 수령",
    "en": "Hotel Check-in & Room Key Card"
  },
  "en-dlg-hot-2": {
    "vi": "Yêu cầu thêm đồ dùng tiện nghi và trả phòng trễ",
    "ko": "객실 편의용품 추가 요청과 레이트 체크아웃",
    "en": "Requesting Extra Amenities & Late Checkout"
  },
  "en-dlg-hot-3": {
    "vi": "Thanh toán minibar và đặt xe buýt đưa đón sân bay",
    "ko": "미니바 정산과 공항 셔틀 예약",
    "en": "Mini-bar Settlement & Airport Shuttle Booking"
  },
  "en-dlg-tr-1": {
    "vi": "Nạp tiền thẻ giao thông tàu điện ngầm và tìm lối ra",
    "ko": "지하철 교통카드 충전과 출구 찾기",
    "en": "Buying Transit Card & Finding Subway Exit"
  },
  "en-dlg-tr-2": {
    "vi": "Đi taxi, chỉ dẫn điểm đến và thanh toán cước",
    "ko": "택시 탑승과 목적지 및 결제 안내",
    "en": "Taking a Taxi, Giving Directions & Payment"
  },
  "en-dlg-tr-3": {
    "vi": "Chuyển tàu cao tốc và đổi chỗ ngồi",
    "ko": "고속철도 환승과 좌석 변경",
    "en": "High-Speed Train Transfer & Seat Change"
  },
  "en-dlg-bnk-1": {
    "vi": "Đổi ngoại tệ tại quầy ngân hàng và ưu đãi tỷ giá",
    "ko": "은행 창구 외화 환전과 환율 우대",
    "en": "Currency Exchange at Bank Counter"
  },
  "en-dlg-bnk-2": {
    "vi": "Mở tài khoản thanh toán và phát hành thẻ ghi nợ",
    "ko": "입출금 통장과 체크카드 개설",
    "en": "Opening Checking Account & Debit Card"
  },
  "en-dlg-bnk-3": {
    "vi": "Đăng ký chuyển tiền quốc tế và kiểm tra mã SWIFT",
    "ko": "해외 송금 신청과 SWIFT 코드 확인",
    "en": "International Wire Transfer & SWIFT Code"
  },
  "en-dlg-post-1": {
    "vi": "Mua tem bưu chính và gửi thư bảo đảm",
    "ko": "우체국 우표 구매와 등기 우편 접수",
    "en": "Buying Postage Stamps & Sending Registered Letter"
  },
  "en-dlg-post-2": {
    "vi": "Đóng gói thùng bưu kiện và dán nhãn hàng dễ vỡ",
    "ko": "택배 상자 포장과 완충재 사용",
    "en": "Packaging Parcel Box & Fragile Sticker"
  },
  "en-dlg-post-3": {
    "vi": "Viết tờ khai hải quan chuyển phát nhanh quốc tế và gửi hàng",
    "ko": "국제특송 세관 신고서 작성과 발송",
    "en": "International Express Shipping & Customs Declaration"
  },
  "en-dlg-hsg-1": {
    "vi": "Hỏi thuê phòng trọ một phòng tại văn phòng môi giới bất động sản",
    "ko": "부동산 중개업소 원룸 월세 문의",
    "en": "Studio Apartment Rental & Maintenance Fee Inquiry"
  },
  "en-dlg-hsg-2": {
    "vi": "Báo hỏng bình nóng lạnh/nồi hơi và nhờ chủ nhà sửa chữa",
    "ko": "보일러 온수 고장과 집주인 수리 요청",
    "en": "Heating Boiler Malfunction & Landlord Repair Request"
  },
  "en-dlg-hsg-3": {
    "vi": "Thông báo hết hạn hợp đồng thuê và hoàn trả tiền đặt cọc",
    "ko": "임대차 계약 만료와 보증금 반환 합의",
    "en": "Lease Expiration Notice & Security Deposit Settlement"
  },
  "en-dlg-pub-1": {
    "vi": "Đăng ký chuyển đến và khai báo thay đổi nơi cư trú tại trung tâm hành chính",
    "ko": "주민센터 전입신고와 체류지 변경 접수",
    "en": "Submitting Address Change Report at Local Center"
  },
  "en-dlg-pub-2": {
    "vi": "Nộp đơn xin gia hạn thời gian lưu trú tại Văn phòng Quản lý Xuất nhập cảnh",
    "ko": "출입국외국인청 체류 기간 연장 신청",
    "en": "Immigration Office: Visa & Resident Card Extension"
  },
  "en-dlg-pub-3": {
    "vi": "Cấp giấy tờ tại ki-ốt tự phục vụ và xác thực danh tính",
    "ko": "무인민원발급기 서류 발급과 본인인증",
    "en": "Self-Service Civil Kiosk & Official Certificate Issuance"
  },
  "en-dlg-wrk-1": {
    "vi": "Giới thiệu nhân viên mới vào ngày đầu đi làm và định hướng công việc",
    "ko": "신입사원 첫 출근 팀 소개와 오리엔테이션",
    "en": "Welcoming New Teammate & Workspace Setup"
  },
  "en-dlg-wrk-2": {
    "vi": "Họp tiến độ sprint hàng tuần và báo cáo tiến độ dự án",
    "ko": "주간 스프린트 회의와 프로젝트 진척 보고",
    "en": "Weekly Sprint Status Meeting & QA Milestone"
  },
  "en-dlg-wrk-3": {
    "vi": "Phối hợp lịch trình hợp tác giữa các phòng ban và yêu cầu hỗ trợ",
    "ko": "부서 간 협업 일정 조율과 업무 협조 요청",
    "en": "Cross-Team Roadmap Coordination & Resource Negotiation"
  },
  "en-dlg-sal-1": {
    "vi": "Tư vấn kiểu tóc bằng ảnh mẫu và điều chỉnh độ dài",
    "ko": "헤어 스타일 사진 상담과 기장 조정",
    "en": "Haircut Consultation with Reference Photo"
  },
  "en-dlg-sal-2": {
    "vi": "Cắt tỉa tóc mái, kiểm tra nhiệt độ nước gội và mát-xa da đầu",
    "ko": "샴푸실 수온 확인과 두피 마사지",
    "en": "Trimming Bangs & Checking Shampoo Water Temperature"
  },
  "en-dlg-sal-3": {
    "vi": "Tư vấn màu nhuộm tự nhiên và hướng dẫn chăm sóc tóc tại nhà",
    "ko": "자연스러운 염색 컬러 상담과 홈케어 안내",
    "en": "Hair Coloring Consultation & Post-Color Care Tips"
  },
  "en-dlg-lost-1": {
    "vi": "Hỏi tìm ô thất lạc tại trung tâm tiếp nhận đồ thất lạc ga tàu điện ngầm",
    "ko": "지하철 분실물 센터 우산 습득 문의",
    "en": "Reporting Lost Umbrella at Subway Station Customer Center"
  },
  "en-dlg-lost-2": {
    "vi": "Viết đơn báo mất ví và khóa thẻ ngân hàng tại quầy thông tin du lịch",
    "ko": "관광지 안내소 지갑 분실 신고서 작성",
    "en": "Reporting Lost Wallet & Cancelling Bank Cards"
  },
  "en-dlg-lost-3": {
    "vi": "Xác minh danh tính chủ sở hữu và ký nhận lại thiết bị điện tử đã tìm thấy",
    "ko": "습득물 신원 확인과 물품 수령 서명",
    "en": "Proving Ownership & Claiming Stored Electronic Device"
  },
  "en-dlg-fit-1": {
    "vi": "Đăng ký thẻ hội viên phòng gym 3 tháng và sử dụng tủ đồ cá nhân",
    "ko": "헬스장 3개월 회원권 등록과 라커 이용",
    "en": "Gym 3-Month Membership & Locker Inquiry"
  },
  "en-dlg-fit-2": {
    "vi": "Hướng dẫn sử dụng máy chạy bộ và kẹp dừng khẩn cấp an toàn",
    "ko": "러닝머신 기구 사용법과 안전 정지 버튼",
    "en": "Treadmill Incline & Emergency Stop Safety Clip"
  },
  "en-dlg-fit-3": {
    "vi": "Đặt chỗ lớp Pilates theo nhóm và chính sách đổi lịch học",
    "ko": "그룹 필라테스 수업 예약과 수업 일정 변경",
    "en": "Booking Group Pilates Class & Cancellation Policy"
  },
  "en-dlg-lib-1": {
    "vi": "Làm thẻ thư viện thành phố và mượn sách",
    "ko": "시립도서관 회원증 발급과 도서 대출",
    "en": "Registering for Library Card & Borrowing Books"
  },
  "en-dlg-lib-2": {
    "vi": "Thuê thiết bị thuyết minh tự động tại bảo tàng và xem theo lộ trình",
    "ko": "국립박물관 오디오 가이드 대여와 관람 순서",
    "en": "Museum Audio Guide Rental & Chronological Viewing Route"
  },
  "en-dlg-lib-3": {
    "vi": "Quy định chụp ảnh và văn hóa tham quan tại triển lãm nghệ thuật đặc biệt",
    "ko": "특별 기획전 사진 촬영 규정과 관람 에티켓",
    "en": "Art Gallery Photo Etiquette & Using Free Lockers"
  },
  "en-dlg-car-1": {
    "vi": "Nhận xe thuê và mua bảo hiểm thân vỏ toàn diện",
    "ko": "렌터카 차량 인수와 완전 자차 보험",
    "en": "Rental Car Pickup & Collision Damage Waiver Insurance"
  },
  "en-dlg-car-2": {
    "vi": "Đổ đầy bình xăng không chì tại trạm xăng và tích điểm thẻ",
    "ko": "주유소 휘발유 가득 주유와 보너스 카드",
    "en": "Gas Station Refueling: Fill It Up with Unleaded"
  },
  "en-dlg-car-3": {
    "vi": "Kiểm tra bàn giao lại xe và thanh toán phí cầu đường cao tốc",
    "ko": "차량 반납 검사와 주행거리 최종 영수증",
    "en": "Car Return Inspection & Highway Toll Settlement"
  },
  "ko-dlg-hosp-1": {
    "vi": "Mua thuốc cảm tại hiệu thuốc",
    "ko": "약국에서 감기약 구매하기",
    "en": "Buying Cold Medicine at a Pharmacy"
  },
  "ko-dlg-hosp-2": {
    "vi": "Khám bệnh nội khoa và mô tả triệu chứng đau bụng",
    "ko": "내과 병원 접수와 진료 상담",
    "en": "Clinic Reception & Doctor Consultation"
  },
  "ko-dlg-hosp-3": {
    "vi": "Tư vấn dùng thuốc theo đơn và cảnh báo buồn ngủ",
    "ko": "처방전 복약 상담과 주의사항",
    "en": "Prescription Counseling & Precautions"
  },
  "ko-dlg-airp-1": {
    "vi": "Hỏi đường tại ga sân bay và tàu tốc hành",
    "ko": "공항철도 이용과 소요 시간 문의",
    "en": "Airport Railroad & Travel Time Inquiry"
  },
  "ko-dlg-airp-2": {
    "vi": "Làm thủ tục chuyến bay và ký gửi hành lý",
    "ko": "항공사 체크인 카운터와 수하물 위탁",
    "en": "Airline Check-in Counter & Baggage Drop"
  },
  "ko-dlg-airp-3": {
    "vi": "Phỏng vấn nhập cảnh và trả lời mục đích lưu trú",
    "ko": "입국심사와 체류 목적 질의응답",
    "en": "Immigration Interview & Stay Purpose"
  },
  "ko-dlg-stor-1": {
    "vi": "Mua đồ uống và thanh toán tại cửa hàng tiện lợi",
    "ko": "편의점에서 간단한 음료와 간식 구매",
    "en": "Buying Snacks & Drinks at a Convenience Store"
  },
  "ko-dlg-stor-2": {
    "vi": "Chọn kích cỡ và thử đồ trong phòng thay đồ ở cửa hàng quần áo",
    "ko": "의류 매장에서 사이즈와 피팅룸 이용",
    "en": "Trying Sizes in a Clothing Store"
  },
  "ko-dlg-stor-3": {
    "vi": "Yêu cầu đổi hoặc hoàn tiền sản phẩm kèm hóa đơn",
    "ko": "영수증 지참 후 제품 교환 및 환불",
    "en": "Product Exchange & Refund with Receipt"
  },
  "ko-dlg-cls-1": {
    "vi": "Mượn đồ dùng học tập từ bạn cùng bàn trong lớp",
    "ko": "교실에서 짝꿍과 학용품 나누기",
    "en": "Sharing School Supplies with a Desk Partner"
  },
  "ko-dlg-cls-2": {
    "vi": "Hỏi bài giáo viên và xác nhận hạn nộp bài luận",
    "ko": "선생님께 문제 질문과 숙제 기한 확인",
    "en": "Asking the Teacher Questions & Homework Deadline"
  },
  "ko-dlg-cls-3": {
    "vi": "Chuẩn bị thuyết trình nhóm và phân chia công việc",
    "ko": "조별 과제 역할 분담과 모임 일정 조율",
    "en": "Group Project Role Division & Meeting Schedule"
  },
  "ko-dlg-park-1": {
    "vi": "Mua vé trọn gói tại quầy vé công viên giải trí",
    "ko": "매표소 자유이용권 예매와 할인 안내",
    "en": "Ticket Counter & All-Day Pass Discount"
  },
  "ko-dlg-park-2": {
    "vi": "Thời gian chờ tàu lượn siêu tốc và quy tắc an toàn khi đi tàu",
    "ko": "인기 롤러코스터 대기 시간과 탑승 안전 수칙",
    "en": "Roller Coaster Wait Time & Boarding Safety Rules"
  },
  "ko-dlg-park-3": {
    "vi": "Bản đồ công viên giải trí, khu ẩm thực và tiện ích",
    "ko": "테마파크 내부 편의시설과 식음료 위치 안내",
    "en": "Theme Park Amenities & Food Court Navigation"
  },
  "ko-dlg-rest-1": {
    "vi": "Gọi món ăn trưa cho 2 người tại nhà hàng bình dân",
    "ko": "한식 분식점에서 기본 메뉴 주문하기",
    "en": "Ordering Snacks at a Korean Diner"
  },
  "ko-dlg-rest-2": {
    "vi": "Hỏi món gợi ý và yêu cầu chế độ ăn uống riêng",
    "ko": "대표 메뉴 추천과 추가 반찬 요청",
    "en": "Menu Recommendation & Extra Side Dishes"
  },
  "ko-dlg-rest-3": {
    "vi": "Yêu cầu hóa đơn và chia tiền thanh toán bằng thẻ",
    "ko": "식사 후 개별 분할 결제와 영수증 발급",
    "en": "Split Bill Payment & Receipt Issuance"
  },
  "ko-dlg-wed-1": {
    "vi": "Trao thiệp mời đám cưới và gửi lời chúc mừng",
    "ko": "청첩장 전달과 결혼식 참석 약속",
    "en": "Handing Wedding Invitation & RSVP"
  },
  "ko-dlg-wed-2": {
    "vi": "Bàn đón tiếp tiệc cưới và nghi thức gửi quà chúc mừng",
    "ko": "예식장 축의금 전달과 식권 수령 예절",
    "en": "Congratulatory Gift Envelope & Meal Ticket Etiquette"
  },
  "ko-dlg-wed-3": {
    "vi": "Gửi lời chúc phúc chân thành đến cô dâu và chú rể",
    "ko": "신랑·신부와 덕담 나누기 및 하객 인사",
    "en": "Warm Wishes to Newlyweds & Guest Greeting"
  },
  "ko-dlg-hot-1": {
    "vi": "Nhận phòng khách sạn và nhận thẻ từ phòng",
    "ko": "호텔 체크인과 객실 카드키 수령",
    "en": "Hotel Check-in & Room Key Card"
  },
  "ko-dlg-hot-2": {
    "vi": "Yêu cầu thêm đồ dùng tiện nghi và trả phòng trễ",
    "ko": "객실 편의용품 추가 요청과 레이트 체크아웃",
    "en": "Requesting Extra Amenities & Late Checkout"
  },
  "ko-dlg-hot-3": {
    "vi": "Thanh toán minibar và đặt xe buýt đưa đón sân bay",
    "ko": "미니바 정산과 공항 셔틀버스 예약",
    "en": "Mini-bar Settlement & Airport Shuttle Booking"
  },
  "ko-dlg-tr-1": {
    "vi": "Nạp tiền thẻ giao thông tàu điện ngầm và tìm lối ra",
    "ko": "지하철 교통카드 충전과 출구 찾기",
    "en": "Recharging Transit Card & Finding Subway Exit"
  },
  "ko-dlg-tr-2": {
    "vi": "Đi taxi, chỉ dẫn điểm đến và thanh toán cước",
    "ko": "택시 탑승과 목적지 및 결제 안내",
    "en": "Taking a Taxi, Giving Directions & Payment"
  },
  "ko-dlg-tr-3": {
    "vi": "Chuyển tàu cao tốc và đổi chỗ ngồi",
    "ko": "고속철도 KTX 환승과 열차표 변경",
    "en": "KTX High-Speed Rail Transfer & Ticket Modification"
  },
  "ko-dlg-bnk-1": {
    "vi": "Đổi ngoại tệ tại quầy ngân hàng và ưu đãi tỷ giá",
    "ko": "은행 창구 외화 환전과 환율 우대",
    "en": "Currency Exchange & Preferred Exchange Rate"
  },
  "ko-dlg-bnk-2": {
    "vi": "Mở tài khoản thanh toán và phát hành thẻ ghi nợ",
    "ko": "외국인등록증으로 입출금 통장과 체크카드 개설",
    "en": "Opening Checking Account & Debit Card with Alien Card"
  },
  "ko-dlg-bnk-3": {
    "vi": "Đăng ký chuyển tiền quốc tế và kiểm tra mã SWIFT",
    "ko": "해외 송금 신청과 SWIFT 코드 확인",
    "en": "International Wire Transfer & SWIFT Code Verification"
  },
  "ko-dlg-post-1": {
    "vi": "Mua tem bưu chính và gửi thư bảo đảm",
    "ko": "우체국 우표 구매와 등기 우편 접수",
    "en": "Buying Stamps & Domestic Registered Mail"
  },
  "ko-dlg-post-2": {
    "vi": "Đóng gói thùng bưu kiện và dán nhãn hàng dễ vỡ",
    "ko": "택배 상자 포장과 완충재 사용",
    "en": "Packing Parcel Box & Counter Weighing"
  },
  "ko-dlg-post-3": {
    "vi": "Viết tờ khai hải quan chuyển phát nhanh quốc tế và gửi hàng",
    "ko": "국제특송 EMS 세관 신고서 작성과 발송",
    "en": "International Express EMS Customs Declaration"
  },
  "ko-dlg-hsg-1": {
    "vi": "Hỏi thuê phòng trọ một phòng tại văn phòng môi giới bất động sản",
    "ko": "부동산 중개업소 원룸 월세 문의",
    "en": "Real Estate Studio Rental Inquiry & Terms"
  },
  "ko-dlg-hsg-2": {
    "vi": "Báo hỏng bình nóng lạnh/nồi hơi và nhờ chủ nhà sửa chữa",
    "ko": "보일러 온수 고장과 집주인 수리 요청",
    "en": "Boiler Heating Malfunction & Landlord Repair Request"
  },
  "ko-dlg-hsg-3": {
    "vi": "Thông báo hết hạn hợp đồng thuê và hoàn trả tiền đặt cọc",
    "ko": "전세계약 만료와 보증금 반환 합의",
    "en": "Lease Expiration & Deposit Refund Agreement"
  },
  "ko-dlg-pub-1": {
    "vi": "Đăng ký chuyển đến và khai báo thay đổi nơi cư trú tại trung tâm hành chính",
    "ko": "주민센터 전입신고와 체류지 변경 접수",
    "en": "Reporting Address Change at Community Center"
  },
  "ko-dlg-pub-2": {
    "vi": "Nộp đơn xin gia hạn thời gian lưu trú tại Văn phòng Quản lý Xuất nhập cảnh",
    "ko": "출입국외국인청 체류 기간 연장 신청",
    "en": "Immigration Office: Extension of Stay Application"
  },
  "ko-dlg-pub-3": {
    "vi": "Cấp giấy tờ tại ki-ốt tự phục vụ và xác thực danh tính",
    "ko": "무인민원발급기 서류 발급과 본인인증",
    "en": "Civil Certificate Kiosk & Identity Verification"
  },
  "ko-dlg-wrk-1": {
    "vi": "Giới thiệu nhân viên mới vào ngày đầu đi làm và định hướng công việc",
    "ko": "신입사원 첫 출근 팀 소개와 오리엔테이션",
    "en": "New Team Member Introduction & Office Tour"
  },
  "ko-dlg-wrk-2": {
    "vi": "Họp tiến độ sprint hàng tuần và báo cáo tiến độ dự án",
    "ko": "주간 스프린트 회의와 프로젝트 진척 보고",
    "en": "Weekly Sprint Meeting & Progress Report"
  },
  "ko-dlg-wrk-3": {
    "vi": "Phối hợp lịch trình hợp tác giữa các phòng ban và yêu cầu hỗ trợ",
    "ko": "부서 간 협업 일정 조율과 업무 협조 요청",
    "en": "Cross-Department Collaboration & Schedule Negotiation"
  },
  "ko-dlg-sal-1": {
    "vi": "Tư vấn kiểu tóc bằng ảnh mẫu và điều chỉnh độ dài",
    "ko": "헤어 스타일 사진 상담과 기장 조정",
    "en": "Hairstyle Photo Consultation & Length Adjustment"
  },
  "ko-dlg-sal-2": {
    "vi": "Cắt tỉa tóc mái, kiểm tra nhiệt độ nước gội và mát-xa da đầu",
    "ko": "샴푸실 수온 확인과 두피 마사지",
    "en": "Shampoo Water Temperature & Scalp Massage"
  },
  "ko-dlg-sal-3": {
    "vi": "Tư vấn màu nhuộm tự nhiên và hướng dẫn chăm sóc tóc tại nhà",
    "ko": "자연스러운 염색 컬러 상담과 홈케어 안내",
    "en": "Natural Hair Dye Consultation & Home Care"
  },
  "ko-dlg-lost-1": {
    "vi": "Hỏi tìm ô thất lạc tại trung tâm tiếp nhận đồ thất lạc ga tàu điện ngầm",
    "ko": "지하철 분실물 센터 우산 습득 문의",
    "en": "Inquiring Lost Umbrella at Subway Customer Center"
  },
  "ko-dlg-lost-2": {
    "vi": "Viết đơn báo mất ví và khóa thẻ ngân hàng tại quầy thông tin du lịch",
    "ko": "관광지 안내소 지갑 분실 신고서 작성",
    "en": "Filing Lost Wallet Report at Tourist Info Center"
  },
  "ko-dlg-lost-3": {
    "vi": "Xác minh danh tính chủ sở hữu và ký nhận lại thiết bị điện tử đã tìm thấy",
    "ko": "습득물 신원 확인과 물품 수령 서명",
    "en": "Verifying Identity & Claiming Found Property"
  },
  "ko-dlg-fit-1": {
    "vi": "Đăng ký thẻ hội viên phòng gym 3 tháng và sử dụng tủ đồ cá nhân",
    "ko": "헬스장 3개월 회원권 등록과 라커 이용",
    "en": "Gym Membership Registration & Locker Rental"
  },
  "ko-dlg-fit-2": {
    "vi": "Hướng dẫn sử dụng máy chạy bộ và kẹp dừng khẩn cấp an toàn",
    "ko": "러닝머신 기구 사용법과 안전 정지 버튼",
    "en": "Treadmill Usage & Emergency Stop Button"
  },
  "ko-dlg-fit-3": {
    "vi": "Đặt chỗ lớp Pilates theo nhóm và chính sách đổi lịch học",
    "ko": "그룹 필라테스 수업 예약과 수업 일정 변경",
    "en": "Group Pilates Class Booking & Schedule Reschedule"
  },
  "ko-dlg-lib-1": {
    "vi": "Làm thẻ thư viện thành phố và mượn sách",
    "ko": "시립도서관 회원증 발급과 도서 대출",
    "en": "Issuing Library Card & Borrowing Books"
  },
  "ko-dlg-lib-2": {
    "vi": "Thuê thiết bị thuyết minh tự động tại bảo tàng và xem theo lộ trình",
    "ko": "국립박물관 오디오 가이드 대여와 관람 순서",
    "en": "Museum Audio Guide Rental & Exhibition Route"
  },
  "ko-dlg-lib-3": {
    "vi": "Quy định chụp ảnh và văn hóa tham quan tại triển lãm nghệ thuật đặc biệt",
    "ko": "특별 기획전 사진 촬영 규정과 관람 에티켓",
    "en": "Special Exhibition Photography Policy & Etiquette"
  },
  "ko-dlg-car-1": {
    "vi": "Nhận xe thuê và mua bảo hiểm thân vỏ toàn diện",
    "ko": "렌터카 차량 인수와 완전 자차 보험",
    "en": "Car Rental Pickup & Full Damage Insurance"
  },
  "ko-dlg-car-2": {
    "vi": "Đổ đầy bình xăng không chì tại trạm xăng và tích điểm thẻ",
    "ko": "주유소 휘발유 가득 주유와 보너스 카드",
    "en": "Refueling Gasoline at Gas Station & Points Card"
  },
  "ko-dlg-car-3": {
    "vi": "Kiểm tra bàn giao lại xe và thanh toán phí cầu đường cao tốc",
    "ko": "차량 반납 검사와 주행거리 최종 영수증",
    "en": "Vehicle Return Inspection & Mileage Final Receipt"
  }
};

export const CATEGORIES_I18N = {
  "hospital": {
    "vi": {
      "name": "Bệnh viện & Nhà thuốc",
      "landmark": "Viện Y học Johns Hopkins Toàn cầu",
      "phases": [
        "Bàn tiếp đón",
        "Khu khám ngoại trú",
        "Nhà thuốc kỹ thuật số",
        "Khu hồi sức tích cực",
        "Hoàn thành trung tâm y tế"
      ]
    },
    "ko": {
      "name": "병원·약국",
      "landmark": "존스홉킨스 글로벌 메디컬 허브",
      "phases": [
        "접수 데스크",
        "외래 진료동",
        "디지털 약국",
        "중환자 집중케어",
        "메디컬 허브 완공"
      ]
    },
    "en": {
      "name": "Hospital & Pharmacy",
      "landmark": "Johns Hopkins Global Medical Hub",
      "phases": [
        "Reception Desk",
        "Outpatient Wing",
        "Digital Pharmacy",
        "Intensive Care Bay",
        "Medical Hub Complete"
      ]
    }
  },
  "airport": {
    "vi": {
      "name": "Sân bay & Xuất nhập cảnh",
      "landmark": "Cửa ngõ Bầu trời JFK & Heathrow",
      "phases": [
        "Đường băng cơ sở",
        "Sảnh làm thủ tục",
        "Băng chuyền hành lý",
        "Cửa xuất nhập cảnh",
        "Khai trương trung tâm bầu trời"
      ]
    },
    "ko": {
      "name": "공항·입국",
      "landmark": "JFK & 히드로 스카이 게이트웨이",
      "phases": [
        "활주로 기초",
        "체크인 콘코스",
        "수하물 벨트",
        "출입국 심사 게이트",
        "스카이 허브 그랜드 오픈"
      ]
    },
    "en": {
      "name": "Airport & Immigration",
      "landmark": "JFK & Heathrow Sky Gateway",
      "phases": [
        "Runway Base",
        "Check-in Concourse",
        "Baggage Loop",
        "Immigration Gate",
        "Sky Hub Grand Open"
      ]
    }
  },
  "store": {
    "vi": {
      "name": "Cửa hàng & Mua sắm",
      "landmark": "Quảng trường Mua sắm Đại lộ số 5",
      "phases": [
        "Nền tảng bán lẻ",
        "Lối đi trưng bày thông minh",
        "Bàn thu ngân hiện đại",
        "Quảng trường khách hàng",
        "Hoàn thành quảng trường"
      ]
    },
    "ko": {
      "name": "상점·쇼핑",
      "landmark": "5번가 그린 마켓 플라자",
      "phases": [
        "상점 기초",
        "스마트 진열 복도",
        "결제 콘솔",
        "고객 광장",
        "플라자 완공"
      ]
    },
    "en": {
      "name": "Store & Shopping",
      "landmark": "5th Avenue Green Market Plaza",
      "phases": [
        "Retail Plinth",
        "Smart Display Aisles",
        "Cashier Consoles",
        "Customer Plaza",
        "Plaza Complete"
      ]
    }
  },
  "classroom": {
    "vi": {
      "name": "Lớp học & Trường học",
      "landmark": "Học đường Oxford & Harvard",
      "phases": [
        "Sàn giảng đường",
        "Bảng tương tác thông minh",
        "Bục giảng hội thảo",
        "Kho lưu trữ nghiên cứu",
        "Hoàn thành học đường"
      ]
    },
    "ko": {
      "name": "교실·학교",
      "landmark": "옥스퍼드 & 하버드 아카데믹 홀",
      "phases": [
        "학술 기단",
        "인터랙티브 스마트보드",
        "세미나 강단",
        "연구 아카이브",
        "아카데믹 홀 완공"
      ]
    },
    "en": {
      "name": "Classroom & School",
      "landmark": "Oxford & Harvard Academic Hall",
      "phases": [
        "Foundation Floor",
        "Interactive Smartboard",
        "Seminar Dais",
        "Research Archives",
        "Academic Hall Complete"
      ]
    }
  },
  "amusement_park": {
    "vi": {
      "name": "Công viên giải trí",
      "landmark": "Công viên Chủ đề Kỳ quan Orlando",
      "phases": [
        "Nền móng công viên",
        "Đường ray trò chơi",
        "Đại lộ diễu hành",
        "Quầy vé nhanh",
        "Khai mạc đại kỳ quan"
      ]
    },
    "ko": {
      "name": "놀이공원",
      "landmark": "올랜도 원더랜드 테마파크",
      "phases": [
        "공원 기단",
        "어트랙션 레일",
        "퍼레이드 대로",
        "익스프레스 매표소",
        "원더랜드 그랜드 오픈"
      ]
    },
    "en": {
      "name": "Amusement Park",
      "landmark": "Orlando Wonderland Theme Park",
      "phases": [
        "Park Foundation",
        "Attraction Rail",
        "Parade Boulevard",
        "Express Ticketing",
        "Wonderland Grand Opening"
      ]
    }
  },
  "restaurant": {
    "vi": {
      "name": "Nhà hàng & Ẩm thực",
      "landmark": "Bistro Ẩm thực Thế giới Sao Michelin",
      "phases": [
        "Khu bếp cơ sở",
        "Trạm chuẩn bị của bếp trưởng",
        "Quầy điều phối gọi món",
        "Đại sảnh dùng bữa",
        "Hoàn thành Bistro ẩm thực"
      ]
    },
    "ko": {
      "name": "식당·주문",
      "landmark": "미슐랭 스타 월드 고메 비스트로",
      "phases": [
        "키친 기초",
        "셰프 조리대",
        "주문 콘솔",
        "다이닝 홀",
        "비스트로 완공"
      ]
    },
    "en": {
      "name": "Restaurant & Dining",
      "landmark": "Michelin Star World Gourmet Bistro",
      "phases": [
        "Kitchen Base",
        "Chef Prep Station",
        "Order Console",
        "Dining Hall",
        "Bistro Complete"
      ]
    }
  },
  "wedding": {
    "vi": {
      "name": "Hôn lễ & Nghi thức",
      "landmark": "Thánh đường Hôn lễ St. Paul",
      "phases": [
        "Nền giáo đường",
        "Vòm hoa lễ đường",
        "Hệ thống âm thanh đàn ống",
        "Đại sảnh tiệc cưới",
        "Hoàn thành thánh đường"
      ]
    },
    "ko": {
      "name": "결혼식·문화예절",
      "landmark": "세인트 폴 그랜드 웨딩 채플",
      "phases": [
        "채플 기초",
        "버진로드 플라워 아치",
        "파이프 오르간 음향",
        "연회 리셉션 홀",
        "채플 완공"
      ]
    },
    "en": {
      "name": "Wedding & Etiquette",
      "landmark": "St. Paul Grand Nuptial Chapel",
      "phases": [
        "Chapel Base",
        "Aisle Floral Arch",
        "Pipe Organ Acoustic",
        "Banquet Reception",
        "Chapel Complete"
      ]
    }
  },
  "hotel": {
    "vi": {
      "name": "Khách sạn & Lưu trú",
      "landmark": "Khu nghỉ dưỡng Cao cấp Ritz-Carlton Eco",
      "phases": [
        "Sảnh đón tiếp",
        "Dãy phòng hạng sang",
        "Hồ bơi vô cực",
        "Phòng chờ chân mây",
        "Hoàn thành khu nghỉ dưỡng"
      ]
    },
    "ko": {
      "name": "호텔·숙박",
      "landmark": "리츠칼튼 에코 그랜드 리조트",
      "phases": [
        "로비 바닥",
        "스위트룸 윙",
        "인피니티 풀",
        "스카이 라운지",
        "그랜드 리조트 완공"
      ]
    },
    "en": {
      "name": "Hotel & Lodging",
      "landmark": "Ritz-Carlton Eco Grand Resort",
      "phases": [
        "Lobby Floor",
        "Suite Room Wing",
        "Infinity Pool",
        "Sky Lounge",
        "Grand Resort Complete"
      ]
    }
  },
  "transport": {
    "vi": {
      "name": "Giao thông & Chỉ đường",
      "landmark": "Đầu mối Trung chuyển Metro Grand Central",
      "phases": [
        "Nền ke ga",
        "Mạng lưới đường ray",
        "Cửa xoay soát vé",
        "Đại sảnh trung tâm",
        "Hoàn thành đầu mối metro"
      ]
    },
    "ko": {
      "name": "대중교통·길찾기",
      "landmark": "그랜드 센트럴 메트로 트랜짓 허브",
      "phases": [
        "플랫폼 기초",
        "철도망 결구",
        "교통 개찰구",
        "그랜드 콘코스",
        "트랜짓 허브 완공"
      ]
    },
    "en": {
      "name": "Transit & Directions",
      "landmark": "Grand Central Metro Transit Hub",
      "phases": [
        "Platform Base",
        "Rail Network",
        "Transit Turnstiles",
        "Grand Concourse",
        "Transit Hub Complete"
      ]
    }
  },
  "bank": {
    "vi": {
      "name": "Ngân hàng & Tài chính",
      "landmark": "Ngân hàng Toàn cầu & FinTech Wall Street",
      "phases": [
        "Hầm ngầm kiên cố",
        "Quầy giao dịch tài chính",
        "Máy chủ FinTech cốt lõi",
        "Phòng tư vấn tài chính riêng",
        "Hoàn thành tháp Wall Street"
      ]
    },
    "ko": {
      "name": "은행·금융",
      "landmark": "월스트리트 핀테크 & 글로벌 뱅크",
      "phases": [
        "금고 암반",
        "환전 창구",
        "핀테크 서버 코어",
        "프라이빗 상담실",
        "월스트리트 타워 완공"
      ]
    },
    "en": {
      "name": "Bank & Finance",
      "landmark": "Wall Street FinTech & Global Bank",
      "phases": [
        "Vault Bedrock",
        "Exchange Counter",
        "FinTech Server Core",
        "Private Advisory",
        "Wall St Tower Complete"
      ]
    }
  },
  "post_office": {
    "vi": {
      "name": "Bưu điện & Bưu phẩm",
      "landmark": "Đầu mối Chuyển phát Quốc tế Toàn cầu",
      "phases": [
        "Căn cứ hậu cần",
        "Dây chuyền quét mã vạch",
        "Băng tải thư hàng không",
        "Khu tiếp nhận bưu gửi",
        "Hoàn thành đầu mối chuyển phát"
      ]
    },
    "ko": {
      "name": "우체국·택배",
      "landmark": "유니버설 글로벌 익스프레스 허브",
      "phases": [
        "물류 기단",
        "바코드 스캐너 라인",
        "항공 우편 컨베이어",
        "고객 픽업 창구",
        "익스프레스 허브 완공"
      ]
    },
    "en": {
      "name": "Post Office & Parcel",
      "landmark": "Universal Global Express Hub",
      "phases": [
        "Logistics Base",
        "Barcode Scanner Line",
        "Air Mail Conveyor",
        "Customer Pick-up",
        "Express Hub Complete"
      ]
    }
  },
  "housing": {
    "vi": {
      "name": "Nhà ở & Cho thuê",
      "landmark": "Khu Căn hộ Sinh thái Manhattan Green",
      "phases": [
        "Móng khu căn hộ",
        "Lớp ốp tường sinh thái",
        "Hệ thống nhà thông minh",
        "Vườn cảnh quan trên mái",
        "Hoàn thành khu căn hộ"
      ]
    },
    "ko": {
      "name": "부동산·주거생활",
      "landmark": "맨해튼 그린 에코 레지던스",
      "phases": [
        "주거 기초",
        "친환경 외장재",
        "스마트홈 코어",
        "옥상 정원",
        "레지던스 완공"
      ]
    },
    "en": {
      "name": "Housing & Rentals",
      "landmark": "Manhattan Green Eco Residence",
      "phases": [
        "Residential Base",
        "Eco Exterior Cladding",
        "Smart Home Core",
        "Rooftop Garden",
        "Residence Complete"
      ]
    }
  },
  "public_office": {
    "vi": {
      "name": "Cơ quan Công quyền & Hành chính",
      "landmark": "Trung tâm Quốc tế & Dịch vụ Công Capitol",
      "phases": [
        "Nền tảng trung tâm",
        "Quầy thủ tục công",
        "Ki-ốt tài liệu tự động",
        "Hội trường hội đồng công chúng",
        "Hoàn thành trung tâm dịch vụ công"
      ]
    },
    "ko": {
      "name": "관공서·이민행정",
      "landmark": "캐피톨 시빅 & 인터내셔널 센터",
      "phases": [
        "시민 기단",
        "민원 창구",
        "문서 키오스크",
        "공공 의회 홀",
        "시빅 센터 완공"
      ]
    },
    "en": {
      "name": "Public & Immigration",
      "landmark": "Capitol Civic & International Center",
      "phases": [
        "Civic Plinth",
        "Service Counters",
        "Document Kiosk",
        "Public Council Chamber",
        "Civic Center Complete"
      ]
    }
  },
  "workplace": {
    "vi": {
      "name": "Nơi làm việc & Công sở",
      "landmark": "Tháp Công nghệ Toàn cầu Thung lũng Silicon",
      "phases": [
        "Móng tháp công nghệ",
        "Phòng chờ làm việc chung",
        "Phòng họp trực tuyến toàn cầu",
        "Phòng thí nghiệm đám mây",
        "Hoàn thành tháp công nghệ"
      ]
    },
    "ko": {
      "name": "직장·비즈니스",
      "landmark": "실리콘밸리 글로벌 테크 타워",
      "phases": [
        "타워 기초",
        "코워킹 라운지",
        "원격 화상회의 스위트",
        "클라우드 이노베이션 랩",
        "테크 타워 완공"
      ]
    },
    "en": {
      "name": "Workplace & Office",
      "landmark": "Silicon Valley Global Tech Tower",
      "phases": [
        "Tower Base",
        "Coworking Lounge",
        "Teleconference Suite",
        "Cloud Innovation Lab",
        "Tech Tower Complete"
      ]
    }
  },
  "salon": {
    "vi": {
      "name": "Tiệm làm tóc & Chăm sóc tóc",
      "landmark": "Studio Phong cách Phố Bond London",
      "phases": [
        "Nền tảng studio",
        "Khu bàn gương tạo mẫu",
        "Khu gội đầu thư giãn",
        "Quầy pha màu thời trang",
        "Hoàn thành studio tạo mẫu"
      ]
    },
    "ko": {
      "name": "미용실·헤어",
      "landmark": "본드 스트리트 런던 스타일 스튜디오",
      "phases": [
        "살롱 기초",
        "스타일링 미러 스테이션",
        "샴푸 릴랙스 존",
        "컬러 디자인 바",
        "스튜디오 완공"
      ]
    },
    "en": {
      "name": "Salon & Styling",
      "landmark": "Bond Street London Style Studio",
      "phases": [
        "Salon Base",
        "Styling Mirror Station",
        "Shampoo Relax Zone",
        "Color Design Bar",
        "Studio Complete"
      ]
    }
  },
  "lost_found": {
    "vi": {
      "name": "Đồ thất lạc & Hỗ trợ",
      "landmark": "Trung tâm Tiếp nhận Đồ thất lạc Đô thị",
      "phases": [
        "Nền tảng tiếp nhận",
        "Tủ khóa bảo mật thông minh",
        "Bàn đăng ký thông tin",
        "Phòng trao trả đồ",
        "Hoàn thành trung tâm"
      ]
    },
    "ko": {
      "name": "분실물·도움요청",
      "landmark": "메트로폴리탄 케어 & 분실물 보관소",
      "phases": [
        "보관소 기초",
        "스마트 보안 라커",
        "접수 등록 데스크",
        "반환 라운지",
        "보관소 완공"
      ]
    },
    "en": {
      "name": "Lost & Found",
      "landmark": "Metropolitan Care & Found Sanctuary",
      "phases": [
        "Care Foundation",
        "Smart Security Lockers",
        "Registration Desk",
        "Return Lounge",
        "Sanctuary Complete"
      ]
    }
  },
  "fitness": {
    "vi": {
      "name": "Thể hình & Sức khỏe",
      "landmark": "Khu Phức hợp Thể thao & Sức khỏe Olympic",
      "phases": [
        "Sàn phòng gym",
        "Đường chạy Cardio",
        "Khu tạ chuyên sâu",
        "Khu tủ đồ cao cấp",
        "Hoàn thành khu phức hợp"
      ]
    },
    "ko": {
      "name": "체육관·피트니스",
      "landmark": "올림픽 월드 웰니스 콤플렉스",
      "phases": [
        "체육관 바닥",
        "유산소 트랙 라인",
        "파워 웨이트 구역",
        "라커 스위트",
        "스포츠 콤플렉스 완공"
      ]
    },
    "en": {
      "name": "Fitness & Wellness",
      "landmark": "Olympic World Wellness Complex",
      "phases": [
        "Gym Floor",
        "Cardio Track Lanes",
        "Power Weight Area",
        "Locker Suite",
        "Sports Complex Complete"
      ]
    }
  },
  "library_museum": {
    "vi": {
      "name": "Thư viện & Bảo tàng",
      "landmark": "Bảo tàng Anh & Kho lưu trữ Tri thức",
      "phases": [
        "Nền tảng bảo tàng",
        "Tủ trưng bày hiện vật",
        "Hầm kiểm soát nhiệt độ",
        "Phòng đọc kỹ thuật số",
        "Hoàn thành kho lưu trữ"
      ]
    },
    "ko": {
      "name": "도서관·박물관",
      "landmark": "대영 박물관 & 도서관 아카이브",
      "phases": [
        "박물관 기단",
        "유물 쇼케이스",
        "항온항습 수장고",
        "디지털 열람실",
        "아카이브 완공"
      ]
    },
    "en": {
      "name": "Library & Museum",
      "landmark": "British Museum & Library Archive",
      "phases": [
        "Museum Plinth",
        "Artifact Showcase",
        "Climate Vault",
        "Digital Reading Room",
        "Archive Complete"
      ]
    }
  },
  "car_rental": {
    "vi": {
      "name": "Thuê xe & Trạm xăng",
      "landmark": "Đội xe Di chuyển Xanh Toàn cầu",
      "phases": [
        "Nền tảng bãi xe",
        "Trụ sạc xe điện EV",
        "Ki-ốt hợp đồng tự động",
        "Làn kiểm tra an toàn",
        "Hoàn thành trung tâm xe xanh"
      ]
    },
    "ko": {
      "name": "렌터카·주유소",
      "landmark": "에코 그린 글로벌 모빌리티 플릿",
      "phases": [
        "차량 기단",
        "전기차 충전 도크",
        "모바일 계약 키오스크",
        "안전 점검 레인",
        "모빌리티 허브 완공"
      ]
    },
    "en": {
      "name": "Rental & Mobility",
      "landmark": "Eco Green Global Mobility Fleet",
      "phases": [
        "Fleet Plinth",
        "EV Charging Docks",
        "Mobile Contract Kiosk",
        "Inspection Lane",
        "Fleet Hub Complete"
      ]
    }
  }
};

export const KOREAN_LANDMARKS_I18N = {
  "hospital": {
    "vi": {
      "name": "Hiệu thuốc Trí tuệ Hyeminseo",
      "phases": [
        "Đặt đá móng",
        "Mái hiên bắt mạch",
        "Giá sách Đông Y Bảo Giám",
        "Phòng sắc thuốc Ondol",
        "Hoàn thành viện Hyemin"
      ]
    },
    "ko": {
      "name": "혜민서(惠民署) 지혜 약원",
      "phases": [
        "초석 다지기",
        "문진 처마",
        "동의보감 서가",
        "달임 온돌방",
        "혜민 완원"
      ]
    },
    "en": {
      "name": "Hyeminseo Wisdom Apothecary",
      "phases": [
        "Foundation Stone",
        "Diagnosis Eaves",
        "Dongui Bogam Archives",
        "Decoction Ondol Room",
        "Apothecary Complete"
      ]
    }
  },
  "airport": {
    "vi": {
      "name": "Bến thuyền Cửa ải & Lầu Phong lưu",
      "phases": [
        "Đá móng bến thuyền",
        "Cổng xuất hành",
        "Cột buồm thuận gió",
        "Lầu ngắm cảnh",
        "Hoàn thành đình nghìn dặm"
      ]
    },
    "ko": {
      "name": "관문(關門) 나루터와 풍류 누각",
      "phases": [
        "나루터 초석",
        "출도 관문",
        "순풍 돛대",
        "풍류 누각",
        "천리마루 완공"
      ]
    },
    "en": {
      "name": "Gateway Ferry & Pungnyu Pavilion",
      "phases": [
        "Ferry Plinth",
        "Departure Gate",
        "Fair Wind Mast",
        "Pungnyu Pavilion",
        "Pavilion Complete"
      ]
    }
  },
  "store": {
    "vi": {
      "name": "Phố chợ Truyền thống Yuk-uijeon",
      "phases": [
        "Đá tảng hàng quán",
        "Kèo lụa là",
        "Bàn cân đong chuẩn",
        "Mái hiên lồng đèn xanh đỏ",
        "Thịnh vượng phố chợ"
      ]
    },
    "ko": {
      "name": "육의전(六矣廛) 전통 저잣거리",
      "phases": [
        "상전 주춧돌",
        "비단 서까래",
        "되·말 계측대",
        "청사초롱 처마",
        "저잣거리 대성"
      ]
    },
    "en": {
      "name": "Yuk-uijeon Traditional Market Street",
      "phases": [
        "Merchant Plinth",
        "Silk Rafters",
        "Weights & Measures Bench",
        "Lantern Eaves",
        "Market Grand Opening"
      ]
    }
  },
  "classroom": {
    "vi": {
      "name": "Lớp học Myeongnyundang Thành Quân Quán",
      "phases": [
        "Nền giảng đường",
        "Xà gồ Myeongnyun",
        "Bàn nghiên bút mực",
        "Bục giảng sư phụ",
        "Hoàn thành đại học đường"
      ]
    },
    "ko": {
      "name": "성균관(成均館) 명륜당 글방",
      "phases": [
        "학사 기단",
        "명륜 대들보",
        "지필묵 서탁",
        "훈장 강론대",
        "대성지학 완공"
      ]
    },
    "en": {
      "name": "Sungkyunkwan Myeongnyundang Study Hall",
      "phases": [
        "Scholar Plinth",
        "Myeongnyun Beam",
        "Four Treasures Desk",
        "Master Lectern",
        "Study Hall Complete"
      ]
    }
  },
  "amusement_park": {
    "vi": {
      "name": "Sân khấu Lễ hội Namsadangpae",
      "phases": [
        "San nền sân chơi",
        "Cột đi dây Beona",
        "Sân khấu múa mặt nạ",
        "Mái che ngũ sắc",
        "Đại hội 신명놀이"
      ]
    },
    "ko": {
      "name": "남사당패 신명놀이 한마당",
      "phases": [
        "놀이마당 다지기",
        "버나 줄타기 기둥",
        "탈춤 무대",
        "오색 차양",
        "신명놀이 대향연"
      ]
    },
    "en": {
      "name": "Namsadangpae Festive Arena",
      "phases": [
        "Groundwork",
        "Tightrope Pole",
        "Mask Dance Stage",
        "Five-Color Canopy",
        "Festive Grand Gala"
      ]
    }
  },
  "restaurant": {
    "vi": {
      "name": "Viện Ẩm thực Hoàng gia Suragan",
      "phases": [
        "Bếp lò vạc lớn",
        "Sân chum vại sành",
        "Phòng bày mâm 7 món",
        "Sảnh ăn đan thanh",
        "Hoàn thành ngự thiện viện"
      ]
    },
    "ko": {
      "name": "수라간(水剌間) 궁중 미식원",
      "phases": [
        "가마솥 화덕",
        "옹기 장독대",
        "칠첩반상 찬마루",
        "단청 다이닝홀",
        "수라 진미각 완공"
      ]
    },
    "en": {
      "name": "Suragan Royal Gourmet Dining",
      "phases": [
        "Cauldron Hearth",
        "Earthenware Crock Terrace",
        "Seven-Dish Table",
        "Dancheong Dining Hall",
        "Royal Kitchen Complete"
      ]
    }
  },
  "wedding": {
    "vi": {
      "name": "Lễ đường Truyền thống Dongsimgyeol",
      "phases": [
        "Nền lễ đường",
        "Bàn nhạn gửi tình",
        "Cổng tơ hồng chỉ xanh",
        "Mái hiên trăm năm hạnh phúc",
        "Hoàn thành gia lễ đường"
      ]
    },
    "ko": {
      "name": "동심결(同心結) 전통 가례청",
      "phases": [
        "초례청 기단",
        "기러기 전안상",
        "청실홍실 아치",
        "백년가약 처마",
        "화합 가례청 완공"
      ]
    },
    "en": {
      "name": "Dongsimgyeol Traditional Nuptial Hall",
      "phases": [
        "Ceremony Plinth",
        "Wild Goose Gift Table",
        "Red & Blue Thread Arch",
        "Centennial Vow Eaves",
        "Nuptial Hall Complete"
      ]
    }
  },
  "hotel": {
    "vi": {
      "name": "Biệt thự Nhà cổ Hanok Mây Dừng",
      "phases": [
        "Đá kê móng đẽo gọt",
        "Cột gỗ thông",
        "Chấn song cửa giấy Hanji",
        "Hiên nghỉ mát Toetmaru",
        "Hoàn thành nhà cổ"
      ]
    },
    "ko": {
      "name": "구름 머무는 한옥 고택 별서",
      "phases": [
        "다듬돌 초석",
        "소나무 기둥",
        "창호지 문살",
        "툇마루 쉼터",
        "고택 별서 완공"
      ]
    },
    "en": {
      "name": "Cloud-Resting Historic Hanok Villa",
      "phases": [
        "Dressed Stone Plinth",
        "Pine Pillar",
        "Hanji Lattice Door",
        "Toetmaru Porch",
        "Hanok Villa Complete"
      ]
    }
  },
  "transport": {
    "vi": {
      "name": "Trạm Ngựa Dặm Xa Yeokcham",
      "phases": [
        "Làm đường dịch trạm",
        "Nơi đổi thẻ bài ngựa",
        "Chòi nghỉ lữ khách",
        "Mạng lưới khói lửa hiệu",
        "Hoàn thành trạm ngựa nghìn dặm"
      ]
    },
    "ko": {
      "name": "역참(驛站) 천리길 모빌리티 허브",
      "phases": [
        "역로 다지기",
        "마패 교환처",
        "나그네 쉼터",
        "봉수 통신망",
        "천리길 역참 완공"
      ]
    },
    "en": {
      "name": "Yeokcham Thousand-Mile Transit Hub",
      "phases": [
        "Roadbed Base",
        "Horse Token Station",
        "Traveler Pavilion",
        "Beacon Network",
        "Relay Hub Complete"
      ]
    }
  },
  "bank": {
    "vi": {
      "name": "Tín dụng Quán Sangpyeong Tongbo Hojo",
      "phases": [
        "Đá nền kho vàng",
        "Cửa then sắt kiên cố",
        "Bàn đổi tiền Sangpyeong",
        "Phòng sổ sách công minh",
        "Hoàn thành kho báu tín dụng"
      ]
    },
    "ko": {
      "name": "호조(戶曹) 상평통보 신용관",
      "phases": [
        "금고 암반석",
        "철제 빗장문",
        "상평 환전대",
        "공정 장부각",
        "신용 보물각 완공"
      ]
    },
    "en": {
      "name": "Hojo Sangpyeong Credit Treasury",
      "phases": [
        "Vault Bedrock",
        "Iron Bolt Gate",
        "Sangpyeong Exchange Desk",
        "Fair Ledger Pavilion",
        "Treasury Complete"
      ]
    }
  },
  "post_office": {
    "vi": {
      "name": "Trạm Thông tin Liên lạc Paball",
      "phases": [
        "Nền sàn bưu chính",
        "Hộp phân loại thư từ",
        "Bàn đóng dấu niêm phong",
        "Đường truyền tin nhanh",
        "Hoàn thành vạn lý viện"
      ]
    },
    "ko": {
      "name": "파발(擺撥) 통신 소통소",
      "phases": [
        "우편마루 기단",
        "서신 분류함",
        "봉인 날인대",
        "파발 쾌도",
        "소통 만리원 완공"
      ]
    },
    "en": {
      "name": "Pabal Rapid Courier Station",
      "phases": [
        "Post Floor Plinth",
        "Letter Sorting Rack",
        "Seal & Stamp Desk",
        "Express Courier Trail",
        "Station Complete"
      ]
    }
  },
  "housing": {
    "vi": {
      "name": "Nhà An cư Tựa núi Hướng sông",
      "phases": [
        "Đo đất phong thủy",
        "Kèo gỗ dẻ gai",
        "Tường đất sét cách nhiệt",
        "Ao sân trước",
        "Hoàn thành gian an cư"
      ]
    },
    "ko": {
      "name": "배산임수(背山臨水) 안식 사랑채",
      "phases": [
        "풍수 터다지기",
        "느티나무 대들보",
        "단열 황토벽",
        "마당 연못",
        "평온 안식채 완공"
      ]
    },
    "en": {
      "name": "Feng-Shui Peaceful Sarangchae Haven",
      "phases": [
        "Site Earthwork",
        "Zelkova Beam",
        "Loess Insulated Wall",
        "Courtyard Pond",
        "Haven Complete"
      ]
    }
  },
  "public_office": {
    "vi": {
      "name": "Công đường Quan lại Yêu Dân",
      "phases": [
        "Nền tảng công dân",
        "Lầu trống Sinmungo",
        "Sảnh tiếp dân rộng mở",
        "Mái hiên công minh chính đại",
        "Hoàn thành công đường"
      ]
    },
    "ko": {
      "name": "열린 애민(愛民) 목민관 청사",
      "phases": [
        "공민 기단",
        "신문고 루각",
        "열린 민원마루",
        "공명정대 처마",
        "애민 청사 완공"
      ]
    },
    "en": {
      "name": "Benevolent Civic Magistrate Hall",
      "phases": [
        "Civic Plinth",
        "Sinmungo Drum Tower",
        "Open Grievance Floor",
        "Integrity Eaves",
        "Hall Complete"
      ]
    }
  },
  "workplace": {
    "vi": {
      "name": "Học viện Quý Chương Các & Tập Hiền Điện",
      "phases": [
        "Đá móng học thuật",
        "Sàn tranh luận viện nghiên cứu",
        "Phòng đọc cổ thư",
        "Gian trưng bày phát minh",
        "Hoàn thành viện Tập Hiền"
      ]
    },
    "ko": {
      "name": "규장각(奎章閣) 집현전 학사관",
      "phases": [
        "집현 주춧돌",
        "토론 서원마루",
        "문헌 열람실",
        "발명품 전각",
        "규장각 집현관 완공"
      ]
    },
    "en": {
      "name": "Gyujanggak Jiphyeonjeon Academy",
      "phases": [
        "Scholarly Plinth",
        "Debate Forum",
        "Manuscript Reading Room",
        "Invention Pavilion",
        "Academy Complete"
      ]
    }
  },
  "salon": {
    "vi": {
      "name": "Xưởng Thẩm mỹ Điểm trang & Duyên dáng",
      "phases": [
        "Đá đặt bàn trang điểm",
        "Kệ trưng bày dầu hoa trà",
        "Phòng gương khảm xà cừ",
        "Phòng tơ lụa thắt vạt áo",
        "Hoàn thành xưởng thẩm mỹ"
      ]
    },
    "ko": {
      "name": "단장과 맵시의 미(美) 공방",
      "phases": [
        "경대 초석",
        "동백기름 진열대",
        "자개 거울실",
        "비단 옷고름방",
        "미(美) 공방 완공"
      ]
    },
    "en": {
      "name": "Artisan Beauty & Dressing Atelier",
      "phases": [
        "Vanity Plinth",
        "Camellia Oil Shelf",
        "Mother-of-Pearl Mirror Room",
        "Silk Ribbon Chamber",
        "Atelier Complete"
      ]
    }
  },
  "lost_found": {
    "vi": {
      "name": "Viện Tiếp nhận & Bảo quản Đồ thất lạc An tâm",
      "phases": [
        "Nền viện bảo quản",
        "Hộp cất giữ cẩn mật",
        "Cửa sổ đối chiếu nhân thân",
        "Bàn bàn giao an tâm",
        "Hoàn thành viện tương trợ"
      ]
    },
    "ko": {
      "name": "안심 신문고 유실물 보호소",
      "phases": [
        "보호소 기단",
        "정밀 보관함",
        "신원 확인창구",
        "안심 인도대",
        "상부상조 복원소"
      ]
    },
    "en": {
      "name": "Safe Sinmungo Lost & Found Haven",
      "phases": [
        "Shelter Plinth",
        "Secure Storage Lockers",
        "ID Verification Desk",
        "Safe Handover Table",
        "Haven Complete"
      ]
    }
  },
  "fitness": {
    "vi": {
      "name": "Võ đường Khí lực Sinh động Subakdo",
      "phases": [
        "Sàn luyện võ",
        "Giá kiếm gỗ và cung tên",
        "Bệ ngồi luyện đan điền",
        "Trường bắn cung khí phách",
        "Hoàn thành võ đường sinh động"
      ]
    },
    "ko": {
      "name": "수박도(手搏圖) 기운생동 무예관",
      "phases": [
        "연무장 마루",
        "목검·궁시 시렁",
        "단전호흡 좌대",
        "기백 활터",
        "기운생동 무예관"
      ]
    },
    "en": {
      "name": "Subakdo Dynamic Martial Arts Hall",
      "phases": [
        "Dojo Floor",
        "Wooden Sword & Bow Rack",
        "Danjeon Breathing Dais",
        "Archery Range",
        "Martial Hall Complete"
      ]
    }
  },
  "library_museum": {
    "vi": {
      "name": "Viện Văn hóa Quốc bảo Tàng Thư Các",
      "phases": [
        "Kè đá chống hỏa hoạn",
        "Hòm gỗ ngô đồng bảo quản",
        "Phòng trưng bày đặc biệt Huấn Dân Chính Âm",
        "Lầu đọc sách số",
        "Hoàn thành Tàng Thư Các"
      ]
    },
    "ko": {
      "name": "장서각(藏書閣) 국보 문화원",
      "phases": [
        "방화 석축",
        "오동나무 보관함",
        "훈민정음 특별실",
        "디지털 열람루",
        "장서각 대성"
      ]
    },
    "en": {
      "name": "Jangseogak National Cultural Archive",
      "phases": [
        "Firebreak Masonry",
        "Paulownia Storage Box",
        "Hunminjeongeum Chamber",
        "Digital Reading Tower",
        "Archive Complete"
      ]
    }
  },
  "car_rental": {
    "vi": {
      "name": "Trạm Xe & Ngựa Ngự Sử Thân thiện Môi trường",
      "phases": [
        "Đá nền trạm ngựa",
        "Trạm sạc xe ngựa điện",
        "Phòng bản đồ hành trình",
        "Khu kiểm tra an toàn",
        "Hoàn thành trạm xe di chuyển"
      ]
    },
    "ko": {
      "name": "어사마(御使馬) 친환경 마방",
      "phases": [
        "마방 초석",
        "전동마차 충전소",
        "여정 지도실",
        "안전 점검장",
        "모빌리티 마방 완공"
      ]
    },
    "en": {
      "name": "Eosama Eco Mobility Relay Post",
      "phases": [
        "Post Foundation",
        "EV Carriage Charging Station",
        "Journey Map Room",
        "Safety Inspection Lane",
        "Mobility Post Complete"
      ]
    }
  }
};

export const HUB_UI_TEXTS = {
  "vi": {
    "badge": "HỆ THỐNG GLOBAL ODYSSEY",
    "sub": "19 Cửa ngõ · 57 Chuyến bay",
    "title": "Hành trình 19 Cửa ngõ Hàng không Thế giới & Thẻ lên máy bay",
    "desc": "Du hành qua 19 đô thị lớn trên thế giới từ lúc cất cánh đến độ cao hành trình 30.000 ft. Thành thạo giao tiếp thực tế trôi chảy tại các cửa ngõ toàn cầu.",
    "k_badge": "HỆ THỐNG DI SẢN K-HERITAGE",
    "k_sub": "19 Điện các · 57 Hồi đàm thoại",
    "k_title": "19 Điện các Lầu Phong lưu Hanok Truyền thống & Cuộn thư Huấn Dân",
    "k_desc": "Từ đặt đá móng Hanok truyền thống đến tô vẽ đan thanh ngũ sắc, thành thạo tiếng Hàn chuẩn mực theo 19 tình huống thực tế và hoàn thiện mỹ học văn hóa.",
    "p1_title": "Chuyến bay Xuyên lục địa",
    "p1_desc": "Tiến bước từ đường băng cất cánh đến độ cao hành trình 30.000 ft",
    "p2_title": "Tăng tốc Dòng xiết",
    "p2_desc": "3 câu trả lời chính xác kích hoạt độ cao tăng tốc dòng xiết",
    "p3_title": "Thẻ lên máy bay Toàn cầu",
    "p3_desc": "Thu thập các mẫu câu đàm thoại bản xứ vào cẩm nang du hành",
    "p4_title": "Huy hiệu Cơ trưởng Toàn cầu",
    "p4_desc": "Hoàn thành tất cả 19 cửa ngõ để nhận chứng chỉ quốc tế",
    "kp1_title": "Kết cấu Hanok Truyền thống",
    "kp1_desc": "5 công đoạn kiến trúc từ đặt đá móng đến tô vẽ đan thanh ngũ sắc",
    "kp2_title": "Phong lưu & Giai điệu Hưng thịnh",
    "kp2_desc": "Hòa tấu đàn Gayageum, sáo Daegeum & thưởng đan thanh khi đúng 3 lần liên tiếp",
    "kp3_title": "Cuộn thư Lụa Huấn Dân",
    "kp3_desc": "Lưu giữ trọn đời các biểu đạt tôn kính, chuẩn mực vào đồ cảm thư họa",
    "kp4_title": "Ngọc ấn Hoa Ngự Sử",
    "kp4_desc": "Huy hiệu Đại danh nhân tiếng Hàn khi hoàn thành 19 điện các",
    "all_filter": "Tất cả Cửa ngõ",
    "k_all_filter": "Xem toàn bộ Điện các",
    "phase_prefix": "Giai đoạn",
    "k_phase_prefix": "Công đoạn thứ",
    "card_footer_badge": "Dấu mộc Thẻ lên máy bay",
    "k_card_footer_badge": "Sưu tập Cuộn thư Thư họa",
    "cta": "Bắt đầu Đàm thoại Chuyến bay →",
    "k_cta": "Học Đàm thoại & Xây Điện các →"
  },
  "ko": {
    "badge": "GLOBAL ODYSSEY SYSTEM",
    "sub": "19대 게이트웨이 · 57편 플라이트",
    "title": "Global Odyssey 19 World Flight Gateways & Boarding Pass",
    "desc": "이륙 활주로부터 30,000피트 순항 고도까지 전 세계 19대 글로벌 메트로폴리스를 누비며 생생한 실전 회화를 마스터하세요.",
    "k_badge": "K-HERITAGE SYSTEM",
    "k_sub": "19대 전각 · 57편 에피소드",
    "k_title": "아름다운 우리말 19대 한옥 풍류원 & 훈민 서화 두루마리",
    "k_desc": "전통 한옥의 기단 다지기부터 오색 단청 채색까지, 19대 실생활 상황별로 품격 있는 우리말을 익히고 문화의 미학을 완성하세요.",
    "p1_title": "대륙횡단 비행",
    "p1_desc": "이륙 활주로부터 30,000피트 순항 고도까지 단계별 상승",
    "p2_title": "제트기류 부스트",
    "p2_desc": "3연속 정답 시 제트기류 순풍 고도 돌입",
    "p3_title": "월드 보딩패스",
    "p3_desc": "원어민 실전 구어 표현을 여행 도감에 스탬프 수집",
    "p4_title": "글로벌 캡틴 윙",
    "p4_desc": "19대 게이트웨이 완주 시 수여되는 국제 인증 배지",
    "kp1_title": "전통 한옥 결구",
    "kp1_desc": "초석 다지기부터 오색 단청 채색까지 5단계 건축",
    "kp2_title": "풍류와 흥(興) 가락",
    "kp2_desc": "3연속 정답 시 가야금·대금 하모니 & 단청 보너스",
    "kp3_title": "훈민 비단 두루마리",
    "kp3_desc": "핵심 격식·존댓말 표현을 서화 도감에 평생 소장",
    "kp4_title": "어사화 옥인장",
    "kp4_desc": "19대 전각 완공 시 수여되는 우리말 최고 명인 배지",
    "all_filter": "전체 게이트웨이 보기",
    "k_all_filter": "전체 전각 보기",
    "phase_prefix": "Phase",
    "k_phase_prefix": "제",
    "card_footer_badge": "🎫 Boarding Pass Stamp",
    "k_card_footer_badge": "📜 서화 두루마리 소장",
    "cta": "Start Flight Dialogue →",
    "k_cta": "대화 학습 & 전각 축조 →"
  },
  "en": {
    "badge": "GLOBAL ODYSSEY SYSTEM",
    "sub": "19 Gateways · 57 Episodes",
    "title": "Global Odyssey 19 World Flight Gateways & Boarding Pass",
    "desc": "Navigate 19 world metropolises from takeoff to 30,000ft cruising altitude. Master fluent situational communication across global gateways.",
    "k_badge": "K-HERITAGE SYSTEM",
    "k_sub": "19 Pavilions · 57 Episodes",
    "k_title": "19 Traditional Hanok Pungnyu Pavilions & Hunmin Calligraphy Scrolls",
    "k_desc": "From laying the foundation stones of a traditional Hanok to coloring the five-color dancheong, master refined Korean across 19 everyday situations.",
    "p1_title": "Transcontinental Flight",
    "p1_desc": "Advance from takeoff roll to 30,000ft cruising orbit",
    "p2_title": "Jetstream Boost",
    "p2_desc": "3 accurate answers trigger jetstream tailwind altitude",
    "p3_title": "World Boarding Pass",
    "p3_desc": "Collect native spoken expressions into travel codex",
    "p4_title": "Global Captain Wings",
    "p4_desc": "Complete all 19 gateways for international certification",
    "kp1_title": "Traditional Hanok Architecture",
    "kp1_desc": "5-step construction from laying cornerstone to five-color dancheong",
    "kp2_title": "Pungnyu & Rhythm Harmony",
    "kp2_desc": "Gayageum & Daegeum melody with dancheong bonus on 3 consecutive correct answers",
    "kp3_title": "Hunmin Silk Scrolls",
    "kp3_desc": "Permanently preserve polite honorifics and core patterns in calligraphy codex",
    "kp4_title": "Royal Jade Seal",
    "kp4_desc": "Awarded upon completing all 19 pavilions as a Master of Korean Language",
    "all_filter": "All Gateways",
    "k_all_filter": "View All Pavilions",
    "phase_prefix": "Phase",
    "k_phase_prefix": "Stage",
    "card_footer_badge": "🎫 Boarding Pass Stamp",
    "k_card_footer_badge": "📜 Calligraphy Scroll Archive",
    "cta": "Start Flight Dialogue →",
    "k_cta": "Study Dialogue & Build Pavilion →"
  }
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
  const item = ALL_DIALOGUE_TITLES[dlgId];
  if (!item) return null;
  if (loc === "vi") return item.vi;
  if (loc === "ko") return item.ko;
  return item.en;
}

export function getSituationalBadge(site: string, locale?: string): string {
  const info = getSituationalCourseI18n(site, locale);
  return info?.badge || (site.includes("korean") ? "심야 사파이어 · 19대 실전 상황" : "실전 회화 · 19대 상황");
}

#!/usr/bin/env python3
"""
schema_120_vars.py
Canonical 120-variable country factual schema:
  - 20 core institutional & official-URL variables (already collected for 190 countries)
  - 100 concrete factual/numeric/regulatory variables (deadlines, rates, caps, laws, culture)
"""

CORE_20_VARS = (
    "name", "city", "currency", "emergency", "portal",
    "gov", "gov_url", "tax_id", "tax_org", "tax_url",
    "health", "health_url", "transit", "transit_url",
    "labor_org", "labor_url", "consumer_org", "consumer_url",
    "telecom", "pay",
)

URL_VARS = (
    "portal", "gov_url", "tax_url", "health_url",
    "transit_url", "labor_url", "consumer_url",
)

FACTUAL_100_VARS = {
    # Tax & Finance (15)
    "tax_residency_days": "세법상 거주자 판정 체류 일수 기준 (예: 연 183일 이상 / 실질거주 테스트)",
    "tax_rate_range": "개인소득세 누진세율 구간 (예: 14%~45% 또는 0% 비과세)",
    "tax_deadline": "연간 개인소득세 확정신고 법정 마감일 (예: 매년 4월 15일)",
    "vat_rate": "부가가치세(VAT/GST/판매세) 표준 및 경감세율 (예: 표준 19% · 생필품 7%)",
    "vat_refund_min": "단기 방문자 공항 면세(Tax-Free) 최소 구매액 (예: €50 이상 / 제도 없음)",
    "bank_open_req": "현지 은행 계좌 개설 필수 서류 (예: 여권·비자·거주등록증)",
    "remittance_rule": "외화 반출·해외 송금 신고 기준액 (예: 1회 $10,000 초과 시 신고)",
    "deposit_guarantee": "법정 예금자보호 한도 (예: 1인당 €100,000)",
    "pension_system": "법정 공적연금 명칭 및 근로자/사용자 부담률 (예: 각 9.3%)",
    "capital_gains_tax": "주식·금융투자 양도소득세율 및 비과세 한도 (예: 26.375%, 연 €1,000 공제)",
    "credit_bureau": "주요 공식 신용평가기관 명칭 (예: SCHUFA / Equifax·Experian)",
    "crypto_tax_rule": "가상자산(암호화폐) 과세 기준 (예: 1년 이상 보유 비과세 / 양도세 과세)",
    "local_tax_name": "지자체 지방세·주민세 명칭 및 부과 방식 (예: Council Tax / 주민세 10%)",
    "cash_limit_customs": "출입국 시 세관 자진신고 필수 현금 한도 (예: €10,000 이상)",
    "pension_refund_rule": "외국인 귀국 시 공적연금 반환 또는 한-현지 사회보장협정 여부",

    # Housing & Cost Saving (15)
    "deposit_cap": "법정 임대 보증금 상한 기준 (예: 냉세 3개월치 / 5주치 월세 / 관행상 1~2개월)",
    "rent_notice_period": "임대차 중도·만기 해지 사전 서면 통보 기한 (예: 퇴거 3개월 전)",
    "rent_increase_cap": "임대료 인상 상한 규정 (예: 3년 내 최대 15~20% / 물가지수 연동)",
    "broker_fee_rule": "부동산 중개수수료 부담 주체 및 상한 (예: 의뢰인(집주인) 부담 원칙)",
    "address_reg_deadline": "입국·이사 후 전입신고(거주지 등록) 법정 기한 (예: 14일 이내 / 신고제 없음)",
    "avg_1br_rent": "주요 도시 1베드룸 평균 월세 범위 (예: 월 €900~€1,500)",
    "mvno_avg_cost": "알뜰폰(MVNO) 무제한/대용량 월 평균 요금 (예: 월 €10~€20)",
    "transit_monthly_pass": "주요 도시 대중교통 월간 정기권 가격 (예: D-Ticket 월 €58)",
    "utility_avg_monthly": "1인 가구 월평균 전기·가스·수도 관리비 (예: 월 €150~€250)",
    "water_hardness": "수돗물 경도(석회질 수준) 및 정수 필요 여부 (예: 경수·석회질 높음)",
    "heating_fuel_type": "주거용 주 난방 방식 (예: 중앙가스라디에이터 / 히트펌프 / 전기난방)",
    "waste_fine": "쓰레기 분리배출 위반·무단투기 과태료 범위 (예: €50~€500)",
    "bottle_deposit_amt": "페트병·캔·유리병 재활용 보증금 금액 (예: 개당 €0.25 / 제도 없음)",
    "tv_license_fee": "공영방송 수신료 의무 부과 여부 및 금액 (예: 가구당 월 €18.36 / 없음)",
    "tenant_insurance_req": "세입자 배상책임·가재도구 보험 관행/의무 여부 (예: 필수 권장·법적 의무)",

    # Career & Labor (15)
    "min_wage": "법정 최저임금 기준 금액 (예: 시간당 €12.82)",
    "standard_workweek": "법정 표준 주당 근로시간 및 최대 한도 (예: 주 40시간, 최대 48시간)",
    "overtime_multiplier": "연장·야간·휴일근로 가산 수당 배율 (예: 1.25x~1.5x 또는 대체휴무)",
    "annual_leave_days": "법정 최소 유급 연차 일수 (예: 주 5일 기준 연 20~28일)",
    "probation_max": "법정 수습기간 최대 한도 (예: 최대 6개월)",
    "sick_leave_rule": "유급 병가 기준 및 의사 진단서 제출일 (예: 3일 초과 시 진단서)",
    "notice_dismissal": "해고 예고 법정 최소 기간 (예: 근속별 4주~7개월)",
    "work_permit_min_salary": "일반 취업비자 최소 연봉 하한선 (예: 연 €45,300 이상)",
    "student_work_hours": "유학생(학생비자) 합법 근로 허용 시간 (예: 주 20시간 / 연 140일)",
    "post_study_work_len": "현지 대학 졸업 후 구직 비자 체류 기간 (예: 18개월~3년)",
    "unemployment_benefit": "실업급여 수급 최소 가입기간 및 지급률 (예: 최근 30개월 중 12개월, 60%)",
    "maternity_leave_len": "법정 출산휴가 기간 및 급여 수준 (예: 14주 100% 지급)",
    "severance_pay_rule": "법정 퇴직금 제도 유무 및 산정 방식 (예: 법정 퇴직금 없음·해고보상금 적용)",
    "retirement_age": "법정 공적연금 수급 개시 연령 (예: 만 65~67세)",
    "union_density_note": "노조·산별협약(CBA) 적용 특성 (예: 업종별 산별협약 광범위 적용)",

    # Health & Safety (15)
    "public_health_copay": "공적 건강보험 외래·입원 본인부담 비율 (예: 외래 무료·약제비 10% 상한)",
    "gp_referral_rule": "전문의 진료 시 1차 주치의(GP) 의뢰서 필수 여부 (예: 필수 / 자유방문)",
    "ambulance_fee": "응급 구급차(Ambulance) 출동 비용 및 보험 적용 (예: 공보험 시 €10 본인부담)",
    "er_non_urgent_fee": "비응급 사유 응급실 방문 시 비용 부담 구조",
    "rx_validity_days": "의사 처방전 조제 유효기간 (예: 발행일로부터 28일)",
    "tap_water_safe": "수돗물 직접 음용 안전 여부 (예: 전국 음용 가능 / 생수 권장)",
    "vaccine_required": "입국·장기체류 시 필수 또는 권장 예방접종 (예: 황열·A형간염 등)",
    "non_urgent_hotline": "비응급 야간 의료상담 공식 핫라인 번호 (예: 116117 / 111)",
    "dental_coverage": "공적 보험의 치과·안과 급여 보장 범위 (예: 기본 검진만 보장, 크라운 비급여)",
    "mental_health_line": "공식 정신건강·위기상담 핫라인 번호 (예: 988 / 0800-1110111)",
    "pharmacy_hours": "일반 약국 영업시간 및 야간·휴일 당번약국 운영 방식",
    "sun_uv_risk": "연중 자외선 지수(UV) 및 기후 특이 주의사항",
    "endemic_risk": "지역별 주의 풍토병·모기·진드기 매개 질환 (예: TBE 진드기 뇌염 / 뎅기열)",
    "smoke_alarm_law": "주거지 화재경보기 설치 법적 의무 여부",
    "co_detector_law": "가스 보일러 주택 일산화탄소 감지기 설치 의무 여부",

    # Travel, Visa & Driving (15)
    "visa_free_days": "한국 여권 소지자 무비자 단기 체류 허용 일수 (예: 180일 중 90일)",
    "passport_validity_req": "입국 시 요구되는 여권 최소 잔여 유효기간 (예: 출국 예정일+3개월 / 6개월)",
    "e_gate_eligible": "한국 여권 공항 자동출입국심사(e-Gate) 이용 가능 여부",
    "idp_validity_len": "거주 시작 후 국제운전면허증 인정 기간 (예: 입국 후 6개월 이내)",
    "license_exchange_kr": "한국 운전면허증 현지 무시험 교환 가능 여부 (예: 상호인정 교환 가능)",
    "driving_side": "도로 주행 방향 (예: 우측통행 / 좌측통행)",
    "bac_limit": "음주운전 혈중알코올농도(BAC) 법정 단속 기준 (예: 0.05%, 초보 0.00%)",
    "speed_limit_urban": "도심·주택가 및 고속도로 기본 제한속도 (예: 도심 50km/h·스쿨존 30km/h)",
    "city_lez_rule": "도심 저배출구역(LEZ)·환경스티커·혼잡통행료 규정",
    "toll_system": "고속도로 통행료 부과 방식 (예: 무료 / 비네트 스티커 / 전자무정차 톨)",
    "airport_rail_cost": "대표 국제공항-도심 대중교통 이동 수단 및 편도 요금",
    "sim_registration_law": "선불·후불 유심 개통 시 여권/신분증 실명등록(KYC) 의무 여부",
    "drones_reg_limit": "드론 기체 등록 의무 중량 기준 (예: 250g 이상 또는 카메라 탑재 시)",
    "smoking_age": "담배 구매 법정 최소 연령 및 실내 흡연 규제",
    "drinking_age": "주류 구매·음주 법정 최소 연령 (예: 맥주 16세·증류주 18세 / 만 21세)",

    # Problem, Legal & Consumer (15)
    "police_non_urgent": "비응급 경찰 민원 신고 번호 (예: 110 / 101 / 311)",
    "small_claims_limit": "소액심판(Small Claims) 청구 가능 상한액",
    "cooling_off_days": "온라인·방문판매 법정 청약철회 기간 (예: 14일)",
    "statutory_warranty": "소비재 법정 최소 하자보증 기간 (예: 2년)",
    "quiet_hours": "공동주택·지자체 법정 야간 정숙시간 (예: 22:00~06:00, 일요일 종일)",
    "embassy_location": "주재국 대한민국 대사관/총영사관 소재 도시 및 긴급연락처 안내",
    "apostille_member": "아포스티유(Apostille) 협약 가입국 여부 (예: 가입국 — 전자아포스티유 인정)",
    "pet_quarantine_rule": "반려동물 입국 핵심 요건 (마이크로칩·광견병 항체가·계류 기간)",
    "sublet_law": "전대(서블릿) 허용 여부 및 집주인 사전 동의 규정",
    "work_permit_grace": "퇴사·실직 후 취업비자 체류 유예기간 (예: 60일 / 3개월)",
    "legal_aid_threshold": "외국인 무료 법률구조(Legal Aid) 지원 기관 및 이용 기준",
    "consumer_ombudsman": "금융·통신·소비자 무료 분쟁조정 옴부즈만 기구명",
    "lost_property_portal": "대중교통·지자체 공식 유실물 센터 안내",
    "fraud_hotline": "금융사기·보이스피싱·사이버범죄 공식 신고 번호/창구",
    "rental_escrow_org": "임대 보증금 법정 보호(에스크로) 제도 또는 기관",

    # Shopping, Energy & Daily Culture (10)
    "voltage_plug": "표준 가정용 전압 및 콘센트 플러그 규격 (예: 230V · Type F)",
    "power_freq": "표준 전력 주파수 (예: 50Hz / 60Hz)",
    "tipping_rule": "식당·택시·서비스 팁 문화 및 영수증 봉사료 기준 (예: 5~10% 반올림)",
    "sunday_shop_law": "일요일·공휴일 대형마트 및 상점 영업 제한 규정 (예: 일요일 전면 휴무)",
    "sales_tax_included": "매장 가격표의 부가세/판매세 포함 표시 여부 (예: 세금 포함 표시 / 별도 가산)",
    "import_duty_free_min": "개인 해외직구·국제소포 소액 관세 면제 한도",
    "food_date_labels": "식품 유통·소비기한 현지 표기 용어 (예: MHD / Best Before vs Use By)",
    "recycling_bins": "가정용 쓰레기·재활용 수거함 색상/분류 체계",
    "peak_elec_hours": "전기요금 피크·오프피크 시간대 구분 기준",
    "emergency_go_bag_risk": "해당 국가·지역 주요 자연재해 위험 유형 (예: 홍수·폭설 / 지진·태풍)",
}

ALL_120_VARS = CORE_20_VARS + tuple(FACTUAL_100_VARS.keys())
assert len(ALL_120_VARS) == 120, f"Expected 120 vars, got {len(ALL_120_VARS)}"

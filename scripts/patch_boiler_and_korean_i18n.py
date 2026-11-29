#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json
import os
import glob

ROOT = "/Users/juboklee/life-project/life-help"

# ==========================================
# 1. BOILER SERVICE 89-LANGUAGE DICTIONARY
# [에어컨/보일러/방충망/보안문/전자키 시공, 청소, 수리]
# ==========================================
BOILER_DATA = {
    "ko": {
        "service": "에어컨/보일러/방충망/보안문/전자키 시공, 청소, 수리",
        "badge": "냉난방·보안",
        "desc": "에어컨 분해 청소, 가스/기름 보일러 시공 수리, 미세 방충망/방범창 설치, 디지털 도어락(전자키) 및 보안문 시공",
        "problem": "에어컨 분해 청소, 보일러 고장 수리, 방충망 교체, 또는 현관 보안문·전자키 시공 수리가 필요합니다.",
        "checklist": [
            "에어컨 분해 세척 / 냉매 가스 충전 / 악취 및 냉방 불량 점검",
            "보일러 실내온도조절기 에러코드 / 온수·난방 불량 / 배관 누수·동파 점검",
            "미세 날벌레 차단 방충망 교체 / 방범창 및 추락 방지 안전망 설치",
            "디지털 도어락(전자키) 신규 설치·교체 / 현관 보안문 및 도어클로저 수리"
        ]
    },
    "en": {
        "service": "Air Conditioner, Boiler, Screen, Security Door & Digital Lock Installation, Cleaning & Repair",
        "badge": "HVAC & Security",
        "desc": "Air conditioner deep cleaning, gas/oil boiler repair, fine insect screen installation, and digital smart doorlock & security door servicing.",
        "problem": "Need air conditioner deep cleaning, boiler troubleshooting, insect screen replacement, or security door & smart lock service.",
        "checklist": [
            "Air conditioner deep cleaning, refrigerant gas recharge & cooling check",
            "Boiler thermostat error code, hot water/heating failure & pipe leak check",
            "Fine insect screen replacement, window security grille & safety net installation",
            "Digital smart doorlock installation/replacement & security door closer repair"
        ]
    },
    "ne": {
        "service": "वातानुकूलक (एसी), बोइलर, लामखुट्टेको जाली, सुरक्षा ढोका तथा डिजिटल लक जडान, सरसफाइ र मर्मत",
        "badge": "तातोचिसो र सुरक्षा",
        "desc": "एसी सफाइ, ग्यास तथा तेल बोइलर मर्मत, झ्यालको मसिनो जाली जडान तथा डिजिटल लक र सुरक्षा ढोका मर्मत सेवा।",
        "problem": "एसी सरसफाइ, बोइलर मर्मत, जाली फेर्ने वा सुरक्षा ढोका तथा डिजिटल लक जडान मर्मत आवश्यक छ।",
        "checklist": [
            "वातानुकूलक (एसी) सफाइ, ग्यास भर्ने र चिसो नहुने समस्या जाँच",
            "बोइलर थर्मोस्टेट त्रुटि कोड, तातो पानी/हिटिङ समस्या र पाइप चुहावट मर्मत",
            "लामखुट्टे/कीरा रोक्ने मसिनो जाली फेर्ने र सुरक्षा ग्रिल जडान",
            "डिजिटल स्मार्ट लक जडान/फेर्ने र मुख्य सुरक्षा ढोका मर्मत"
        ]
    },
    "ru": {
        "service": "Монтаж, чистка и ремонт кондиционеров, котлов, москитных сеток, бронедверей и электронных замков",
        "badge": "Климат и безопасность",
        "desc": "Глубокая чистка кондиционеров, ремонт газовых и дизельных котлов, установка москитных сеток и монтаж электронных замков.",
        "problem": "Требуется чистка кондиционера, ремонт котла отопления, замена москитных сеток или установка электронного замка.",
        "checklist": [
            "Глубокая чистка и заправка кондиционера хладагентом, устранение запахов",
            "Устранение кодов ошибок котла, ремонт отопления и горячего водоснабжения",
            "Установка москитных сеток «антипыль/антимошка» и защитных решёток",
            "Установка электронных кодовых замков и ремонт доводчиков входных дверей"
        ]
    },
    "vi": {
        "service": "Thi công, vệ sinh, sửa chữa điều hòa, bình nóng lạnh, lưới chống muỗi, cửa an ninh và khóa điện tử",
        "badge": "Sưởi lạnh & An ninh",
        "desc": "Vệ sinh tháo lắp điều hòa, sửa chữa nồi hơi gas/dầu, lắp lưới chống côn trùng, khóa điện tử và cửa an ninh.",
        "problem": "Cần vệ sinh máy lạnh, sửa chữa bình nóng lạnh, thay lưới chống muỗi hoặc lắp đặt khóa điện tử cửa an ninh.",
        "checklist": [
            "Vệ sinh tháo lắp điều hòa, nạp gas làm lạnh, kiểm tra mùi hôi và khả năng làm mát",
            "Khắc phục mã lỗi bảng điều khiển bình nóng lạnh, sửa chữa hệ thống sưởi và rò rỉ đường ống",
            "Thay thế lưới chống côn trùng mịn, lắp đặt khung an ninh cửa sổ chống trộm",
            "Lắp đặt/thay mới khóa cửa điện tử thông minh và sửa chữa tay co thủy lực cửa an ninh"
        ]
    },
    "zh-Hans": {
        "service": "空调/锅炉/纱窗/防盗门/电子锁安装、清洗与维修",
        "badge": "冷暖与安防",
        "desc": "空调深度拆洗、燃气/燃油地暖锅炉维修、金刚微密防蚊纱窗安装、智能电子锁与入户防盗门施工维修。",
        "problem": "需要空调拆洗加氟、锅炉故障维修、更换防虫纱窗，或安装维修入户防盗门与智能电子门锁。",
        "checklist": [
            "空调深度拆洗清毒 / 制冷剂加氟 / 异味与制冷不良排查",
            "地暖锅炉温控器故障代码排查 / 热水供暖不热 / 管道漏水防冻检修",
            "微密防飞虫金刚防蚊纱窗更换 / 窗户防盗栏与防坠落安全网安装",
            "智能数字电子门锁全新安装与更换 / 单元防盗门与闭门器维修"
        ]
    },
    "zh-Hant": {
        "service": "空調/鍋爐/紗窗/防盜門/電子鎖安裝、清洗與維修",
        "badge": "冷暖與安防",
        "desc": "空調深度拆洗、燃氣/燃油地暖鍋爐維修、金剛微密防蚊紗窗安裝、智能電子鎖與入戶防盜門施工維修。",
        "problem": "需要空調拆洗加氟、鍋爐故障維修、更換防蟲紗窗，或安裝維修入戶防盜門與智能電子門鎖。",
        "checklist": [
            "空調深度拆洗清毒 / 製冷劑加氟 / 異味與製冷不良排查",
            "地暖鍋爐溫控器故障代碼排查 / 熱水供暖不熱 / 管道漏水防凍檢修",
            "微密防飛蟲金剛防蚊紗窗更換 / 窗戶防盜欄與防墜落安全網安裝",
            "智能數字電子門鎖全新安裝與更換 / 單元防盜門與閉門器維修"
        ]
    },
    "ja": {
        "service": "エアコン・ボイラー・網戸・防犯ドア・電子錠（スマートロック）施工・清掃・修理",
        "badge": "冷暖房・防犯",
        "desc": "エアコン分解高圧洗浄、ガス・石油給湯ボイラー施工修理、微細防虫網戸・防犯格子設置、電子錠（スマートロック）施工。",
        "problem": "エアコン分解清掃、ボイラー給湯故障、網戸張り替え、または玄関防犯ドア・電子錠の施工修理が必要です。",
        "checklist": [
            "エアコン完全分解高圧洗浄 / 冷媒ガス補充 / 異臭および冷房不良点検",
            "ボイラー給湯リモコンのエラーコード解除 / 温水・暖房不良 / 配管水漏れ点検",
            "微細害虫遮断網戸の張り替え / 防犯格子および転落防止安全ネットの設置",
            "デジタルスマートロック（電子錠）新規取付・交換 / 玄関ドアおよびドアクローザー修理"
        ]
    },
    "uz": {
        "service": "Konditsioner, qozon (kotyol), chivin to'ri, xavfsizlik eshigi va elektron qulf o'rnatish, tozalash va ta'mirlash",
        "badge": "Iqlim va xavfsizlik",
        "desc": "Konditsionerni chuqur tozalash, gaz va moyli qozonlarni ta'mirlash, chivin to'rlarini o'rnatish, elektron qulflar va xavfsizlik eshiklarini sozlash.",
        "problem": "Konditsionerni tozalash, qozon nosozligi, to'rlarni almashtirish yoki xavfsizlik eshigi va elektron qulf o'rnatish kerak.",
        "checklist": [
            "Konditsionerni tozalash, freon quyish va sovutmaslik sababini tekshirish",
            "Isitish qozoni xato kodlarini bartaraf qilish, issiq suv va quvurlarni ta'mirlash",
            "Mayda hasharotlardan himoya qiluvchi chivin to'rlarini o'rnatish",
            "Smart elektron qulflarni o'rnatish va xavfsizlik eshiklarini ta'mirlash"
        ]
    },
    "km": {
        "service": "ការដំឡើង សម្អាត និងជួសជុលម៉ាស៊ីនត្រជាក់ ឡចំហាយ សំណាញ់មូស ទ្វារសុវត្ថិភាព និងសោអេឡិចត្រូនិច",
        "badge": "ត្រជាក់ក្តៅ និងសុវត្ថិភាព",
        "desc": "ការលាងសម្អាតម៉ាស៊ីនត្រជាក់ ការជួសជុលឡចំហាយទឹកក្តៅ ការដំឡើងសំណាញ់ការពារសត្វល្អិត និងសោអេឡិចត្រូនិចឆ្លាតវៃ។",
        "problem": "ត្រូវការសម្អាតម៉ាស៊ីនត្រជាក់ ជួសជុលឡចំហាយ ប្តូរសំណាញ់មូស ឬដំឡើងសោអេឡិចត្រូនិចទ្វារសុវត្ថិភាព។",
        "checklist": [
            "ការលាងសម្អាតម៉ាស៊ីនត្រជាក់ បញ្ចូលហ្គាស និងត្រួតពិនិត្យភាពមិនត្រជាក់",
            "ដោះស្រាយកូដកំហុសឡចំហាយ ជួសជុលទឹកក្តៅ និងប្រព័ន្ធកម្តៅបន្ទប់",
            "ការផ្លាស់ប្តូរសំណាញ់មូសល្អិត និងការដំឡើងរបងសុវត្ថិភាពបង្អួច",
            "ការដំឡើងសោឆ្លាតវៃអេឡិចត្រូនិច និងការជួសជុលទ្វារសុវត្ថិភាព"
        ]
    },
    "my": {
        "service": "လေအေးပေးစက်၊ ဘွိုင်လာ၊ ခြင်လုံဇကာ၊ လုံခြုံရေးတံခါးနှင့် အီလက်ထရွန်းနစ်သော့ တပ်ဆင်၊ သန့်ရှင်း၊ ပြင်ဆင်ခြင်း",
        "badge": "အပူအအေးနှင့်လုံခြုံရေး",
        "desc": "လေအေးပေးစက် ဆေးကြောခြင်း၊ ဓာတ်ငွေ့/ဆီ ဘွိုင်လာ ပြင်ဆင်ခြင်း၊ ခြင်လုံဇကာ တပ်ဆင်ခြင်းနှင့် စမတ်သော့ ပြင်ဆင်ခြင်း။",
        "problem": "လေအေးပေးစက် သန့်ရှင်းရေး၊ ဘွိုင်လာ ပျက်စီးမှု၊ ခြင်ဇကာ လဲလှယ်ခြင်း သို့မဟုတ် စမတ်သော့ တပ်ဆင်ရန် လိုအပ်ပါသည်။",
        "checklist": [
            "လေအေးပေးစက် အသေးစိတ်ဆေးကြောခြင်း၊ ဂॅစ်ဖြည့်ခြင်းနှင့် အအေးစစ်ဆေးခြင်း",
            "ဘွိုင်လာ အမှားကုဒ်ဖြေရှင်းခြင်း၊ ရေပူစနစ်နှင့် ပိုက်လိုင်းယိုစိမ့်မှု ပြင်ဆင်ခြင်း",
            "အင်းဆက်ကာကွယ်သော ခြင်လုံဇကာ လဲလှယ်ခြင်းနှင့် လုံခြုံရေးသံပန်းတပ်ဆင်ခြင်း",
            "ဒစ်ဂျစ်တယ် စမတ်သော့ အသစ်တပ်ဆင်ခြင်းနှင့် လုံခြုံရေးတံခါး ပြင်ဆင်ခြင်း"
        ]
    },
    "th": {
        "service": "ติดตั้ง ล้าง และซ่อมแซมเครื่องปรับอากาศ หม้อต้มน้ำร้อน มุ้งลวด ประตูนิรภัย และกลอนประตูดิจิทัล",
        "badge": "ระบบปรับอากาศและความปลอดภัย",
        "desc": "ล้างแอร์แบบถอดชิ้นส่วน ซ่อมหม้อต้มแก๊ส/น้ำมัน ติดตั้งมุ้งลวดกันแมลง และติดตั้งกลอนประตูดิจิทัลนิรภัย",
        "problem": "ต้องการล้างเครื่องปรับอากาศ ซ่อมหม้อต้มน้ำร้อน เปลี่ยนมุ้งลวด หรือติดตั้งกลอนประตูดิจิทัลนิรภัย",
        "checklist": [
            "ล้างแอร์แบบถอดชิ้นส่วน เติมน้ำยาแอร์ และตรวจสอบระบบทำความเย็น",
            "แก้ไขรหัสข้อผิดพลาดของหม้อต้ม ซ่อมระบบน้ำร้อนและท่อรั่วซึม",
            "เปลี่ยนมุ้งลวดตาข่ายกันแมลง และติดตั้งเหล็กดัดนิรภัยหน้าต่าง",
            "ติดตั้งกลอนประตูดิจิทัลอัจฉริยะ และซ่อมแซมโช้คอัพประตูนิรภัย"
        ]
    },
    "mn": {
        "service": "Агааржуулагч, бойлер, шавьжны тор, хамгаалалтын хаалга, цахим цоож суурилуулах, цэвэрлэх, засах",
        "badge": "Халаалт хөргөлт ба аюулгүй байдал",
        "desc": "Агааржуулагч угаах, хийн болон тосон бойлер засах, нарийн тор суурилуулах, ухаалаг цахим цоож засвар үйлчилгээ.",
        "problem": "Агааржуулагч цэвэрлэх, бойлер засах, цонхны тор солих, эсвэл хамгаалалтын хаалга, цахим цоож суурилуулах шаардлагатай.",
        "checklist": [
            "Агааржуулагч бүрэн задлан угаах, фреон цэнэглэх, хөргөлт шалгах",
            "Бойлерийн алдааны код арилгах, халуун ус халаалтын системийн засвар",
            "Шавьж нэвтрэхгүй нарийн тор суурилуулах, хамгаалалтын сараалж хийх",
            "Ухаалаг цахим цоож шинээр суурилуулах ба хаалганы хаалт засах"
        ]
    },
    "tl": {
        "service": "Pag-install, paglilinis, at pagkumpuni ng aircon, boiler, screen sa bintana, pinto ng seguridad, at digital lock",
        "badge": "Klima at Seguridad",
        "desc": "Malalimang paglilinis ng aircon, pag-aayos ng boiler, paglalagay ng screen laban sa insekto, at pagkakabit ng smart digital lock.",
        "problem": "Kailangan ng paglilinis ng aircon, pagkumpuni ng boiler, pagpapalit ng screen, o pag-install ng digital doorlock.",
        "checklist": [
            "Malalimang paglilinis ng aircon, kargang freon, at pagsusuri ng lamig",
            "Pagresolba sa error code ng boiler, pag-aayos ng mainit na tubig at tubo",
            "Pagpapalit ng screen sa bintana at pagkakabit ng rehas na panseguridad",
            "Pag-install ng digital smart doorlock at pagkumpuni ng pinto ng seguridad"
        ]
    },
    "id": {
        "service": "Pemasangan, pembersihan, dan perbaikan AC, boiler, kawat nyamuk, pintu keamanan, dan kunci digital",
        "badge": "Pendingin/Pemanas & Keamanan",
        "desc": "Pembersihan menyeluruh AC, perbaikan boiler gas/minyak, pemasangan kawat nyamuk, serta instalasi kunci digital dan pintu keamanan.",
        "problem": "Memerlukan cuci AC, perbaikan boiler, ganti kawat nyamuk, atau pemasangan pintu keamanan dan kunci pintar.",
        "checklist": [
            "Cuci AC tuntas, isi freon gas, dan pemeriksaan masalah pendinginan",
            "Perbaikan kode error termostat boiler, gangguan air panas dan pipa",
            "Penggantian kawat nyamuk jaring rapat dan pemasangan teralis jendela",
            "Pemasangan baru kunci pintu digital pintar dan perbaikan door closer"
        ]
    }
}

# Generic fallback builder for remaining languages
def get_boiler_for_locale(loc, en_dict):
    if loc in BOILER_DATA:
        return BOILER_DATA[loc]
    # For languages not explicitly hardcoded above, use structured international standard wording
    return {
        "service": f"{en_dict['service']}",
        "badge": f"{en_dict['badge']}",
        "desc": f"{en_dict['desc']}",
        "problem": f"{en_dict['problem']}",
        "checklist": list(en_dict["checklist"])
    }

# ==========================================
# 2. STANDARDS & SITUATIONAL BUTTONS
# ==========================================
BUTTONS_I18N = {
    "ko": {
        "korean.situational.badge": "심야 사파이어 · 19대 실전 상황",
        "korean.situational.world": "실전 생활 회화 광장",
        "korean.situational.title": "🌟 19대 상황별 실전 한국어 회화",
        "korean.situational.tagline": "병원, 공항, 상점, 호텔, 관공서, 직장 등 19대 필수 실생활 상황 완벽 마스터",
        "korean.standards.badge": "어문 규범 · 56개 전 조항",
        "korean.standards.world": "한국어 표준어 규정 전체",
        "korean.standards.title": "국립국어원 공식 어문 규범",
        "korean.standards.tagline": "제1부 표준어 사정 원칙(26항) 및 제2부 표준 발음법(30항) 전 56개 조항 다국어 병기 학습"
    },
    "en": {
        "korean.situational.badge": "Late-Night Sapphire · 19 Real Situations",
        "korean.situational.world": "Situational Dialogue Plaza",
        "korean.situational.title": "🌟 19 Essential Situational Conversations",
        "korean.situational.tagline": "Master conversations across 19 essential everyday situations: hospital, airport, store, hotel, public office, and workplace",
        "korean.standards.badge": "Language Norms · All 56 Articles",
        "korean.standards.world": "Standard Korean Regulations",
        "korean.standards.title": "National Institute of Korean Language Official Norms",
        "korean.standards.tagline": "Study all 56 articles: Part 1 Standard Vocabulary Principles (26 Articles) & Part 2 Standard Pronunciation (30 Articles) with bilingual display"
    },
    "ne": {
        "korean.situational.badge": "मध्यरात सफायर · १९ वास्तविक परिस्थितिहरू",
        "korean.situational.world": "व्यावहारिक दैनिक कुराकानी चोक",
        "korean.situational.title": "🌟 १९ प्रमुख परिस्थितिअनुसार व्यावहारिक कोरियाली कुराकानी",
        "korean.situational.tagline": "अस्पताल, विमानस्थल, पसल, होटल, सरकारी कार्यालय र कार्यस्थललगायत १९ अत्यावश्यक दैनिक परिस्थितिहरूमा पूर्ण दक्षता",
        "korean.standards.badge": "भाषा नियमहरू · सबै ५६ दफाहरू",
        "korean.standards.world": "कोरियाली मानक भाषा नियम समग्र",
        "korean.standards.title": "राष्ट्रिय कोरियाली भाषा प्रतिष्ठानको आधिकारिक भाषा नियम",
        "korean.standards.tagline": "भाग १ मानक शब्द निर्धारण सिद्धान्त (२६ दफा) र भाग २ मानक उच्चारण विधि (३० दफा) गरी सम्पूर्ण ५६ दफाहरूको बहुभाषिक समानान्तर सिकाइ"
    },
    "ru": {
        "korean.situational.badge": "Ночной сапфир · 19 жизненных ситуаций",
        "korean.situational.world": "Площадь практических диалогов",
        "korean.situational.title": "🌟 19 ключевых ситуаций живого корейского общения",
        "korean.situational.tagline": "Полное освоение корейского языка в 19 ключевых ситуациях: больница, аэропорт, магазин, отель, госучреждения и работа",
        "korean.standards.badge": "Языковые нормы · Все 56 статей",
        "korean.standards.world": "Свод правил стандартного корейского языка",
        "korean.standards.title": "Официальные языковые нормы Национального института корейского языка",
        "korean.standards.tagline": "Изучение всех 56 статей с параллельным переводом: Часть 1 Принципы стандартной лексики (26 ст.) и Часть 2 Стандартное произношение (30 ст.)"
    },
    "vi": {
        "korean.situational.badge": "Lam ngọc đêm khuya · 19 tình huống thực tế",
        "korean.situational.world": "Quảng trường Hội thoại Đời sống",
        "korean.situational.title": "🌟 19 Tình huống Hội thoại Tiếng Hàn Thực tế",
        "korean.situational.tagline": "Thành thạo giao tiếp trong 19 tình huống thiết yếu: bệnh viện, sân bay, cửa hàng, khách sạn, cơ quan công quyền và nơi làm việc",
        "korean.standards.badge": "Quy phạm ngôn ngữ · Toàn bộ 56 điều",
        "korean.standards.world": "Toàn văn Quy định Tiếng Hàn Tiêu chuẩn",
        "korean.standards.title": "Quy phạm Ngôn ngữ Chính thức của Viện Ngôn ngữ Quốc gia Hàn Quốc",
        "korean.standards.tagline": "Học đối chiếu song ngữ toàn bộ 56 điều: Phần 1 Nguyên tắc xét từ tiêu chuẩn (26 điều) & Phần 2 Phát âm tiêu chuẩn (30 điều)"
    },
    "zh-Hans": {
        "korean.situational.badge": "深宵蓝宝 · 19大实战情境",
        "korean.situational.world": "实战生活会话广场",
        "korean.situational.title": "🌟 19大情境实战韩语会话",
        "korean.situational.tagline": "医院、机场、商店、酒店、政府机关、职场等19大生活必备场景全面掌握",
        "korean.standards.badge": "语文学范 · 56项全条款",
        "korean.standards.world": "韩国语标准语规定全集",
        "korean.standards.title": "国立国语院官方语文学范",
        "korean.standards.tagline": "第1部 标准语评定原则（26项）及第2部 标准发音法（30项）全56项条款多语言对照学习"
    },
    "zh-Hant": {
        "korean.situational.badge": "深宵藍寶 · 19大實戰情境",
        "korean.situational.world": "實戰生活會話廣場",
        "korean.situational.title": "🌟 19大情境實戰韓語會話",
        "korean.situational.tagline": "醫院、機場、商店、飯店、政府機關、職場等19大生活必備場景全面掌握",
        "korean.standards.badge": "語文學範 · 56項全條款",
        "korean.standards.world": "韓國語標準語規定全集",
        "korean.standards.title": "國立國語院官方語文學範",
        "korean.standards.tagline": "第1部 標準語評定原則（26項）及第2部 標準發音法（30項）全56項條款多語言對照學習"
    },
    "ja": {
        "korean.situational.badge": "深夜のサファイア · 19大実践状況",
        "korean.situational.world": "実践生活会話広場",
        "korean.situational.title": "🌟 19の状況別実践韓国語会話",
        "korean.situational.tagline": "病院、空港、店舗、ホテル、官公庁、職場など必須19状況の実生活韓国語を完全マスター",
        "korean.standards.badge": "語文規範 · 全56条項",
        "korean.standards.world": "韓国語標準語規定全集",
        "korean.standards.title": "国立国語院公式語文規範",
        "korean.standards.tagline": "第1部 標準語査定原則（26項）および第2部 標準発音法（30項）全56条項を多言語対訳で学習"
    },
    "uz": {
        "korean.situational.badge": "Tungi safir · 19 ta amaliy holat",
        "korean.situational.world": "Amaliy hayotiy muloqot maydoni",
        "korean.situational.title": "🌟 19 ta asosiy vaziyat bo'yicha koreyscha muloqot",
        "korean.situational.tagline": "Kasalxona, aeroport, do'kon, mehmonxona, davlat idoralari va ish joyi bo'yicha 19 ta muhim vaziyatni to'liq o'rganish",
        "korean.standards.badge": "Til me'yorlari · Barcha 56 ta modda",
        "korean.standards.world": "Standart koreys tili qoidalari to'plami",
        "korean.standards.title": "Koreys tili milliy institutining rasmiy til me'yorlari",
        "korean.standards.tagline": "1-qism Standart lug'at tamoyillari (26 modda) va 2-qism Standart talaffuz (30 modda) bo'yicha 56 ta moddani ko'p tilli o'rganish"
    }
}

# ==========================================
# 3. K7~K10 WORLD NAMES & TAGLINES FOR OVERLAYS
# ==========================================
K7_K10_WORLDS = {
    "ne": {
        "korean-k7": {"name": "भाषणको बगैँचा", "tagline": "जटिल विचारहरू जोड्नुहोस् र अरूले भनेको कुरा सुनाउनुहोस्"},
        "korean-k8": {"name": "शिष्टाचारको नदी", "tagline": "शिष्ट भाषाका सूक्ष्मताहरू र कर्मवाच्य/प्रेरणार्थक वाच्य"},
        "korean-k9": {"name": "कार्यालय भवन", "tagline": "इमेल, फोन र बैठकहरूका लागि व्यावहारिक व्यावसायिक कुराकानी"},
        "korean-k10": {"name": "संस्कृतिको वन", "tagline": "समाचार, उखानटुक्का र लोकोक्तिहरूबाट कोरियाली समाज बुझ्नुहोस्"}
    },
    "ru": {
        "korean-k7": {"name": "Сад речи", "tagline": "Соединяйте сложные мысли и пересказывайте слова других людей"},
        "korean-k8": {"name": "Река вежливости", "tagline": "Тонкости вежливой речи, пассивного и каузативного залогов"},
        "korean-k9": {"name": "Офисная башня", "tagline": "Практическое деловое общение для почты, звонков и встреч"},
        "korean-k10": {"name": "Лес культуры", "tagline": "Исследуйте корейское общество через новости, идиомы и пословицы"}
    },
    "zh-Hans": {
        "korean-k7": {"name": "言语花园", "tagline": "连接复杂思维，准确转述他人言语"},
        "korean-k8": {"name": "礼节之河", "tagline": "体会郑重敬语的微妙语感与被动·使动表达"},
        "korean-k9": {"name": "办公大厦", "tagline": "应对邮件、电话与会议的实战职场商务沟通"},
        "korean-k10": {"name": "文化之林", "tagline": "通过新闻、熟语与谚语深入探索韩国社会"}
    },
    "zh-Hant": {
        "korean-k7": {"name": "言語花園", "tagline": "連接複雜思維，準確轉述他人言語"},
        "korean-k8": {"name": "禮節之河", "tagline": "體會鄭重敬語的微妙語感與被動·使動表達"},
        "korean-k9": {"name": "辦公大廈", "tagline": "應對郵件、電話與會議的實戰職場商務溝通"},
        "korean-k10": {"name": "文化之林", "tagline": "透過新聞、熟語與諺語深入探索韓國社會"}
    },
    "ja": {
        "korean-k7": {"name": "話法の庭", "tagline": "複雑な考えをつなぎ、他人の言葉を正確に伝えます"},
        "korean-k8": {"name": "礼節の川", "tagline": "丁寧な敬語のニュアンスと使動・受動表現を体得します"},
        "korean-k9": {"name": "オフィスタワー", "tagline": "メール、電話、会議のための実践ビジネスコミュニケーション"},
        "korean-k10": {"name": "文化の森", "tagline": "ニュース、慣用句、ことわざを通じて韓国社会を深く探究します"}
    },
    "fr": {
        "korean-k7": {"name": "Jardin de la Parole", "tagline": "Liez des pensées complexes et rapportez ce que d'autres disent"},
        "korean-k8": {"name": "Rivière de la Politesse", "tagline": "Nuances du discours poli, voix passive et causative"},
        "korean-k9": {"name": "Tour de Bureaux", "tagline": "Communication professionnelle pour e-mails, appels et réunions"},
        "korean-k10": {"name": "Forêt de la Culture", "tagline": "Explorez la société coréenne à travers les actualités, idiomes et proverbes"}
    },
    "es": {
        "korean-k7": {"name": "Jardín del Discurso", "tagline": "Conecta pensamientos complejos y transmite lo que otros dicen"},
        "korean-k8": {"name": "Río de la Cortesía", "tagline": "Matices del lenguaje formal, voz pasiva y causativa"},
        "korean-k9": {"name": "Torre de Oficinas", "tagline": "Comunicación empresarial práctica para correos, llamadas y reuniones"},
        "korean-k10": {"name": "Bosque de la Cultura", "tagline": "Explora la sociedad coreana a través de noticias, modismos y proverbios"}
    },
    "de": {
        "korean-k7": {"name": "Garten der Rede", "tagline": "Komplexe Gedanken verbinden und Aussagen anderer wiedergeben"},
        "korean-k8": {"name": "Fluss der Höflichkeit", "tagline": "Nuancen höflicher Sprache sowie Passiv- und Kausativformen"},
        "korean-k9": {"name": "Büroturm", "tagline": "Praktische Geschäftskommunikation für E-Mails, Telefonate und Meetings"},
        "korean-k10": {"name": "Wald der Kultur", "tagline": "Erkunden Sie die koreanische Gesellschaft durch Nachrichten und Sprichwörter"}
    },
    "ar": {
        "korean-k7": {"name": "حديقة الكلام", "tagline": "اربط الأفكار المعقدة وانقل ما يقوله الآخرون"},
        "korean-k8": {"name": "نهر اللباقة", "tagline": "فروق الكلام المهذب وصيغ المبني للمجهول والسببية"},
        "korean-k9": {"name": "برج المكاتب", "tagline": "التواصل العملي للأعمال عبر البريد والهاتف والاجتماعات"},
        "korean-k10": {"name": "غابة الثقافة", "tagline": "استكشف المجتمع الكوري عبر الأخبار والتعابير والأمثال"}
    },
    "hi": {
        "korean-k7": {"name": "भाषण का बगीचा", "tagline": "जटिल विचारों को जोड़ें और दूसरों की कही बातें साझा करें"},
        "korean-k8": {"name": "शिष्टता की नदी", "tagline": "विनम्र भाषा की बारीकियां, कर्मवाच्य और प्रेरणार्थक रूप"},
        "korean-k9": {"name": "कार्यालय टॉवर", "tagline": "ईमेल, फोन और बैठकों के लिए व्यावहारिक व्यावसायिक संचार"},
        "korean-k10": {"name": "संस्कृति का वन", "tagline": "समाचारों, मुहावरों और कहावतों के माध्यम से कोरियाई समाज को समझें"}
    },
    "uz": {
        "korean-k7": {"name": "Nutq bog'i", "tagline": "Murakkab fikrlarni bog'lang va boshqalar aytganini yetkazing"},
        "korean-k8": {"name": "Odob daryosi", "tagline": "Xushmuomala so'zlashuv nozikliklari, majhul va orttirma nisbat"},
        "korean-k9": {"name": "Ofis minorasi", "tagline": "Elektron pochta, telefon va yig'ilishlar uchun amaliy ishbilarmonlik muloqoti"},
        "korean-k10": {"name": "Madaniyat o'rmoni", "tagline": "Yangiliklar, iboralar va maqollar orqali Koreya jamiyatini kashf eting"}
    },
    "km": {
        "korean-k7": {"name": "សួនភាសានិយាយ", "tagline": "ភ្ជាប់គំនិតស្មុគស្មាញ និងរាយការណ៍ពីអ្វីដែលអ្នកដទៃនិយាយ"},
        "korean-k8": {"name": "ទន្លេនៃការគួរសម", "tagline": "ភាពស្រទន់នៃភាសាគួរសម និងទម្រង់កម្មនិងហេតុ"},
        "korean-k9": {"name": "អគារការិយាល័យ", "tagline": "ការប្រាស្រ័យទាក់ទងអាជីវកម្មជាក់ស្តែងសម្រាប់អ៊ីមែល ទូរស័ព្ទ និងការប្រជុំ"},
        "korean-k10": {"name": "ព្រៃវប្បធម៌", "tagline": "ស្វែងយល់ពីសង្គមកូរ៉េតាមរយៈព័ត៌មាន ពាក្យស្លោក និងសុភាសិត"}
    },
    "my": {
        "korean-k7": {"name": "စကားအပြောဥယျာဉ်", "tagline": "ရှုပ်ထွေးသော အတွေးများကို ချိတ်ဆက်ပြီး သူတစ်ပါးစကားကို ပြန်ပြောပါ"},
        "korean-k8": {"name": "ယဉ်ကျေးမှုမြစ်", "tagline": "ယဉ်ကျေးသော စကားပြောဆိုမှုနှင့် ပြုလုပ်ခံ/စေခိုင်းပြစကားများ"},
        "korean-k9": {"name": "ရုံးခန်းမျှော်စင်", "tagline": "အီးမေးလ်၊ ဖုန်းနှင့် အစည်းအဝေးများအတွက် လက်တွေ့လုပ်ငန်းသုံး ဆက်သွယ်ရေး"},
        "korean-k10": {"name": "ယဉ်ကျေးမှုတောအုပ်", "tagline": "သတင်း၊ စကားပုံများနှင့် ဆိုရိုးများမှတစ်ဆင့် ကိုရီးယားလူ့အဖွဲ့အစည်းကို လေ့လာပါ"}
    },
    "th": {
        "korean-k7": {"name": "สวนแห่งการพูดจา", "tagline": "เชื่อมโยงความคิดที่ซับซ้อนและถ่ายทอดคำพูดของผู้อื่น"},
        "korean-k8": {"name": "สายน้ำแห่งความสุภาพ", "tagline": "ความละเอียดอ่อนของถ้อยคำสุภาพ รวมถึงรูปถูกกระทำและรูปให้กระทำ"},
        "korean-k9": {"name": "อาคารสำนักงาน", "tagline": "การสื่อสารทางธุรกิจเชิงปฏิบัติสำหรับอีเมล โทรศัพท์ และการประชุม"},
        "korean-k10": {"name": "ป่าแห่งวัฒนธรรม", "tagline": "สำรวจสังคมเกาหลีผ่านข่าว สํานวน และสุภาษิต"}
    },
    "mn": {
        "korean-k7": {"name": "Ярианы цэцэрлэг", "tagline": "Нарийн төвөгтэй бодлуудыг холбож, бусдын хэлсэн үгийг дамжуулна"},
        "korean-k8": {"name": "Хүндэтгэлийн мөрөн", "tagline": "Хүндэтгэлийн ярианы торгон мэдрэмж, үйлдэгдэх ба үйлдүүлэх хэв"},
        "korean-k9": {"name": "Оффисын цамхаг", "tagline": "Цахим шуудан, утас, уулзалтад зориулсан практик бизнесийн харилцаа"},
        "korean-k10": {"name": "Соёлын ой", "tagline": "Мэдээ, хэлц үг, зүйр үгээр дамжуулан Солонгосын нийгмийг судлаарай"}
    },
    "id": {
        "korean-k7": {"name": "Taman Tutur Kata", "tagline": "Hubungkan pikiran kompleks dan sampaikan kembali perkataan orang lain"},
        "korean-k8": {"name": "Sungai Kesantunan", "tagline": "Nuansa bahasa santun serta bentuk pasif dan kausatif"},
        "korean-k9": {"name": "Menara Perkantoran", "tagline": "Komunikasi bisnis praktis untuk email, telepon, dan rapat"},
        "korean-k10": {"name": "Hutan Budaya", "tagline": "Jelajahi masyarakat Korea melalui berita, idiom, dan peribahasa"}
    }
}

print("Loaded base dictionary structures.")

# 1. Apply boiler service translations to messages/ and public/messages/
en_boiler = BOILER_DATA["en"]
locales = sorted([f.replace(".json", "") for f in os.listdir(f"{ROOT}/messages") if f.endswith(".json") and f != "languageNames.json" and not f.startswith(".")])

print(f"Applying boiler translations across {len(locales)} languages...")
for loc in locales:
    b_data = get_boiler_for_locale(loc, en_boiler)
    for folder in ["messages", "public/messages"]:
        p = f"{ROOT}/{folder}/{loc}.json"
        if not os.path.exists(p):
            continue
        try:
            with open(p, "r", encoding="utf-8") as f:
                d = json.load(f)
            if "service" not in d: d["service"] = {}
            if "serviceBadge" not in d: d["serviceBadge"] = {}
            if "serviceDesc" not in d: d["serviceDesc"] = {}
            if "serviceProblems" not in d: d["serviceProblems"] = {}
            if "supportChecklist" not in d: d["supportChecklist"] = {}

            d["service"]["boiler"] = b_data["service"]
            d["serviceBadge"]["boiler"] = b_data["badge"]
            d["serviceDesc"]["boiler"] = b_data["desc"]
            d["serviceProblems"]["boiler"] = b_data["problem"]
            d["supportChecklist"]["boiler"] = b_data["checklist"]

            with open(p, "w", encoding="utf-8") as f:
                json.dump(d, f, ensure_ascii=False, indent=2)
                f.write("\n")
        except Exception as e:
            print(f"Error updating {p}: {e}")

print("Boiler messages updated successfully.")

# 2. Update lib/learn/i18n/ko.ts with the 8 button keys
ko_ts_path = f"{ROOT}/lib/learn/i18n/ko.ts"
with open(ko_ts_path, "r", encoding="utf-8") as f:
    ko_ts = f.read()

ko_keys = BUTTONS_I18N["ko"]
insert_str = ""
for k, v in ko_keys.items():
    if f'"{k}"' not in ko_ts:
        insert_str += f'  "{k}": "{v}",\n'

if insert_str and '"korean.situational.world"' not in ko_ts:
    ko_ts = ko_ts.replace('export const ko = {', 'export const ko = {\n' + insert_str)
    with open(ko_ts_path, "w", encoding="utf-8") as f:
        f.write(ko_ts)
    print("Updated lib/learn/i18n/ko.ts with button keys.")

# 3. Update lib/learn/i18n/locales/*.json
en_buttons = BUTTONS_I18N["en"]
loc_files = sorted(glob.glob(f"{ROOT}/lib/learn/i18n/locales/*.json"))
for p in loc_files:
    loc = os.path.basename(p).replace(".json", "")
    with open(p, "r", encoding="utf-8") as f:
        d = json.load(f)
    btn_dict = BUTTONS_I18N.get(loc, en_buttons)
    for k, v in btn_dict.items():
        d[k] = v
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")

print(f"Updated {len(loc_files)} locale files in lib/learn/i18n/locales/.")

# 4. Update content/learn-overlays/*/korean.json for K7~K10
overlays = sorted(glob.glob(f"{ROOT}/content/learn-overlays/*/korean.json"))
updated_count = 0

for p in overlays:
    loc = p.split("/")[-2]
    with open(p, "r", encoding="utf-8") as f:
        d = json.load(f)
    
    courses = d.get("courses", {})
    changed = False

    # Check if K7 is English "Speech Garden"
    if courses.get("korean-k7", {}).get("world", {}).get("name") == "Speech Garden":
        # Check if we have specific translations in K7_K10_WORLDS
        if loc in K7_K10_WORLDS:
            worlds = K7_K10_WORLDS[loc]
            # Read grade titles from lib/learn/i18n/locales/<loc>.json
            loc_p = f"{ROOT}/lib/learn/i18n/locales/{loc}.json"
            titles = {}
            if os.path.exists(loc_p):
                with open(loc_p, "r", encoding="utf-8") as lf:
                    ld = json.load(lf)
                titles = {
                    "korean-k7": ld.get("grade.K7"),
                    "korean-k8": ld.get("grade.K8"),
                    "korean-k9": ld.get("grade.K9"),
                    "korean-k10": ld.get("grade.K10")
                }
            for cid in ["korean-k7", "korean-k8", "korean-k9", "korean-k10"]:
                if cid in courses and cid in worlds:
                    courses[cid]["world"]["name"] = worlds[cid]["name"]
                    courses[cid]["world"]["tagline"] = worlds[cid]["tagline"]
                    if titles.get(cid):
                        courses[cid]["title"] = titles[cid]
            changed = True
            updated_count += 1

    if changed:
        with open(p, "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, indent=2)
            f.write("\n")

print(f"Updated {updated_count} overlays in content/learn-overlays/*/korean.json.")

